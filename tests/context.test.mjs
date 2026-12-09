/**
 * Project design memory tests. Run: node tests/context.test.mjs
 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { appendEntry, contextPath, emptyContext, formatContext, mergePatch, readContext, resetContext, writeContext } from '../lib/context.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const dir = mkdtempSync(join(tmpdir(), 'design-hub-context-'))
try {
  const missing = readContext(dir)
  check('missing context', missing.exists === false && missing.context.systemId === '')
  check('context path', missing.path === contextPath(dir))

  const written = writeContext(dir, {
    ...emptyContext('Acme'),
    systemId: 'antd',
    brand: { primary: '#2450d8', font: 'Inter', logo: 'acme.svg' },
    tokens: { source: 'antd', prefix: 'acme', dark: true },
  })
  check('write context', written.context.systemId === 'antd')
  check('write timestamp', written.context.updatedAt !== '')
  const read = readContext(dir)
  check('read exists', read.exists === true)
  check('read brand', read.context.brand.primary === '#2450d8')
  check('read tokens', read.context.tokens.prefix === 'acme' && read.context.tokens.dark === true)

  const patched = mergePatch(read.context, { systemId: 'element-plus', brand: { font: 'Source Han Sans' } })
  check('merge system', patched.systemId === 'element-plus')
  check('merge brand keeps primary', patched.brand.primary === '#2450d8')
  check('merge brand font', patched.brand.font === 'Source Han Sans')

  const decision = appendEntry(patched, { kind: 'decision', title: '选择 Ant Design', summary: '企业后台', systemId: 'antd' })
  check('decision count', decision.decisions.length === 1)
  check('decision system', decision.systemId === 'antd')
  const exception = appendEntry(decision, { kind: 'exception', rule: 'space.grid', reason: '品牌要求 10px' })
  check('exception count', exception.exceptions.length === 1)
  const review = appendEntry(exception, { kind: 'review', score: 92, verdict: 'warn', summary: '2 warnings' })
  check('review count', review.reviews.length === 1)

  writeContext(dir, review)
  const withEntries = readContext(dir)
  check('entries persisted', withEntries.context.decisions.length === 1 && withEntries.context.reviews.length === 1)

  const formatted = formatContext({ ok: true, exists: true, path: withEntries.path, context: withEntries.context })
  check('format project', formatted.includes('Acme') && formatted.includes('## 决策'))

  const reset = resetContext(dir)
  check('reset ok', reset.ok === true)
  check('reset removes', readContext(dir).exists === false)
} finally {
  rmSync(dir, { recursive: true, force: true })
}

console.log('design-hub context: ' + String(checks) + ' checks passed')
