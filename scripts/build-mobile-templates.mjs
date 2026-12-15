#!/usr/bin/env node
/**
 * Regenerate the checked-in mobile HTML templates from lib/mobile-scaffolds.js.
 * Run: node scripts/build-mobile-templates.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { listMobileScaffolds, runMobile } from '../lib/mobile.js'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'templates', 'mobile')
mkdirSync(OUT, { recursive: true })
for (const platformId of ['ios', 'android', 'harmonyos']) {
  for (const scaffold of listMobileScaffolds()) {
    const result = runMobile({ action: 'scaffold', platformId, templateId: scaffold.id })
    if (result.ok !== true) throw new Error(platformId + '/' + scaffold.id + ': ' + result.error)
    const file = join(OUT, result.filename)
    writeFileSync(file, result.html, 'utf8')
    console.log(result.filename, result.bytes + ' bytes')
  }
  const kit = runMobile({ action: 'kit', platformId })
  if (kit.ok !== true) throw new Error(platformId + '/component-kit: ' + kit.error)
  writeFileSync(join(OUT, kit.filename), kit.html, 'utf8')
  console.log(kit.filename, kit.bytes + ' bytes')
}
