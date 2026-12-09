import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

export const DIRECTION_BOARD_WIDTH = 1440
export const DIRECTION_BOARD_HEIGHT = 900

const ACCENTS = ['#b4472d', '#51624b', '#3f4d63']
const PALETTES = [
  ['#1f1d19', '#6f675b', '#b4472d', '#e8d8c8', '#f4f0e8'],
  ['#20231f', '#697064', '#51624b', '#d9dfd2', '#f1f3ed'],
  ['#1b1f27', '#667080', '#3f4d63', '#ccd5e2', '#eceff5'],
]

function root(projectDir) { return resolve(typeof projectDir === 'string' && projectDir.trim() !== '' ? projectDir : process.cwd()) }
function esc(value) { return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]) }
function line(value, max) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim()
  const out = []
  for (let index = 0; index < text.length; index += max) out.push(text.slice(index, index + max))
  return out.slice(0, 4)
}
function block(value, x, y, max, options = {}) {
  const lines = line(value, max)
  const size = options.size || 15
  const fill = options.fill || '#5f5a50'
  const gap = options.gap || 23
  if (lines.length === 0) return ''
  return '<text x="' + x + '" y="' + y + '" font-family="ui-sans-serif, Segoe UI, sans-serif" font-size="' + size + '" fill="' + fill + '" font-weight="' + (options.weight || 400) + '">' + lines.map((entry, index) => '<tspan x="' + x + '" dy="' + (index === 0 ? 0 : gap) + '">' + esc(entry) + '</tspan>').join('') + '</text>'
}
function paletteFor(direction, index) {
  const custom = Array.isArray(direction.palette) ? direction.palette.filter((color) => /^#[0-9a-fA-F]{6}$/.test(String(color))).slice(0, 5) : []
  return custom.length > 0 ? custom : PALETTES[index % PALETTES.length]
}

export function renderDirectionsBoard(gate) {
  const directions = Array.isArray(gate.directions) ? gate.directions.slice(0, 3) : []
  const selected = Number.isInteger(gate.selectedDirection) ? gate.selectedDirection : -1
  const brief = gate.brief || {}
  const cards = directions.map((direction, index) => {
    const x = 84 + index * 424
    const accent = ACCENTS[index % ACCENTS.length]
    const palette = paletteFor(direction, index)
    const isSelected = selected === index
    const swatches = palette.map((color, swatchIndex) => '<rect x="' + (x + 24 + swatchIndex * 68) + '" y="676" width="56" height="56" rx="5" fill="' + color + '" stroke="' + (swatchIndex === 0 ? '#d6ccbc' : 'none') + '"/>').join('')
    return [
      '<g>',
      '<rect x="' + x + '" y="196" width="400" height="648" rx="18" fill="#fffdf8" stroke="' + (isSelected ? accent : '#d6ccbc') + '" stroke-width="' + (isSelected ? 2 : 1) + '"/>',
      '<text x="' + (x + 24) + '" y="244" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="11" letter-spacing="2" fill="' + accent + '">DIRECTION ' + String(index + 1).padStart(2, '0') + (isSelected ? ' · SELECTED' : '') + '</text>',
      '<text x="' + (x + 24) + '" y="292" font-family="Georgia, Iowan Old Style, serif" font-size="36" fill="#1f1d19" letter-spacing="-1">' + esc(direction.title || ('Direction ' + (index + 1))) + '</text>',
      '<line x1="' + (x + 24) + '" y1="318" x2="' + (x + 376) + '" y2="318" stroke="#e6ddcf"/>',
      '<text x="' + (x + 24) + '" y="352" font-family="ui-sans-serif, Segoe UI, sans-serif" font-size="10" letter-spacing="1.4" fill="#857b6c">POSITIONING</text>',
      block(direction.positioning, x + 24, 382, 30, { size: 16, fill: '#2b2822', gap: 24 }),
      '<text x="' + (x + 24) + '" y="466" font-family="ui-sans-serif, Segoe UI, sans-serif" font-size="10" letter-spacing="1.4" fill="#857b6c">VISUAL DECISIONS</text>',
      block(direction.visual, x + 24, 494, 34, { size: 13, fill: '#5f5a50', gap: 20 }),
      '<text x="' + (x + 24) + '" y="584" font-family="ui-sans-serif, Segoe UI, sans-serif" font-size="10" letter-spacing="1.4" fill="#857b6c">USER OUTCOME</text>',
      block(direction.result, x + 24, 612, 34, { size: 13, fill: '#5f5a50', gap: 20 }),
      swatches,
      '<text x="' + (x + 24) + '" y="764" font-family="ui-sans-serif, Segoe UI, sans-serif" font-size="10" letter-spacing="1.4" fill="#857b6c">NOT DOING</text>',
      block(direction.notDoing, x + 24, 790, 38, { size: 12, fill: '#857b6c', gap: 18 }),
      '</g>',
    ].join('')
  }).join('')
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + DIRECTION_BOARD_WIDTH + '" height="' + DIRECTION_BOARD_HEIGHT + '" viewBox="0 0 ' + DIRECTION_BOARD_WIDTH + ' ' + DIRECTION_BOARD_HEIGHT + '" role="img" aria-label="Design directions">',
    '<rect width="1440" height="900" fill="#f4f0e8"/>',
    '<text x="84" y="74" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="11" letter-spacing="2.4" fill="#b4472d">DESIGN HUB · DIRECTIONS</text>',
    '<text x="84" y="138" font-family="Georgia, Iowan Old Style, serif" font-size="54" fill="#1f1d19" letter-spacing="-2">Three directions, one decision.</text>',
    '<text x="84" y="170" font-family="ui-sans-serif, Segoe UI, sans-serif" font-size="13" fill="#6f675b">' + esc(brief.goal || 'Choose a visual direction before building.') + '</text>',
    '<text x="1356" y="74" text-anchor="end" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="11" letter-spacing="1.4" fill="#857b6c">' + String(directions.length).padStart(2, '0') + ' / 03</text>',
    cards,
    '<text x="84" y="878" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="10" letter-spacing="1.2" fill="#857b6c">GENERATED FROM DESIGN GATE · ' + esc(new Date().toISOString().slice(0, 10)) + '</text>',
    '</svg>',
  ].join('')
}

export function writeDirectionsBoard(projectDir, gate) {
  const dir = join(root(projectDir), '.design-hub', 'gate')
  mkdirSync(dir, { recursive: true })
  const path = join(dir, 'directions.svg')
  writeFileSync(path, renderDirectionsBoard(gate) + '\n', 'utf8')
  return { path, relativePath: join('.design-hub', 'gate', 'directions.svg'), width: DIRECTION_BOARD_WIDTH, height: DIRECTION_BOARD_HEIGHT, generatedAt: new Date().toISOString() }
}
