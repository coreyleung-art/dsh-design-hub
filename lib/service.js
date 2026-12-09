/**
 * Public Design Hub service.
 *
 * Domain packs (video, engineering, ...) consume this instead of importing the
 * internal workbench/canvas modules. Every method resolves the project directory
 * at call time, so the service follows the active session unless a project path
 * is supplied explicitly.
 */
import {
  addAnnotation,
  attachArtifacts,
  createArtifact,
  createRun,
  getArtifact,
  getRun,
  listArtifacts,
  listRuns,
  readWorkbench,
  removeAnnotation,
  updateArtifact,
  updateRun,
  writeWorkbench,
} from './workbench.js'
import { appendEntry, mergePatch, readContext, writeContext } from './context.js'
import {
  addNodes,
  autoLayout,
  connectNodes,
  createBoard,
  latestBoard,
  listBoards,
  readBoard,
  removeEdge,
  removeNode,
  updateEdge,
  writeBoard,
} from './canvas.js'

function publicArtifact(artifact) {
  if (artifact === null || artifact === undefined) return artifact
  return {
    id: artifact.id,
    title: artifact.title,
    kind: artifact.kind,
    files: artifact.files,
    source: artifact.source,
    runId: artifact.runId,
    lineage: artifact.lineage || {},
    design: artifact.design || {},
    print: artifact.print || {},
    model3d: artifact.model3d || {},
    video: artifact.video || {},
    status: artifact.status,
    tags: artifact.tags || [],
    notes: artifact.notes || '',
    annotations: Array.isArray(artifact.annotations) ? artifact.annotations : [],
    parentId: artifact.parentId || '',
    createdAt: artifact.createdAt,
    updatedAt: artifact.updatedAt,
    version: artifact.version,
  }
}

export function createDesignHubService(options = {}) {
  const resolveProject = typeof options.resolveProject === 'function' ? options.resolveProject : () => process.cwd()
  const version = String(options.version || '0.0.0')

  function projectDir(projectPath) {
    return resolveProject(projectPath)
  }

  function withManifest(projectPath, action) {
    const dir = projectDir(projectPath)
    const read = readWorkbench(dir)
    const result = action(read.manifest, dir)
    return { ...result, project: dir }
  }

  return {
    name: 'designHub',
    version,

    artifacts: {
      add(input, projectPath) {
        return withManifest(projectPath, (manifest, dir) => {
          const created = createArtifact(manifest, input || {}, dir)
          if (created.ok !== true) return created
          const written = writeWorkbench(dir, manifest)
          return { ...created, artifact: publicArtifact(created.artifact), updatedAt: written.manifest.updatedAt }
        })
      },
      list(filter = {}, projectPath) {
        return withManifest(projectPath, (manifest) => ({ ok: true, artifacts: listArtifacts(manifest, filter).map(publicArtifact) }))
      },
      get(id, projectPath) {
        return withManifest(projectPath, (manifest) => {
          const artifact = getArtifact(manifest, id)
          return artifact === undefined ? { ok: false, error: '未知 artifact：' + id } : { ok: true, artifact: publicArtifact(artifact) }
        })
      },
      update(id, patch, projectPath) {
        return withManifest(projectPath, (manifest, dir) => {
          const updated = updateArtifact(manifest, id, patch)
          if (updated.ok !== true) return updated
          const written = writeWorkbench(dir, manifest)
          return { ...updated, artifact: publicArtifact(updated.artifact), updatedAt: written.manifest.updatedAt }
        })
      },
      annotate(id, annotation, projectPath) {
        return withManifest(projectPath, (manifest, dir) => {
          const added = addAnnotation(manifest, id, annotation)
          if (added.ok !== true) return added
          writeWorkbench(dir, manifest)
          return { ...added, artifact: publicArtifact(added.artifact) }
        })
      },
      removeAnnotation(id, annotationId, projectPath) {
        return withManifest(projectPath, (manifest, dir) => {
          const removed = removeAnnotation(manifest, id, annotationId)
          if (removed.ok !== true) return removed
          writeWorkbench(dir, manifest)
          return { ...removed, artifact: publicArtifact(removed.artifact) }
        })
      },
    },

    runs: {
      create(input, projectPath) {
        return withManifest(projectPath, (manifest, dir) => {
          const created = createRun(manifest, input || {})
          const written = writeWorkbench(dir, manifest)
          return { ...created, updatedAt: written.manifest.updatedAt }
        })
      },
      list(filter = {}, projectPath) {
        return withManifest(projectPath, (manifest) => ({ ok: true, runs: listRuns(manifest, filter) }))
      },
      get(id, projectPath) {
        return withManifest(projectPath, (manifest) => {
          const run = getRun(manifest, id)
          return run === undefined ? { ok: false, error: '未知 run：' + id } : { ok: true, run }
        })
      },
      update(id, patch, projectPath) {
        return withManifest(projectPath, (manifest, dir) => {
          const updated = updateRun(manifest, id, patch)
          if (updated.ok !== true) return updated
          const written = writeWorkbench(dir, manifest)
          return { ...updated, updatedAt: written.manifest.updatedAt }
        })
      },
      attach(id, artifactIds, projectPath) {
        return withManifest(projectPath, (manifest, dir) => {
          const attached = attachArtifacts(manifest, id, artifactIds)
          if (attached.ok !== true) return attached
          const written = writeWorkbench(dir, manifest)
          return { ...attached, updatedAt: written.manifest.updatedAt }
        })
      },
    },

    context: {
      get(projectPath) {
        const dir = projectDir(projectPath)
        return readContext(dir)
      },
      set(patch, projectPath) {
        const dir = projectDir(projectPath)
        const current = readContext(dir)
        const merged = mergePatch(current.context, patch || {})
        const written = writeContext(dir, merged)
        return { ok: true, context: written.context }
      },
      append(entry, projectPath) {
        const dir = projectDir(projectPath)
        const current = readContext(dir)
        const next = appendEntry(current.context, entry || {})
        const written = writeContext(dir, next)
        return { ok: true, context: written.context }
      },
    },

    boards: {
      list(projectPath) {
        return listBoards(projectDir(projectPath))
      },
      get(id, projectPath) {
        return readBoard(projectDir(projectPath), id)
      },
      latest(projectPath) {
        return latestBoard(projectDir(projectPath))
      },
      create(input, projectPath) {
        const dir = projectDir(projectPath)
        const artifacts = readWorkbench(dir).manifest.artifacts
        return createBoard(dir, input || {}, artifacts)
      },
      save(board, projectPath) {
        return writeBoard(projectDir(projectPath), board)
      },
      addNodes(id, artifactIds, projectPath) {
        const dir = projectDir(projectPath)
        const found = readBoard(dir, id)
        if (found.board === undefined) return { ok: false, error: '未知画布：' + id }
        const artifacts = readWorkbench(dir).manifest.artifacts
        const added = addNodes(found.board, artifacts, artifactIds)
        const saved = writeBoard(dir, added)
        return { ok: true, board: saved.board }
      },
      autoLayout(id, options, projectPath) {
        const dir = projectDir(projectPath)
        const found = readBoard(dir, id)
        if (found.board === undefined) return { ok: false, error: '未知画布：' + id }
        const artifacts = readWorkbench(dir).manifest.artifacts
        const laid = autoLayout(found.board, artifacts, options || {})
        const saved = writeBoard(dir, laid.board)
        return { ok: true, board: saved.board, missing: laid.missing }
      },
      connect(id, from, to, kind, projectPath) {
        const dir = projectDir(projectPath)
        const found = readBoard(dir, id)
        if (found.board === undefined) return { ok: false, error: '未知画布：' + id }
        const connected = connectNodes(found.board, from, to, kind)
        if (connected.ok !== true) return connected
        const saved = writeBoard(dir, connected.board)
        return { ok: true, board: saved.board, edge: connected.edge }
      },
      removeNode(id, nodeId, projectPath) {
        const dir = projectDir(projectPath)
        const found = readBoard(dir, id)
        if (found.board === undefined) return { ok: false, error: '未知画布：' + id }
        const removed = removeNode(found.board, nodeId)
        const saved = writeBoard(dir, removed.board)
        return { ok: true, board: saved.board, removed: removed.removed }
      },
      removeEdge(id, edgeId, projectPath) {
        const dir = projectDir(projectPath)
        const found = readBoard(dir, id)
        if (found.board === undefined) return { ok: false, error: '未知画布：' + id }
        const removed = removeEdge(found.board, edgeId)
        const saved = writeBoard(dir, removed.board)
        return { ok: true, board: saved.board, removed: removed.ok }
      },
      updateEdge(id, edgeId, patch, projectPath) {
        const dir = projectDir(projectPath)
        const found = readBoard(dir, id)
        if (found.board === undefined) return { ok: false, error: '未知画布：' + id }
        const updated = updateEdge(found.board, edgeId, patch)
        if (updated.ok !== true) return updated
        const saved = writeBoard(dir, updated.board)
        return { ok: true, board: saved.board, edge: updated.edge }
      },
    },
  }
}
