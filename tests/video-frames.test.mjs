import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { extractVideoFrames, compareVideos, compareVideoFrames, probeVideoStreams, extractSubtitles, findFfmpeg } from '../lib/video-frames.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const ffmpeg = findFfmpeg()
const fixtures = ['../video-samples/demo-1080.mp4', '../video-samples/demo-540.mp4', '../video-samples/demo-with-subtitles.mp4']
if (ffmpeg === undefined || !fixtures.every((fixture) => existsSync(fixture))) {
  console.log('design-hub video frames: skipped (ffmpeg or video fixtures unavailable)')
} else {
  const dir = mkdtempSync(join(tmpdir(), 'design-video-frames-'))
  try {
    const inspected = extractVideoFrames('../video-samples/demo-1080.mp4', dir, { count: 3 })
    check('frames ok', inspected.ok === true && inspected.frames.length === 3)
    check('frames times', inspected.frames[0].time === 0 && inspected.frames[2].time > 0)
    const compared = compareVideos('../video-samples/demo-1080.mp4', '../video-samples/demo-540.mp4')
    check('compare ok', compared.ok === true && compared.changes.some((metric) => metric.key === 'width'))
    check('compare fps', compared.changes.some((metric) => metric.key === 'fps'))
    const probe = probeVideoStreams('../video-samples/demo-1080.mp4')
    check('probe streams', probe.ok === true && probe.video.length === 1 && probe.audio.length === 1 && probe.subtitles.length === 0)
    const frameCompare = compareVideoFrames('../video-samples/demo-1080.mp4', '../video-samples/demo-540.mp4', join(dir, 'compare'), { count: 3 })
    check('frame compare', frameCompare.ok === true && frameCompare.pairs.length === 3 && frameCompare.averageDifference > 0)
    check('frame compare side by side', frameCompare.pairs.every((pair) => pair.sideBySide !== '' && pair.ssim !== null))
    check('frame compare first last', frameCompare.firstFrame.first === true && frameCompare.lastFrame.last === true)
    const subtitles = extractSubtitles('../video-samples/demo-with-subtitles.mp4', join(dir, 'subtitles'))
    check('subtitles', subtitles.ok === true && subtitles.content.includes('Hello design hub') && subtitles.track.language === 'eng')
    console.log('design-hub video frames: ' + String(checks) + ' checks passed')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
