/**
 * Video review tests with a synthetic MP4 (ftyp + moov + one video trak).
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  VIDEO_FORMATS,
  inspectVideo,
  planVideo,
  preflightVideo,
  batchPreflightVideo,
  renderVideoInspect,
  renderVideoPreflight,
} from '../lib/video.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

function box(type, ...children) {
  const body = Buffer.concat(children)
  const head = Buffer.alloc(8)
  head.writeUInt32BE(8 + body.length, 0)
  head.write(type, 4, 4, 'ascii')
  return Buffer.concat([head, body])
}

function fullBox(type, payload) {
  const head = Buffer.alloc(4)
  head.writeUInt32BE(0, 0)
  return box(type, head, payload)
}

function makeMp4() {
  const mvhdBody = Buffer.alloc(100)
  mvhdBody.writeUInt32BE(1000, 8)
  mvhdBody.writeUInt32BE(5000, 12)

  const tkhdBody = Buffer.alloc(84)
  tkhdBody.writeUInt32BE(1920 * 65536, 76)
  tkhdBody.writeUInt32BE(1080 * 65536, 80)

  const mdhdBody = Buffer.alloc(24)
  mdhdBody.writeUInt32BE(1000, 8)
  mdhdBody.writeUInt32BE(5000, 12)

  const hdlrBody = Buffer.alloc(32)
  hdlrBody.write('vide', 4, 4, 'ascii')

  const stsdBody = Buffer.alloc(4 + 16)
  stsdBody.writeUInt32BE(1, 0)
  stsdBody.writeUInt32BE(16, 4)
  stsdBody.write('avc1', 8, 4, 'ascii')

  const sttsBody = Buffer.alloc(4 + 8)
  sttsBody.writeUInt32BE(1, 0)
  sttsBody.writeUInt32BE(150, 4)
  sttsBody.writeUInt32BE(1, 8)

  const stbl = box('stbl', fullBox('stsd', stsdBody), fullBox('stts', sttsBody))
  const minf = box('minf', stbl)
  const mdia = box('mdia', fullBox('mdhd', mdhdBody), fullBox('hdlr', hdlrBody), minf)
  const trak = box('trak', fullBox('tkhd', tkhdBody), mdia)
  const moov = box('moov', fullBox('mvhd', mvhdBody), trak)
  const ftyp = box('ftyp', Buffer.from('isom0000isom', 'ascii'))
  return Buffer.concat([ftyp, moov])
}

const dir = mkdtempSync(join(tmpdir(), 'design-hub-video-'))
try {
  const path = join(dir, 'promo.mp4')
  writeFileSync(path, makeMp4())
  const inspected = inspectVideo(path)
  check('inspect ok', inspected.ok === true)
  check('resolution', inspected.video.width === 1920 && inspected.video.height === 1080)
  check('duration', inspected.video.duration === 5)
  check('fps', inspected.video.fps === 30)
  check('codec', inspected.video.codec === 'avc1')
  check('codec render', renderVideoInspect(inspected).includes('avc1'))

  const good = preflightVideo({ video: inspected.video }, { formatId: 'landscape-1080p' })
  check('preflight pass', good.verdict === 'pass' && good.score === 100)
  const vertical = preflightVideo({ video: inspected.video }, { formatId: 'vertical-1080x1920', requireCaptions: true })
  check('aspect fail', vertical.verdict === 'fail' && vertical.findings.some((finding) => finding.ruleId === 'video.aspect'))
  check('caption warning', vertical.findings.some((finding) => finding.ruleId === 'video.captions'))
  check('preflight render', renderVideoPreflight(vertical).includes('FAIL'))

  const plan = planVideo({ formatId: 'vertical-1080x1920', captions: true })
  check('plan', plan.ok === true && plan.plan.width === 1080 && plan.plan.height === 1920)
  check('formats', VIDEO_FORMATS.length >= 6)
  const batch = batchPreflightVideo(inspected.video, { formatIds: ['landscape-1080p', 'vertical-1080x1920', 'square-1080'] })
  check('batch preflight', batch.ok === true && batch.results.length === 3 && batch.summary.fail === 2)
} finally {
  rmSync(dir, { recursive: true, force: true })
}

console.log('design-hub video: ' + String(checks) + ' checks passed')
