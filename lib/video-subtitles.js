/**
 * SRT parsing and caption quality checks. This does not translate, rewrite or
 * burn subtitles; it only reports measurable issues.
 */
function parseTime(value) {
  const match = String(value).trim().match(/^(\d{2}):(\d{2}):(\d{2})[,.](\d{3})$/)
  if (match === null) return undefined
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(match[4]) / 1000
}

export function parseSrt(text) {
  const normalized = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim()
  if (normalized === '') return []
  const cues = []
  for (const block of normalized.split(/\n{2,}/)) {
    const lines = block.split('\n')
    const timeIndex = lines.findIndex((line) => line.includes('-->'))
    if (timeIndex < 0) continue
    const timeLine = lines[timeIndex]
    const match = timeLine.match(/(\d{2}:\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}[,.]\d{3})/)
    if (match === null) continue
    const start = parseTime(match[1])
    const end = parseTime(match[2])
    if (start === undefined || end === undefined || end < start) continue
    const textLines = lines.slice(timeIndex + 1).map((line) => line.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()).filter((line) => line !== '')
    cues.push({ index: cues.length + 1, start, end, duration: Math.round((end - start) * 1000) / 1000, lines: textLines, text: textLines.join(' ') })
  }
  return cues
}

export function qaSubtitles(text, options = {}) {
  const cues = parseSrt(text)
  const maxLineChars = Math.max(1, Number(options.maxLineChars) || 42)
  const maxCps = Math.max(1, Number(options.maxCps) || 20)
  const minDuration = Number(options.minDuration) || 0.8
  const maxDuration = Number(options.maxDuration) || 7
  const findings = []
  let longestLine = 0
  let totalChars = 0
  let totalDuration = 0
  let maxCpsValue = 0
  for (const cue of cues) {
    const chars = [...cue.text].filter((char) => char.trim() !== '').length
    totalChars += chars
    totalDuration += cue.duration
    const cps = cue.duration > 0 ? Math.round((chars / cue.duration) * 10) / 10 : 0
    maxCpsValue = Math.max(maxCpsValue, cps)
    let cueLongest = 0
    for (const line of cue.lines) cueLongest = Math.max(cueLongest, [...line].length)
    longestLine = Math.max(longestLine, cueLongest)
    if (chars === 0) findings.push({ ruleId: 'subtitle.empty', severity: 'error', where: 'cue ' + String(cue.index), expected: 'non-empty text', actual: 'empty', fix: '删除空字幕或补正文。' })
    if (cueLongest > maxLineChars) findings.push({ ruleId: 'subtitle.line-length', severity: 'warning', where: 'cue ' + String(cue.index), expected: '<= ' + String(maxLineChars) + ' chars/line', actual: String(cueLongest), fix: '拆行或缩短字幕。' })
    if (cps > maxCps * 1.25) findings.push({ ruleId: 'subtitle.cps', severity: 'error', where: 'cue ' + String(cue.index), expected: '<= ' + String(Math.round(maxCps * 1.25)) + ' cps', actual: String(cps) + ' cps', fix: '延长显示时间或精简文本。' })
    else if (cps > maxCps) findings.push({ ruleId: 'subtitle.cps', severity: 'warning', where: 'cue ' + String(cue.index), expected: '<= ' + String(maxCps) + ' cps', actual: String(cps) + ' cps', fix: '延长显示时间或精简文本。' })
    if (cue.duration < minDuration) findings.push({ ruleId: 'subtitle.duration', severity: 'warning', where: 'cue ' + String(cue.index), expected: '>= ' + String(minDuration) + 's', actual: String(cue.duration) + 's', fix: '延长显示时间或合并相邻字幕。' })
    if (cue.duration > maxDuration) findings.push({ ruleId: 'subtitle.duration', severity: 'warning', where: 'cue ' + String(cue.index), expected: '<= ' + String(maxDuration) + 's', actual: String(cue.duration) + 's', fix: '拆分过长字幕。' })
  }
  const overlaps = []
  for (let index = 1; index < cues.length; index += 1) {
    if (cues[index].start < cues[index - 1].end - 0.001) overlaps.push({ previous: cues[index - 1].index, current: cues[index].index })
  }
  if (overlaps.length > 0) findings.push({ ruleId: 'subtitle.overlap', severity: 'warning', where: 'timeline', expected: '0 overlaps', actual: String(overlaps.length), fix: '调整相邻字幕首尾时间。' })
  const errors = findings.filter((finding) => finding.severity === 'error').length
  const warnings = findings.filter((finding) => finding.severity === 'warning').length
  return {
    ok: true,
    verdict: errors > 0 ? 'fail' : warnings > 0 ? 'warn' : 'pass',
    score: Math.max(0, Math.min(100, 100 - errors * 15 - warnings * 5)),
    summary: {
      cues: cues.length,
      lines: cues.reduce((sum, cue) => sum + cue.lines.length, 0),
      longestLine,
      totalChars,
      totalDuration: Math.round(totalDuration * 1000) / 1000,
      maxCps: maxCpsValue,
      averageCps: totalDuration > 0 ? Math.round((totalChars / totalDuration) * 10) / 10 : 0,
      overlaps: overlaps.length,
    },
    findings,
    counts: { errors, warnings, infos: findings.length - errors - warnings },
    cues,
  }
}

export function renderSubtitleQa(value) {
  if (value === null || value === undefined || value.ok !== true) return '# Subtitle QA\n\n' + String(value?.error || 'No result.')
  const s = value.summary
  return [
    '# Subtitle QA · ' + String(value.verdict).toUpperCase(),
    '',
    '- cues: ' + String(s.cues) + ' · lines: ' + String(s.lines) + ' · longest: ' + String(s.longestLine) + ' chars',
    '- cps: avg ' + String(s.averageCps) + ' · max ' + String(s.maxCps) + ' · total ' + String(s.totalDuration) + 's',
    '- overlaps: ' + String(s.overlaps) + ' · errors ' + String(value.counts.errors) + ' · warnings ' + String(value.counts.warnings),
    ...value.findings.slice(0, 20).map((finding) => '- [' + finding.severity + '] `' + finding.ruleId + '` ' + finding.where + ' · ' + finding.expected + ' vs ' + finding.actual),
  ].join('\n')
}
