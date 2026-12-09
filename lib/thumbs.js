/**
 * Best-effort local thumbnail cache.
 *
 * Uses Windows System.Drawing through PowerShell (no native npm dependency);
 * on other platforms, or when generation fails, callers fall back to the
 * original file. The cache lives beside the manifest and is invalidated when
 * the source file is newer.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const MAX_SOURCE_BYTES = 80 * 1024 * 1024
const MAX_EDGE = 420

export function thumbnailPath(projectDir, artifactId, index) {
  return join(resolve(projectDir), '.design-hub', 'workbench', 'thumbs', artifactId + '-' + String(index) + '.jpg')
}

export function ensureThumbnail(projectDir, artifact, index, options = {}) {
  if (process.platform !== 'win32') return undefined
  const file = Array.isArray(artifact?.files) ? artifact.files[index] : undefined
  if (file === undefined || typeof file.path !== 'string' || file.exists === false) return undefined
  const mime = typeof file.mime === 'string' ? file.mime.toLowerCase() : ''
  if (!mime.startsWith('image/') || mime === 'image/svg+xml') return undefined
  let source
  try {
    source = statSync(file.path)
  } catch (error) {
    return undefined
  }
  if (!source.isFile() || source.size === 0 || source.size > MAX_SOURCE_BYTES) return undefined

  const path = options.cacheDir
    ? join(resolve(options.cacheDir), artifact.id + '-' + String(index) + '.jpg')
    : thumbnailPath(projectDir, artifact.id, index)
  try {
    if (existsSync(path) && statSync(path).mtimeMs >= source.mtimeMs) return { path, generated: false }
  } catch (error) { /* regenerate */ }

  mkdirSync(dirname(path), { recursive: true })
  const script = [
    'Add-Type -AssemblyName System.Drawing',
    '$src=$env:DSH_THUMB_SRC',
    '$dst=$env:DSH_THUMB_DST',
    '$img=[System.Drawing.Image]::FromFile($src)',
    'try {',
    '  $scale=[Math]::Min(1.0, ' + String(MAX_EDGE) + '/[Math]::Max($img.Width,$img.Height))',
    '  $w=[Math]::Max(1,[int]($img.Width*$scale))',
    '  $h=[Math]::Max(1,[int]($img.Height*$scale))',
    '  $bmp=New-Object System.Drawing.Bitmap($w,$h)',
    '  $g=[System.Drawing.Graphics]::FromImage($bmp)',
    '  $g.Clear([System.Drawing.Color]::White)',
    '  $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic',
    '  $g.DrawImage($img,0,0,$w,$h)',
    '  $bmp.Save($dst,[System.Drawing.Imaging.ImageFormat]::Jpeg)',
    '  $g.Dispose()',
    '  $bmp.Dispose()',
    '} finally { $img.Dispose() }',
  ].join('\n')
  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Sta', '-Command', script], {
    env: Object.assign({}, process.env, { DSH_THUMB_SRC: file.path, DSH_THUMB_DST: path }),
    timeout: 15000,
    windowsHide: true,
    stdio: 'ignore',
  })
  if (result.status !== 0 || !existsSync(path)) return undefined
  return { path, generated: true }
}
