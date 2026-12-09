/**
 * Video review pack — container metadata, delivery presets and preflight.
 *
 * MP4/MOV are parsed directly from ISO BMFF boxes; ffprobe is not required for
 * the common path. It does not transcode, cut, caption-burn or render frames.
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname } from 'node:path'

export const VIDEO_FORMATS = [
  { id: 'landscape-1080p', label: '横版 1080p', width: 1920, height: 1080, fps: 30, aspect: '16:9', maxDuration: 600 },
  { id: 'landscape-4k', label: '横版 4K', width: 3840, height: 2160, fps: 30, aspect: '16:9', maxDuration: 600 },
  { id: 'vertical-1080x1920', label: '竖版 1080×1920', width: 1080, height: 1920, fps: 30, aspect: '9:16', maxDuration: 180 },
  { id: 'square-1080', label: '方图 1080', width: 1080, height: 1080, fps: 30, aspect: '1:1', maxDuration: 120 },
  { id: 'portrait-1080x1350', label: '竖版 4:5', width: 1080, height: 1350, fps: 30, aspect: '4:5', maxDuration: 180 },
  { id: 'cinema-4k', label: '电影 4K 24fps', width: 3840, height: 2160, fps: 24, aspect: '16:9', maxDuration: 1800 },
]

function isFile(path) {
  try { return existsSync(path) && statSync(path).isFile() } catch { return false }
}

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function boxes(buffer, start, end) {
  const output = []
  let offset = start
  while (offset + 8 <= end) {
    let size = buffer.readUInt32BE(offset)
    const type = buffer.toString('ascii', offset + 4, offset + 8)
    let header = 8
    if (size === 1) {
      if (offset + 16 > end) break
      size = Number(buffer.readBigUInt64BE(offset + 8))
      header = 16
    } else if (size === 0) {
      size = end - offset
    }
    if (size < header || offset + size > end) break
    output.push({ type, start: offset, body: offset + header, end: offset + size, size })
    offset += size
  }
  return output
}

function child(buffer, box, type) {
  return boxes(buffer, box.body, box.end).find((entry) => entry.type === type)
}

function childPath(buffer, box, path) {
  let current = box
  for (const type of path) {
    const next = child(buffer, current, type)
    if (next === undefined) return undefined
    current = next
  }
  return current
}

function mvhdDuration(buffer, box) {
  if (box === undefined) return { timescale: 0, duration: 0 }
  const version = buffer.readUInt8(box.body)
  if (version === 1) {
    return {
      timescale: buffer.readUInt32BE(box.body + 20),
      duration: Number(buffer.readBigUInt64BE(box.body + 24)),
    }
  }
  return {
    timescale: buffer.readUInt32BE(box.body + 12),
    duration: buffer.readUInt32BE(box.body + 16),
  }
}

function tkhdSize(buffer, box) {
  if (box === undefined) return { width: 0, height: 0 }
  return {
    width: buffer.readUInt32BE(box.end - 8) / 65536,
    height: buffer.readUInt32BE(box.end - 4) / 65536,
  }
}

function mdhdDuration(buffer, box) {
  if (box === undefined) return { timescale: 0, duration: 0 }
  const version = buffer.readUInt8(box.body)
  if (version === 1) {
    return {
      timescale: buffer.readUInt32BE(box.body + 20),
      duration: Number(buffer.readBigUInt64BE(box.body + 24)),
    }
  }
  return {
    timescale: buffer.readUInt32BE(box.body + 12),
    duration: buffer.readUInt32BE(box.body + 16),
  }
}

function handlerType(buffer, box) {
  if (box === undefined) return ''
  return buffer.toString('ascii', box.body + 8, box.body + 12)
}

function codecOf(buffer, stsd) {
  if (stsd === undefined) return ''
  const entry = stsd.body + 8
  if (entry + 8 > stsd.end) return ''
  return buffer.toString('ascii', entry + 4, entry + 8)
}

function audioOf(buffer, stsd) {
  if (stsd === undefined) return { channels: 0, sampleRate: 0 }
  const entry = stsd.body + 8
  if (entry + 36 > stsd.end) return { channels: 0, sampleRate: 0 }
  return {
    channels: buffer.readUInt16BE(entry + 24),
    sampleRate: buffer.readUInt32BE(entry + 32) / 65536,
  }
}

function fpsOf(buffer, stbl, durationSeconds) {
  const stts = child(buffer, stbl, 'stts')
  if (stts === undefined || durationSeconds <= 0) return 0
  const count = buffer.readUInt32BE(stts.body + 4)
  let samples = 0
  for (let index = 0; index < count; index += 1) {
    const at = stts.body + 8 + index * 8
    if (at + 8 > stts.end) break
    samples += buffer.readUInt32BE(at)
  }
  return Math.round((samples / durationSeconds) * 1000) / 1000
}

export function inspectVideo(path) {
  if (typeof path !== 'string' || path.trim() === '') return { ok: false, error: 'inspect 需要视频路径。' }
  if (!isFile(path)) return { ok: false, error: '视频不存在：' + path }
  const stat = statSync(path)
  const format = extname(path).toLowerCase().replace('.', '')
  const bytes = stat.size
  if (format !== 'mp4' && format !== 'm4v' && format !== 'mov') {
    return {
      ok: true,
      video: { format, container: format, bytes, width: 0, height: 0, duration: 0, fps: 0, codec: '', audioChannels: 0, audioSampleRate: 0, bitrate: 0, captions: false, poster: false },
      warnings: ['P0 只解析 MP4/MOV/M4V 元数据；' + format.toUpperCase() + ' 仅登记文件信息。'],
    }
  }
  try {
    const buffer = readFileSync(path)
    const top = boxes(buffer, 0, buffer.length)
    const moov = top.find((box) => box.type === 'moov')
    if (moov === undefined) return { ok: false, error: 'MP4 缺少 moov（可能是流式/损坏文件）。' }
    const header = mvhdDuration(buffer, child(buffer, moov, 'mvhd'))
    const videoTrak = boxes(buffer, moov.body, moov.end).filter((box) => box.type === 'trak').find((trak) => {
      const mdia = child(buffer, trak, 'mdia')
      return handlerType(buffer, mdia === undefined ? undefined : child(buffer, mdia, 'hdlr')) === 'vide'
    })
    const audioTrak = boxes(buffer, moov.body, moov.end).filter((box) => box.type === 'trak').find((trak) => {
      const mdia = child(buffer, trak, 'mdia')
      return handlerType(buffer, mdia === undefined ? undefined : child(buffer, mdia, 'hdlr')) === 'soun'
    })
    const videoMdia = videoTrak === undefined ? undefined : child(buffer, videoTrak, 'mdia')
    const videoStbl = videoMdia === undefined ? undefined : childPath(buffer, videoMdia, ['minf', 'stbl'])
    const videoMdhd = mdhdDuration(buffer, videoMdia === undefined ? undefined : child(buffer, videoMdia, 'mdhd'))
    const size = tkhdSize(buffer, videoTrak === undefined ? undefined : child(buffer, videoTrak, 'tkhd'))
    const duration = header.timescale > 0 ? header.duration / header.timescale : (videoMdhd.timescale > 0 ? videoMdhd.duration / videoMdhd.timescale : 0)
    const seconds = Math.round(duration * 1000) / 1000
    const videoStsd = videoStbl === undefined ? undefined : child(buffer, videoStbl, 'stsd')
    const audioStsd = audioTrak === undefined ? undefined : childPath(buffer, audioTrak, ['mdia', 'minf', 'stbl', 'stsd'])
    const audio = audioOf(buffer, audioStsd)
    const fps = videoStbl === undefined ? 0 : fpsOf(buffer, videoStbl, seconds)
    return {
      ok: true,
      video: {
        format,
        container: format,
        bytes,
        width: Math.round(size.width),
        height: Math.round(size.height),
        duration: seconds,
        fps,
        codec: codecOf(buffer, videoStsd),
        audioCodec: codecOf(buffer, audioStsd),
        audioChannels: audio.channels,
        audioSampleRate: Math.round(audio.sampleRate),
        bitrate: seconds > 0 ? Math.round((bytes * 8) / seconds) : 0,
        captions: false,
        poster: false,
      },
      warnings: [],
    }
  } catch (error) {
    return { ok: false, error: String(error && error.message ? error.message : error) }
  }
}

export function planVideo(input = {}) {
  const format = typeof input.formatId === 'string' ? VIDEO_FORMATS.find((entry) => entry.id === input.formatId) : undefined
  if (input.formatId !== undefined && format === undefined) return { ok: false, error: '未知视频格式：' + input.formatId }
  const base = format || {}
  const plan = {
    formatId: format === undefined ? 'custom' : format.id,
    width: Math.round(number(input.width, base.width || 1920)),
    height: Math.round(number(input.height, base.height || 1080)),
    fps: number(input.fps, base.fps || 30),
    maxDuration: number(input.maxDuration, base.maxDuration || 600),
    aspect: base.aspect || '',
    captions: input.captions !== false,
    audio: input.audio !== false,
    container: typeof input.container === 'string' ? input.container : 'mp4',
  }
  const risks = []
  if (plan.width === 0 || plan.height === 0) risks.push('缺少画面尺寸。')
  if (plan.fps !== 24 && plan.fps !== 25 && plan.fps !== 30 && plan.fps !== 50 && plan.fps !== 60) risks.push('非常用帧率：' + String(plan.fps) + 'fps，确认播放端兼容性。')
  if (plan.captions) risks.push('需要字幕：确认外挂字幕或平台自动字幕方案。')
  return {
    ok: true,
    plan,
    risks,
    next: { tool: 'design_video', args: { action: 'preflight', video: plan }, why: '检查分辨率/帧率/时长/音轨/字幕' },
  }
}

export function preflightVideo(input = {}, targetOptions = {}) {
  const video = input !== null && typeof input === 'object' && input.video !== null && typeof input.video === 'object' ? input.video : (input !== null && typeof input === 'object' ? input : {})
  const target = targetOptions !== null && typeof targetOptions === 'object' ? targetOptions : {}
  const format = typeof target.formatId === 'string' ? VIDEO_FORMATS.find((entry) => entry.id === target.formatId) : undefined
  const formatBase = format || {}
  const findings = []
  const width = number(video.width, 0)
  const height = number(video.height, 0)
  const fps = number(video.fps, 0)
  const duration = number(video.duration, 0)
  const targetWidth = number(target.width, formatBase.width || 0)
  const targetHeight = number(target.height, formatBase.height || 0)
  const targetFps = number(target.fps, formatBase.fps || 0)
  const maxDuration = number(target.maxDuration, formatBase.maxDuration || 0)
  if (!(number(video.bytes, 0) > 0) && video.source !== 'plan') findings.push({ ruleId: 'video.file', severity: 'error', where: 'video.bytes', expected: '> 0', actual: 'missing', fix: '确认视频文件可读且非空。' })
  if (!(width > 0) || !(height > 0)) findings.push({ ruleId: 'video.size', severity: 'error', where: 'video.width/height', expected: '> 0', actual: String(width) + '×' + String(height), fix: '读取视频分辨率，或补充交付尺寸。' })
  if (targetWidth > 0 && targetHeight > 0 && width > 0 && height > 0 && (width < targetWidth || height < targetHeight)) {
    findings.push({ ruleId: 'video.resolution', severity: 'warning', where: 'video.width/height', expected: targetWidth + '×' + targetHeight, actual: width + '×' + height, fix: '换更高分辨率母版，或确认目标平台可接受。' })
  }
  if (targetFps > 0 && fps > 0 && Math.abs(fps - targetFps) > 1) {
    findings.push({ ruleId: 'video.fps', severity: 'warning', where: 'video.fps', expected: String(targetFps), actual: String(fps), fix: '统一帧率，避免转码后卡顿/重复帧。' })
  }
  if (duration <= 0) findings.push({ ruleId: 'video.duration', severity: 'error', where: 'video.duration', expected: '> 0', actual: 'missing', fix: '读取容器时长。' })
  else if (maxDuration > 0 && duration > maxDuration) {
    findings.push({ ruleId: 'video.duration', severity: 'warning', where: 'video.duration', expected: '<= ' + String(maxDuration) + 's', actual: String(duration) + 's', fix: '按平台时长上限剪辑或拆分。' })
  }
  if (target.requireAudio === true && number(video.audioChannels, 0) === 0) {
    findings.push({ ruleId: 'video.audio', severity: 'warning', where: 'video.audioChannels', expected: '> 0', actual: '0', fix: '补音轨，或确认交付为静音视频。' })
  }
  if (target.requireCaptions === true && video.captions !== true) {
    findings.push({ ruleId: 'video.captions', severity: 'warning', where: 'video.captions', expected: 'true', actual: 'false', fix: '补外挂字幕/SRT，或确认平台自动字幕。' })
  }
  if (duration > 0 && number(video.bitrate, 0) > 0 && number(video.bitrate, 0) < 1_500_000) {
    findings.push({ ruleId: 'video.bitrate', severity: 'info', where: 'video.bitrate', expected: '>= 1.5 Mbps for 1080p', actual: String(Math.round(number(video.bitrate, 0) / 1000)) + ' kbps', fix: '确认压缩后画质；必要时提高码率。' })
  }
  const aspect = width > 0 && height > 0 ? width / height : 0
  const targetAspect = targetWidth > 0 && targetHeight > 0 ? targetWidth / targetHeight : (formatBase.aspect === '9:16' ? 9 / 16 : formatBase.aspect === '1:1' ? 1 : formatBase.aspect === '4:5' ? 4 / 5 : formatBase.aspect === '16:9' ? 16 / 9 : 0)
  if (aspect > 0 && targetAspect > 0 && Math.abs(aspect - targetAspect) > 0.02) {
    findings.push({ ruleId: 'video.aspect', severity: 'error', where: 'video.aspect', expected: formatBase.aspect || String(Math.round(targetAspect * 100) / 100), actual: String(Math.round(aspect * 100) / 100), fix: '按目标画幅重构，不要拉伸画面。' })
  }
  const errors = findings.filter((entry) => entry.severity === 'error').length
  const warnings = findings.filter((entry) => entry.severity === 'warning').length
  return {
    ok: true,
    verdict: errors > 0 ? 'fail' : warnings > 0 ? 'warn' : 'pass',
    score: Math.max(0, Math.min(100, 100 - errors * 18 - warnings * 6)),
    video: { width, height, fps, duration, bytes: number(video.bytes, 0), codec: typeof video.codec === 'string' ? video.codec : '', audioChannels: number(video.audioChannels, 0) },
    findings,
    counts: { errors, warnings, infos: findings.length - errors - warnings },
    manual: ['检查首帧/尾帧与品牌露出', '检查字幕安全区、响度与版权音乐', '确认平台转码后的实际播放效果'],
  }
}

export function batchPreflightVideo(video, options = {}) {
  const ids = Array.isArray(options.formatIds) && options.formatIds.length > 0
    ? options.formatIds
    : ['landscape-1080p', 'vertical-1080x1920', 'square-1080']
  const results = ids.map((formatId) => {
    const format = VIDEO_FORMATS.find((entry) => entry.id === formatId)
    if (format === undefined) return { formatId, ok: false, verdict: 'fail', score: 0, error: '未知格式：' + formatId, findings: [] }
    const result = preflightVideo({ video }, Object.assign({}, options, { formatId }))
    return {
      formatId,
      label: format.label,
      aspect: format.aspect,
      width: format.width,
      height: format.height,
      ok: result.ok,
      verdict: result.verdict,
      score: result.score,
      counts: result.counts,
      findings: result.findings,
    }
  })
  const summary = {
    pass: results.filter((entry) => entry.verdict === 'pass').length,
    warn: results.filter((entry) => entry.verdict === 'warn').length,
    fail: results.filter((entry) => entry.verdict === 'fail').length,
  }
  return { ok: true, results, summary }
}

export function renderVideoInspect(value) {
  if (value === null || value === undefined || value.ok !== true) return '# Video inspect\n\n' + String(value?.error || 'No result.')
  const video = value.video
  return [
    '# Video inspect · ' + String(video.format || video.container).toUpperCase(),
    '',
    '- size: ' + String(video.width) + '×' + String(video.height),
    '- duration: ' + String(video.duration) + 's · fps: ' + String(video.fps),
    '- codec: ' + (video.codec || 'unknown') + ' · audio: ' + String(video.audioChannels || 0) + 'ch',
    '- subtitles: ' + String(Array.isArray(video.subtitleTracks) ? video.subtitleTracks.length : 0) + ' · captions: ' + String(video.captions === true),
    '- bytes: ' + String(video.bytes) + ' · bitrate: ' + String(Math.round((video.bitrate || 0) / 1000)) + ' kbps',
    ...(Array.isArray(value.warnings) && value.warnings.length > 0 ? ['', '## Warnings', ...value.warnings.map((warning) => '- ' + warning)] : []),
  ].join('\n')
}

export function renderVideoPreflight(value) {
  if (value === null || value === undefined || value.ok !== true) return '# Video preflight\n\n' + String(value?.error || 'No result.')
  const lines = ['# Video preflight · ' + String(value.verdict).toUpperCase(), '', '- score: ' + String(value.score) + '/100', '- errors: ' + String(value.counts.errors) + ' · warnings: ' + String(value.counts.warnings)]
  for (const item of value.findings) lines.push('- [' + item.severity + '] `' + item.ruleId + '` ' + item.where + ' · expected ' + item.expected + ' · actual ' + item.actual)
  if (value.manual.length > 0) {
    lines.push('', '## Manual')
    for (const item of value.manual) lines.push('- ' + item)
  }
  return lines.join('\n')
}
