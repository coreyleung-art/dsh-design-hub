import { parseSrt, qaSubtitles } from '../lib/video-subtitles.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const srt = `1
00:00:00,000 --> 00:00:01,000
Hello design hub subtitle that is intentionally too long for one line

2
00:00:00,900 --> 00:00:02,000
Fast cue
`
const cues = parseSrt(srt)
check('parse cues', cues.length === 2 && cues[0].duration === 1)
const report = qaSubtitles(srt)
check('qa report', report.ok === true && report.cues.length === 2)
check('qa overlaps', report.summary.overlaps === 1 && report.findings.some((finding) => finding.ruleId === 'subtitle.overlap'))
check('qa line length', report.findings.some((finding) => finding.ruleId === 'subtitle.line-length'))
check('qa cps', report.findings.some((finding) => finding.ruleId === 'subtitle.cps'))
check('qa verdict', report.verdict === 'warn' || report.verdict === 'fail')
console.log('design-hub video subtitles: ' + String(checks) + ' checks passed')
