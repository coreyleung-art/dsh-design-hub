import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { addToCollection, cleanupOrphans, closeLibraries, createCollection, exportLibrary, gallery, getAsset, importLocal, importManifest, libraryStats, linkAsset, queryAssets, setAssetCover, setAssetFavorite, unlinkAsset, updateAssetRights, verifyLibrary } from '../lib/asset-library.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const project = mkdtempSync(join(tmpdir(), 'design-hub-assets-project-'))
const library = mkdtempSync(join(tmpdir(), 'design-hub-assets-library-'))
try {
  const work = join(project, '.design-hub', 'workbench')
  mkdirSync(work, { recursive: true })
  writeFileSync(join(project, 'hero.png'), 'fake-png')
  writeFileSync(join(project, 'notes.md'), '# notes')
  const manifest = {
    version: 1,
    artifacts: [
      { id: 'art-hero', title: 'Hero', kind: 'image', status: 'approved', tags: ['home'], files: [{ path: join(project, 'hero.png'), relativePath: 'hero.png', mime: 'image/png' }], source: 'upload', createdAt: '2026-01-01T00:00:00.000Z' },
      { id: 'art-notes', title: 'Notes', kind: 'doc', status: 'draft', tags: ['spec'], files: [{ path: join(project, 'notes.md'), relativePath: 'notes.md', mime: 'text/markdown' }], createdAt: '2026-01-02T00:00:00.000Z' },
      { id: 'art-missing', title: 'Missing', kind: 'image', status: 'draft', files: [{ path: join(project, 'missing.png') }] },
    ],
  }
  writeFileSync(join(work, 'manifest.json'), JSON.stringify(manifest))

  const dry = importManifest({ root: library, projectPath: project, dryRun: true })
  check('dry run', dry.ok === true && dry.dryRun === true && dry.counts.imported === 2)
  check('dry run no assets', libraryStats({ root: library }).assets === 0)

  const imported = importManifest({ root: library, projectPath: project, dryRun: false })
  check('import', imported.ok === true && imported.counts.imported === 2 && imported.warnings.some((warning) => warning.error === 'file-not-found'))
  const stats = libraryStats({ root: library })
  check('stats', stats.assets === 2 && stats.revisions === 2 && stats.files === 2)
  check('blob exists', existsSync(join(library, 'blobs', 'sha256')) === true)

  const query = queryAssets({ root: library, text: 'Hero' })
  check('query text', query.ok === true && query.total === 1 && query.assets[0].title === 'Hero')
  const byKind = queryAssets({ root: library, kind: 'doc' })
  check('query kind', byKind.total === 1 && byKind.assets[0].title === 'Notes')

  const hero = query.assets[0]
  const detail = getAsset({ root: library, id: hero.id })
  check('get', detail.ok === true && detail.asset.revisions.length === 1 && detail.asset.revisions[0].files.length === 1)
  check('rights default needs review', detail.asset.rightsStatus === 'needs-review')

  const linked = linkAsset({ root: library, projectPath: project, id: hero.id, role: 'hero' })
  check('link', linked.ok === true && existsSync(join(project, '.design-hub', 'asset-refs.json')) === true)
  const refs = JSON.parse(readFileSync(join(project, '.design-hub', 'asset-refs.json'), 'utf8'))
  check('refs written', refs.refs.some((ref) => ref.assetId === hero.id && ref.role === 'hero'))
  const byProject = queryAssets({ root: library, project: project })
  check('project query', byProject.total === 2)

  const repeat = importManifest({ root: library, projectPath: project, dryRun: false })
  check('idempotent import', repeat.counts.imported === 0 && repeat.counts.skipped === 2)
  const verify = verifyLibrary({ root: library })
  check('verify', verify.ok === true && verify.stats.files === 2)
  const exported = exportLibrary({ root: library })
  check('export', exported.ok === true && exported.count === 2 && existsSync(exported.path) === true)

  check('unlink', unlinkAsset({ root: library, projectPath: project, id: hero.id }).ok === true)
  const afterUnlink = JSON.parse(readFileSync(join(project, '.design-hub', 'asset-refs.json'), 'utf8'))
  check('unlink refs', afterUnlink.refs.every((ref) => ref.assetId !== hero.id))

  mkdirSync(join(project, '.design-hub', 'evidence'), { recursive: true })
  writeFileSync(join(project, '.design-hub', 'evidence', 'qa.png'), 'fake-evidence')
  mkdirSync(join(project, '.design-hub', 'gate'), { recursive: true })
  writeFileSync(join(project, '.design-hub', 'gate', 'directions.svg'), '<svg xmlns="http://www.w3.org/2000/svg"></svg>')
  writeFileSync(join(project, '.design-hub', 'prototypes.json'), JSON.stringify({ designs: [{ id: 'proto-a', title: 'Proto', currentRevision: 2, revisions: [{ revision: 1, html: '<html><body>one</body></html>' }, { revision: 2, html: '<html><body>two</body></html>' }] }] }))
  const localDry = importLocal({ root: library, projectPath: project, dryRun: true })
  check('local dry run', localDry.ok === true && localDry.counts.imported === 4)
  const local = importLocal({ root: library, projectPath: project, dryRun: false })
  check('local import', local.ok === true && local.counts.imported === 4)
  check('local dedupe', importLocal({ root: library, projectPath: project, dryRun: false }).counts.skipped === 4)
  check('local assets', libraryStats({ root: library }).assets === 6)

  const collection = createCollection({ root: library, name: 'Review set' })
  check('collection create', collection.ok === true && collection.collection.name === 'Review set')
  check('collection add', addToCollection({ root: library, name: 'Review set', id: hero.id }).ok === true)
  check('collection query', queryAssets({ root: library, collection: 'Review set' }).total === 1)
  const batch = addToCollection({ root: library, name: 'Review set', assetIds: [byKind.assets[0].id] })
  check('collection batch add', batch.ok === true && queryAssets({ root: library, collection: 'Review set' }).total === 2)
  const rights = updateAssetRights({ root: library, id: hero.id, rights: { status: 'clear', license: 'internal', allowedUses: ['internal'] } })
  check('rights update', rights.ok === true && rights.asset.rightsStatus === 'clear')
  check('favorite', setAssetFavorite({ root: library, id: hero.id }).ok === true && getAsset({ root: library, id: hero.id }).asset.favorite === true)
  check('cover', setAssetCover({ root: library, id: hero.id }).ok === true && getAsset({ root: library, id: hero.id }).asset.cover === true)
  check('gallery', gallery({ root: library }).groups.some((group) => group.count > 0))

  const orphanDir = join(library, 'blobs', 'sha256', 'ff', 'ff')
  mkdirSync(orphanDir, { recursive: true })
  writeFileSync(join(orphanDir, 'deadbeef'), 'orphan')
  const dryCleanup = cleanupOrphans({ root: library, dryRun: true })
  check('cleanup dry run', dryCleanup.orphanCount === 1 && dryCleanup.removed === 0)
  const cleanup = cleanupOrphans({ root: library, dryRun: false })
  check('cleanup removes orphan', cleanup.removed === 1 && !existsSync(join(orphanDir, 'deadbeef')))
} finally {
  closeLibraries()
  rmSync(project, { recursive: true, force: true })
  rmSync(library, { recursive: true, force: true })
}

console.log('design-hub assets: ' + checks + ' checks passed')
