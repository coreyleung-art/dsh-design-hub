import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { basename, extname, join, relative } from 'node:path'
import { inspectVideo } from './video.js'

// 从用户级 winget 包目录里找 Gyan.FFmpeg 的 ffmpeg.exe（不再硬编码某个用户名/版本号）。
function wingetFfmpegCandidates() {
  const local = process.env.LOCALAPPDATA
  if (typeof local !== 'string' || local === '') return []
  const packagesDir = join(local, 'Microsoft', 'WinGet', 'Packages')
  let names = []
  try { names = readdirSync(packagesDir) } catch { return [] }
  const bins = []
  for (const name of names) {
    if (name.toLowerCase().indexOf('gyan.ffmpeg') !== 0) continue
    const pkgDir = join(packagesDir, name)
    try {
      for (const version of readdirSync(pkgDir)) {
        const candidate = join(pkgDir, version, 'bin', 'ffmpeg.exe')
        if (existsSync(candidate)) bins.push(candidate)
      }
    } catch { /* 下一个包 */ }
  }
  return bins
}

const CANDIDATES = [
  process.env.FFMPEG_PATH,
  'ffmpeg',
  ...wingetFfmpegCandidates(),
].filter(Boolean)

function findBinary(name, candidates) {
  for (const candidate of candidates) {
    try {
      if (candidate === name) {
        const probe = spawnSync('where.exe', [name], { encoding: 'utf8', windowsHide: true })
        const line = String(probe.stdout || '').split(/\r?\n/).find((entry) => entry.trim() !== '')
        if (probe.status === 0 && line) return line.trim()
      } else if (existsSync(candidate)) {
        return candidate
      }
    } catch { /* next */ }
  }
  return undefined
}

export function findFfmpeg() {
  return findBinary('ffmpeg', CANDIDATES)
}

export function findFfprobe() {
  return findBinary('ffprobe', CANDIDATES.map((entry) => entry.replace(/ffmpeg\.exe$/i, 'ffprobe.exe')))
}

function durationOf(ffprobe, path) {
  try {
    const output = execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', path], { encoding: 'utf8', windowsHide: true, timeout: 30000 })
    const value = Number(String(output).trim())
    return Number.isFinite(value) && value > 0 ? value : 0
  } catch { return 0 }
}

function safeName(path) {
  return basename(path).replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 40) || 'video'
}

export function extractVideoFrames(path, outputDir, options = {}) {
  const ffmpeg = findFfmpeg()
  const ffprobe = findFfprobe()
  if (ffmpeg === undefined || ffprobe === undefined) return { ok: false, available: false, error: '未找到 ffmpeg/ffprobe；无法提取视频帧。' }
  const duration = durationOf(ffprobe, path)
  if (duration <= 0) return { ok: false, available: true, error: '无法读取视频时长。' }
  mkdirSync(outputDir, { recursive: true })
  const count = Math.max(2, Math.min(12, Number(options.count) || 5))
  const width = Math.max(160, Math.min(1920, Number(options.width) || 640))
  const times = count === 1 ? [0] : Array.from({ length: count }, (_, index) => {
    if (index === 0) return 0
    if (index === count - 1) return Math.max(0, duration - 0.08)
    return Math.round((duration * index / (count - 1)) * 1000) / 1000
  })
  const frames = []
  for (let index = 0; index < times.length; index += 1) {
    const time = times[index]
    const output = join(outputDir, safeName(path) + '-' + String(index + 1).padStart(2, '0') + '.png')
    const result = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-ss', String(time), '-i', path, '-frames:v', '1', '-vf', 'scale=' + String(width) + ':-2', '-y', output], { encoding: 'utf8', windowsHide: true, timeout: 30000 })
    if (result.status !== 0 || existsSync(output) === false) continue
    frames.push({ index, time, path: output, relativePath: relative(outputDir, output), bytes: statSync(output).size })
  }
  let blackFrames = []
  try {
    const result = spawnSync(ffmpeg, ['-hide_banner', '-i', path, '-vf', 'blackdetect=d=0.1:pix_th=0.10', '-an', '-f', 'null', '-'], { encoding: 'utf8', windowsHide: true, timeout: 30000 })
    const text = String(result.stderr || '')
    const matches = text.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)/g)
    blackFrames = Array.from(matches).map((match) => ({ start: Number(match[1]), end: Number(match[2]) }))
  } catch { /* optional detector */ }
  return { ok: true, available: true, duration: Math.round(duration * 1000) / 1000, frames, blackFrames, ffmpeg }
}

function detectBlackFrames(ffmpeg, path) {
  try {
    const result = spawnSync(ffmpeg, ['-hide_banner', '-i', path, '-vf', 'blackdetect=d=0.1:pix_th=0.10', '-an', '-f', 'null', '-'], { encoding: 'utf8', windowsHide: true, timeout: 30000 })
    const text = String(result.stderr || '')
    const matches = text.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)/g)
    return Array.from(matches).map((match) => ({ start: Number(match[1]), end: Number(match[2]) }))
  } catch { return [] }
}

export function extractFramesAt(path, outputDir, times, options = {}) {
  const ffmpeg = findFfmpeg()
  if (ffmpeg === undefined) return { ok: false, available: false, error: '未找到 ffmpeg。' }
  mkdirSync(outputDir, { recursive: true })
  const width = Math.max(160, Math.min(1920, Number(options.width) || 640))
  const height = Math.max(90, Math.min(1080, Number(options.height) || 360))
  const pad = options.pad === true
  const filter = pad
    ? 'scale=' + String(width) + ':' + String(height) + ':force_original_aspect_ratio=decrease,pad=' + String(width) + ':' + String(height) + ':(ow-iw)/2:(oh-ih)/2'
    : 'scale=' + String(width) + ':-2'
  const frames = []
  for (let index = 0; index < times.length; index += 1) {
    const time = times[index]
    const output = join(outputDir, safeName(path) + '-' + String(index + 1).padStart(2, '0') + '.png')
    const result = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-ss', String(time), '-i', path, '-frames:v', '1', '-vf', filter, '-y', output], { encoding: 'utf8', windowsHide: true, timeout: 30000 })
    if (result.status !== 0 || existsSync(output) === false) continue
    frames.push({ index, time, path: output, relativePath: relative(outputDir, output), bytes: statSync(output).size })
  }
  return { ok: frames.length > 0, available: true, frames }
}

export function frameSsim(beforePath, afterPath) {
  const ffmpeg = findFfmpeg()
  if (ffmpeg === undefined) return { ok: false, error: '未找到 ffmpeg。' }
  const result = spawnSync(ffmpeg, ['-hide_banner', '-i', beforePath, '-i', afterPath, '-filter_complex', '[0:v]scale=640:360:force_original_aspect_ratio=decrease,pad=640:360:(ow-iw)/2:(oh-ih)/2[a];[1:v]scale=640:360:force_original_aspect_ratio=decrease,pad=640:360:(ow-iw)/2:(oh-ih)/2[b];[a][b]ssim', '-f', 'null', '-'], { encoding: 'utf8', windowsHide: true, timeout: 30000 })
  const text = String(result.stderr || '')
  const match = text.match(/All:([0-9.]+)/)
  if (match === null) return { ok: false, error: '无法计算 SSIM。' }
  const ssim = Number(match[1])
  return { ok: true, ssim, differenceScore: Math.round((1 - ssim) * 10000) / 100 }
}

export function stackFrames(leftPath, rightPath, outputPath) {
  const ffmpeg = findFfmpeg()
  if (ffmpeg === undefined) return { ok: false, error: '未找到 ffmpeg。' }
  const result = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-i', leftPath, '-i', rightPath, '-filter_complex', 'hstack=inputs=2', '-y', outputPath], { encoding: 'utf8', windowsHide: true, timeout: 30000 })
  return { ok: result.status === 0 && existsSync(outputPath), path: outputPath }
}

export function compareVideoFrames(beforePath, afterPath, outputDir, options = {}) {
  const ffmpeg = findFfmpeg()
  const ffprobe = findFfprobe()
  if (ffmpeg === undefined || ffprobe === undefined) return { ok: false, available: false, error: '未找到 ffmpeg/ffprobe。' }
  const beforeDuration = durationOf(ffprobe, beforePath)
  const afterDuration = durationOf(ffprobe, afterPath)
  if (beforeDuration <= 0 || afterDuration <= 0) return { ok: false, error: '无法读取视频时长。' }
  const duration = Math.min(beforeDuration, afterDuration)
  const count = Math.max(2, Math.min(12, Number(options.count) || 5))
  const times = Array.from({ length: count }, (_, index) => {
    if (index === 0) return 0
    if (index === count - 1) return Math.max(0, duration - 0.08)
    return Math.round((duration * index / (count - 1)) * 1000) / 1000
  })
  mkdirSync(outputDir, { recursive: true })
  const beforeDir = join(outputDir, 'before')
  const afterDir = join(outputDir, 'after')
  const pairDir = join(outputDir, 'pairs')
  const before = extractFramesAt(beforePath, beforeDir, times, { width: 640, height: 360, pad: true })
  const after = extractFramesAt(afterPath, afterDir, times, { width: 640, height: 360, pad: true })
  if (before.ok !== true || after.ok !== true) return { ok: false, error: '视频帧提取失败。' }
  mkdirSync(pairDir, { recursive: true })
  const pairs = []
  for (let index = 0; index < Math.min(before.frames.length, after.frames.length); index += 1) {
    const left = before.frames[index]
    const right = after.frames[index]
    const sidePath = join(pairDir, 'pair-' + String(index + 1).padStart(2, '0') + '.png')
    const stacked = stackFrames(left.path, right.path, sidePath)
    const ssim = frameSsim(left.path, right.path)
    pairs.push({
      index,
      time: left.time,
      first: index === 0,
      last: index === before.frames.length - 1,
      before: left.path,
      after: right.path,
      sideBySide: stacked.ok === true ? sidePath : '',
      ssim: ssim.ok === true ? ssim.ssim : null,
      differenceScore: ssim.ok === true ? ssim.differenceScore : null,
    })
  }
  const scored = pairs.filter((pair) => pair.differenceScore !== null)
  const averageDifference = scored.length === 0 ? null : Math.round(scored.reduce((sum, pair) => sum + pair.differenceScore, 0) / scored.length * 100) / 100
  const beforeBlack = detectBlackFrames(ffmpeg, beforePath)
  const afterBlack = detectBlackFrames(ffmpeg, afterPath)
  return {
    ok: true,
    duration: Math.round(duration * 1000) / 1000,
    times,
    pairs,
    averageDifference,
    firstFrame: pairs[0] || null,
    lastFrame: pairs[pairs.length - 1] || null,
    blackFrames: { before: beforeBlack, after: afterBlack, changed: JSON.stringify(beforeBlack) !== JSON.stringify(afterBlack) },
  }
}

export function compareVideos(beforePath, afterPath) {
  const before = inspectVideo(beforePath)
  const after = inspectVideo(afterPath)
  if (before.ok !== true) return before
  if (after.ok !== true) return after
  const metrics = [
    ['width', '宽度'], ['height', '高度'], ['duration', '时长'], ['fps', '帧率'],
    ['codec', '视频编码'], ['audioChannels', '音轨'], ['bitrate', '码率'],
  ].map(([key, label]) => ({ key, label, before: before.video[key], after: after.video[key], changed: JSON.stringify(before.video[key]) !== JSON.stringify(after.video[key]) }))
  return { ok: true, before: before.video, after: after.video, metrics, changes: metrics.filter((metric) => metric.changed) }
}

export function probeVideoStreams(path) {
  const ffprobe = findFfprobe()
  if (ffprobe === undefined) return { ok: false, available: false, error: '未找到 ffprobe。' }
  try {
    const output = execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'stream=index,codec_type,codec_name,channels,sample_rate,bit_rate:stream_tags=language,title', '-of', 'json', path], { encoding: 'utf8', windowsHide: true, timeout: 30000 })
    const parsed = JSON.parse(output)
    const streams = Array.isArray(parsed.streams) ? parsed.streams : []
    const pick = (type) => streams.filter((stream) => stream.codec_type === type).map((stream) => ({
      index: stream.index,
      codec: stream.codec_name || '',
      language: stream.tags && stream.tags.language ? stream.tags.language : '',
      title: stream.tags && stream.tags.title ? stream.tags.title : '',
      channels: Number(stream.channels) || 0,
      sampleRate: Number(stream.sample_rate) || 0,
      bitrate: Number(stream.bit_rate) || 0,
    }))
    return { ok: true, available: true, video: pick('video'), audio: pick('audio'), subtitles: pick('subtitle') }
  } catch (error) {
    return { ok: false, available: true, error: String(error && error.message ? error.message : error) }
  }
}

export function extractSubtitles(path, outputDir, options = {}) {
  const ffmpeg = findFfmpeg()
  if (ffmpeg === undefined) return { ok: false, available: false, error: '未找到 ffmpeg。' }
  const probe = probeVideoStreams(path)
  if (probe.ok !== true) return probe
  if (probe.subtitles.length === 0) return { ok: false, available: true, error: '视频没有内嵌字幕轨。', tracks: [] }
  const trackIndex = Math.max(0, Math.min(probe.subtitles.length - 1, Number(options.trackIndex) || 0))
  mkdirSync(outputDir, { recursive: true })
  const output = join(outputDir, safeName(path) + '-' + String(trackIndex + 1).padStart(2, '0') + '.srt')
  const result = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-i', path, '-map', '0:s:' + String(trackIndex), '-c:s', 'srt', '-y', output], { encoding: 'utf8', windowsHide: true, timeout: 30000 })
  if (result.status !== 0 || existsSync(output) === false) return { ok: false, available: true, error: '字幕轨导出失败：' + String(result.stderr || '').slice(0, 500) }
  let content = ''
  try { content = readFileSync(output, 'utf8') } catch { /* keep path */ }
  return { ok: true, available: true, path: output, relativePath: relative(outputDir, output), trackIndex, track: probe.subtitles[trackIndex], tracks: probe.subtitles, content }
}

export function renderSubtitles(value) {
  if (value === null || value === undefined || value.ok !== true) return '# Video subtitles\n\n' + String(value?.error || 'No result.')
  return ['# Video subtitles', '', '- file: `' + String(value.path) + '`', '- track: ' + String(value.trackIndex + 1) + ' · ' + String(value.track.codec || '') + ' · ' + String(value.track.language || 'unknown'), '', '```srt', String(value.content || '').trim().slice(0, 4000), '```'].join('\n')
}

export function renderFrames(value) {
  if (value === null || value === undefined || value.ok !== true) return '# Video frames\n\n' + String(value?.error || 'No result.')
  return [
    '# Video frames',
    '',
    '- duration: ' + String(value.duration) + 's',
    '- frames: ' + String(value.frames.length),
    '- black ranges: ' + String(value.blackFrames.length),
    ...value.frames.map((frame) => '- t=' + String(frame.time) + 's · `' + frame.path + '`'),
  ].join('\n')
}

export function renderVideoCompare(value) {
  if (value === null || value === undefined || value.ok !== true) return '# Video compare\n\n' + String(value?.error || 'No result.')
  return ['# Video compare', '', ...value.metrics.map((metric) => '- ' + metric.label + ': ' + String(metric.before) + ' → ' + String(metric.after) + (metric.changed ? ' *' : ''))].join('\n')
}
