/**
 * Design quality benchmark. Run: node tests/evals.test.mjs
 */
import assert from 'node:assert/strict'
import { EVAL_BRIEFS, runAllEvals, scorePlan } from '../lib/evals.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const results = runAllEvals()
check('eval count', results.length === EVAL_BRIEFS.length)

for (const result of results) {
  check(result.id + ' passed', result.passed === true)
  check(result.id + ' score', result.score >= 70)
  check(result.id + ' checks', Array.isArray(result.checks) && result.checks.length === 9)
}

const bad = scorePlan({ ok: true }, EVAL_BRIEFS[0])
check('bad plan score', bad.score < 70 && bad.passed === false)
check('bad plan issues', bad.issues.length > 0)

const table = results.map((result) => result.id + '=' + result.score).join(', ')
console.log('design-hub evals: ' + String(checks) + ' checks passed · ' + table)
