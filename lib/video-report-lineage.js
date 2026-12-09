import { readFileSync } from 'node:fs'

function reportFile(artifact) {
  return Array.isArray(artifact.files) ? artifact.files[0] : undefined
}

function readReport(artifact) {
  const file = reportFile(artifact)
  if (file === undefined || typeof file.path !== 'string') return undefined
  try {
    const parsed = JSON.parse(readFileSync(file.path, 'utf8'))
    return parsed && parsed.report ? parsed : undefined
  } catch { return undefined }
}

function summarize(kind, report) {
  if (kind === 'subtitle-qa') {
    const s = report.summary || {}
    return {
      kind,
      verdict: report.verdict || '',
      score: report.score === undefined ? null : report.score,
      cues: s.cues || 0,
      longestLine: s.longestLine || 0,
      maxCps: s.maxCps || 0,
      overlaps: s.overlaps || 0,
      findings: Array.isArray(report.findings) ? report.findings : [],
    }
  }
  if (kind === 'batch-preflight') {
    const results = Array.isArray(report.results) ? report.results : []
    return {
      kind,
      verdict: results.some((entry) => entry.verdict === 'fail') ? 'fail' : results.some((entry) => entry.verdict === 'warn') ? 'warn' : 'pass',
      score: results.length === 0 ? null : Math.round(results.reduce((sum, entry) => sum + (entry.score || 0), 0) / results.length),
      results: results.map((entry) => ({ formatId: entry.formatId, verdict: entry.verdict, score: entry.score, aspect: entry.aspect })),
      findings: results.flatMap((entry) => Array.isArray(entry.findings) ? entry.findings : []),
    }
  }
  return { kind, verdict: '', score: null, findings: [] }
}

function publicReport(artifact, parsed) {
  return {
    id: artifact.id,
    title: artifact.title,
    parentId: artifact.parentId || '',
    status: artifact.status || '',
    createdAt: artifact.createdAt,
    kind: parsed.kind,
    summary: summarize(parsed.kind, parsed.report),
  }
}

export function listVideoReportHistory(hub, projectDir, target) {
  if (hub === undefined || hub === null) return { ok: false, error: 'designHub 服务不可用。' }
  const listed = hub.artifacts.list({}, projectDir)
  if (listed.ok !== true) return listed
  const reports = []
  for (const artifact of listed.artifacts || []) {
    if (!Array.isArray(artifact.tags) || artifact.tags.includes('video') === false) continue
    const parsed = readReport(artifact)
    if (parsed === undefined || parsed.target !== target) continue
    reports.push(publicReport(artifact, parsed))
  }
  reports.sort((left, right) => String(left.createdAt).localeCompare(String(right.createdAt)))
  return { ok: true, target, reports, chain: reports.map((entry, index) => Object.assign({}, entry, { order: index + 1 })) }
}

export function renderVideoReportHistory(value) {
  if (value === null || value === undefined || value.ok !== true) return '# Video report lineage\n\n' + String(value?.error || 'No result.')
  return ['# Video report lineage', '', '- target: `' + String(value.target) + '`', ...value.chain.map((entry) => '- #' + String(entry.order) + ' ' + entry.kind + ' · ' + String(entry.summary.verdict).toUpperCase() + ' · ' + String(entry.createdAt) + ' · `' + entry.id + '`' + (entry.parentId ? ' ← ' + entry.parentId : ''))].join('\n')
}

export function renderVideoReportCompare(value) {
  if (value === null || value === undefined || value.ok !== true) return '# Video report compare\n\n' + String(value?.error || 'No result.')
  return ['# Video report compare · ' + String(value.kind), '', ...value.metrics.map((metric) => '- ' + metric.label + ': ' + String(metric.before) + ' → ' + String(metric.after) + (metric.changed ? ' *' : '')), '', '- findings +' + String(value.findings.added.length) + ' / -' + String(value.findings.removed.length)].join('\n')
}

export function compareVideoReports(hub, projectDir, beforeId, afterId) {
  if (hub === undefined || hub === null) return { ok: false, error: 'designHub 服务不可用。' }
  const listed = hub.artifacts.list({}, projectDir)
  if (listed.ok !== true) return listed
  const byId = new Map((listed.artifacts || []).map((artifact) => [artifact.id, artifact]))
  const beforeArtifact = byId.get(beforeId)
  const afterArtifact = byId.get(afterId)
  if (beforeArtifact === undefined || afterArtifact === undefined) return { ok: false, error: '未知报告 id。' }
  const before = readReport(beforeArtifact)
  const after = readReport(afterArtifact)
  if (before === undefined || after === undefined) return { ok: false, error: '报告不可读。' }
  if (before.kind !== after.kind) return { ok: false, error: '只能对比同类报告。' }
  const left = summarize(before.kind, before.report)
  const right = summarize(after.kind, after.report)
  const metrics = before.kind === 'subtitle-qa'
    ? [
        { key: 'verdict', label: '结论', before: left.verdict, after: right.verdict },
        { key: 'score', label: '分数', before: left.score, after: right.score },
        { key: 'cues', label: '字幕条数', before: left.cues, after: right.cues },
        { key: 'longestLine', label: '最长行', before: left.longestLine, after: right.longestLine },
        { key: 'maxCps', label: '最大 CPS', before: left.maxCps, after: right.maxCps },
        { key: 'overlaps', label: '重叠', before: left.overlaps, after: right.overlaps },
      ]
    : (left.results || []).map((entry) => ({
        key: entry.formatId,
        label: entry.formatId,
        before: entry.verdict + ' / ' + String(entry.score),
        after: (right.results || []).find((item) => item.formatId === entry.formatId)?.verdict + ' / ' + String((right.results || []).find((item) => item.formatId === entry.formatId)?.score),
      }))
  const changes = metrics.map((metric) => Object.assign({}, metric, { changed: JSON.stringify(metric.before) !== JSON.stringify(metric.after) }))
  const keyOf = (finding) => String(finding.ruleId) + '|' + String(finding.where) + '|' + String(finding.actual)
  const beforeKeys = new Set((left.findings || []).map(keyOf))
  const afterKeys = new Set((right.findings || []).map(keyOf))
  return {
    ok: true,
    kind: before.kind,
    before: { id: beforeId, title: beforeArtifact.title, createdAt: beforeArtifact.createdAt, summary: left },
    after: { id: afterId, title: afterArtifact.title, createdAt: afterArtifact.createdAt, summary: right },
    metrics: changes,
    findings: {
      added: (right.findings || []).filter((finding) => beforeKeys.has(keyOf(finding)) === false),
      removed: (left.findings || []).filter((finding) => afterKeys.has(keyOf(finding)) === false),
    },
  }
}
