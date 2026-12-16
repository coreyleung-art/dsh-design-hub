/**
 * Route tests for the Design Hub HTTP surface. Uses fake req/res objects so the
 * final handler code (origin/host checks, status codes, JSON shape) is covered
 * without a running server.
 * Run: node tests/routes.mjs
 */
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { __internals } from '../index.js'
import { createArtifact, createRun, readWorkbench, writeWorkbench } from '../lib/workbench.js'

const handler = __internals.createRouteHandler()

function callWith(target, method, url, options = {}) {
  const headers = options.headers ?? {}
  const body = options.body ?? ''
  const req = new EventEmitter()
  req.method = method
  req.url = url
  req.headers = headers
  req.resume = function () {}

  let settle
  const result = new Promise((resolve) => { settle = resolve })
  const res = {
    headersSent: false,
    statusCode: 200,
    responseHeaders: {},
    setHeader(name, value) { this.responseHeaders[name] = value },
    end(text) {
      this.headersSent = true
      settle({ status: this.statusCode, headers: this.responseHeaders, body: String(text ?? '') })
    },
  }

  Promise.resolve(target(req, res)).catch((error) => {
    settle({ status: 500, headers: {}, body: String(error) })
  })

  if (body !== '') req.emit('data', Buffer.from(body))
  req.emit('end')
  return result
}

function call(method, url, options = {}) {
  return callWith(handler, method, url, options)
}

function parse(response) {
  return JSON.parse(response.body)
}

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const catalog = await call('GET', '/design-hub/catalog')
check('catalog 200', catalog.status === 200)
const catalogBody = parse(catalog)
check('catalog ok', catalogBody.ok === true)
check('catalog systems', catalogBody.systems.length === 22)
check('catalog engines', catalogBody.engines.length === 23)
check('catalog slots', catalogBody.slots.length === 12)
check('catalog no-store', catalog.headers['cache-control'] === 'no-store')

const mobileList = await call('GET', '/design-hub/mobile')
check('mobile list 200', mobileList.status === 200 && parse(mobileList).ok === true)
check('mobile list platforms', parse(mobileList).platforms.length === 3)
check('mobile list templates', parse(mobileList).templates.length === 8)
check('mobile list no-store', mobileList.headers['cache-control'] === 'no-store')
const mobileProfile = await call('GET', '/design-hub/mobile?platformId=ios')
check('mobile profile 200', mobileProfile.status === 200 && parse(mobileProfile).profile.id === 'ios')
const mobileTemplate = await call('GET', '/design-hub/mobile?platformId=harmonyos&templateId=checkout')
check('mobile template 200', mobileTemplate.status === 200 && parse(mobileTemplate).platformAdaptation.platformId === 'harmonyos')
const mobileUnknown = await call('GET', '/design-hub/mobile?platformId=windows-phone')
check('mobile unknown platform 404', mobileUnknown.status === 404 && parse(mobileUnknown).ok === false)
const postMobile = await call('POST', '/design-hub/mobile', {
  headers: { host: '127.0.0.1:60459', 'content-type': 'application/json' },
  body: '{}',
})
check('POST mobile 405', postMobile.status === 405)

const bridgeBody = JSON.stringify({ systemId: 'antd', format: 'css', prefix: 'x' })
const sameOrigin = await call('POST', '/design-hub/bridge', {
  headers: { host: '127.0.0.1:60459', origin: 'http://127.0.0.1:60459', 'content-type': 'application/json' },
  body: bridgeBody,
})
check('same-host bridge 200', sameOrigin.status === 200)
const bridge = parse(sameOrigin)
check('bridge ok', bridge.ok === true)
check('bridge file', bridge.files[0].name === 'tokens.css')
check('bridge prefix', bridge.files[0].content.includes('--x-color-bg'))

const crossOrigin = await call('POST', '/design-hub/bridge', {
  headers: { host: '127.0.0.1:60459', origin: 'http://evil.example', 'content-type': 'application/json' },
  body: bridgeBody,
})
check('cross-origin 403', crossOrigin.status === 403)

const crossSite = await call('POST', '/design-hub/bridge', {
  headers: { host: '127.0.0.1:60459', 'sec-fetch-site': 'cross-site', 'content-type': 'application/json' },
  body: bridgeBody,
})
check('cross-site 403', crossSite.status === 403)

const wrongType = await call('POST', '/design-hub/bridge', {
  headers: { host: '127.0.0.1:60459', 'content-type': 'text/plain' },
  body: bridgeBody,
})
check('text/plain 415', wrongType.status === 415)

const badJson = await call('POST', '/design-hub/bridge', {
  headers: { host: '127.0.0.1:60459', 'content-type': 'application/json' },
  body: '{not json',
})
check('bad json 400', badJson.status === 400)

const oversized = await call('POST', '/design-hub/bridge', {
  headers: { host: '127.0.0.1:60459', 'content-type': 'application/json' },
  body: 'x'.repeat(17000),
})
check('oversized body 413', oversized.status === 413)

const noHost = await call('POST', '/design-hub/bridge', {
  headers: { origin: 'http://127.0.0.1:60459', 'content-type': 'application/json' },
  body: bridgeBody,
})
check('origin without host 403', noHost.status === 403)

const getBridge = await call('GET', '/design-hub/bridge')
check('GET bridge 405', getBridge.status === 405)

const postCatalog = await call('POST', '/design-hub/catalog', {
  headers: { host: '127.0.0.1:60459', 'content-type': 'application/json' },
  body: '{}',
})
check('POST catalog 405', postCatalog.status === 405)

const unknown = await call('GET', '/design-hub/unknown')
check('unknown 404', unknown.status === 404)

const unknownSystem = await call('POST', '/design-hub/bridge', {
  headers: { host: '127.0.0.1:60459', 'content-type': 'application/json' },
  body: JSON.stringify({ systemId: 'does-not-exist' }),
})
check('unknown system 400', unknownSystem.status === 400)
check('unknown system ok=false', parse(unknownSystem).ok === false)

const workbenchDir = mkdtempSync(join(tmpdir(), 'design-hub-routes-wb-'))
try {
  writeFileSync(join(workbenchDir, 'shot.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]))
  const wbHandler = __internals.createRouteHandler({ defaultProjectDir: workbenchDir })
  const empty = await callWith(wbHandler, 'GET', '/design-hub/workbench')
  check('workbench 200', empty.status === 200 && parse(empty).ok === true)
  check('workbench project', parse(empty).project === workbenchDir)

  const read = readWorkbench(workbenchDir)
  const run = createRun(read.manifest, { engine: 'comfyui', label: 'route test' })
  const artifact = createArtifact(read.manifest, {
    title: 'Shot',
    paths: ['shot.png'],
    runId: run.run.id,
    status: 'candidate',
  }, workbenchDir)
  writeWorkbench(workbenchDir, read.manifest)
  check('workbench artifacts', artifact.ok === true)

  const listed = await callWith(wbHandler, 'GET', '/design-hub/workbench')
  const body = parse(listed)
  check('workbench lists artifact', body.artifacts.length === 1 && body.artifacts[0].title === 'Shot')
  check('workbench hides path', body.artifacts[0].files[0].relativePath === 'shot.png' && body.artifacts[0].files[0].path === undefined)
  check('workbench preview path', body.artifacts[0].files[0].previewPath === 'shot.png')

  const head = await callWith(wbHandler, 'HEAD', '/design-hub/workbench/file?id=' + artifact.artifact.id + '&index=0')
  check('workbench file 200', head.status === 200)
  check('workbench file type', head.headers['content-type'] === 'image/png')

  const thumb = await callWith(wbHandler, 'HEAD', '/design-hub/workbench/thumb?id=' + artifact.artifact.id + '&index=0')
  check('workbench thumb 200', thumb.status === 200)
  check('workbench thumb type', thumb.headers['content-type'] === 'image/jpeg' || thumb.headers['content-type'] === 'image/png')

  const annotationBody = JSON.stringify({
    id: artifact.artifact.id,
    action: 'add',
    annotation: { x: 0.5, y: 0.4, text: 'Move this' },
  })
  const annotated = await callWith(wbHandler, 'POST', '/design-hub/workbench/annotation', {
    headers: { host: '127.0.0.1:60459', origin: 'http://127.0.0.1:60459', 'content-type': 'application/json' },
    body: annotationBody,
  })
  check('workbench annotation 200', annotated.status === 200 && parse(annotated).artifact.annotations.length === 1)
  const annotationId = parse(annotated).annotation.id

  const removed = await callWith(wbHandler, 'POST', '/design-hub/workbench/annotation', {
    headers: { host: '127.0.0.1:60459', origin: 'http://127.0.0.1:60459', 'content-type': 'application/json' },
    body: JSON.stringify({ id: artifact.artifact.id, action: 'remove', annotationId: annotationId }),
  })
  check('workbench remove annotation', removed.status === 200 && parse(removed).artifact.annotations.length === 0)

  const canvasCreated = await callWith(wbHandler, 'POST', '/design-hub/canvas', {
    headers: { host: '127.0.0.1:60459', origin: 'http://127.0.0.1:60459', 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'create', title: 'Route board', artifactIds: [artifact.artifact.id] }),
  })
  check('canvas create 200', canvasCreated.status === 200 && parse(canvasCreated).board.nodes.length === 1)
  const canvasId = parse(canvasCreated).board.id
  const latestCanvas = await callWith(wbHandler, 'GET', '/design-hub/canvas')
  check('canvas latest', latestCanvas.status === 200 && parse(latestCanvas).board.id === canvasId)
  const laidOutCanvas = await callWith(wbHandler, 'POST', '/design-hub/canvas', {
    headers: { host: '127.0.0.1:60459', origin: 'http://127.0.0.1:60459', 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'autoLayout', id: canvasId, groupBy: 'kind' }),
  })
  check('canvas auto layout', laidOutCanvas.status === 200 && parse(laidOutCanvas).board.nodes[0].x > 0)
  check('canvas group frame', parse(laidOutCanvas).board.frames.length === 1)

  const catalogCanvas = await callWith(wbHandler, 'POST', '/design-hub/canvas', {
    headers: { host: '127.0.0.1:60459', origin: 'http://127.0.0.1:60459', 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'buildCatalog' }),
  })
  check('canvas catalog graph', catalogCanvas.status === 200 && parse(catalogCanvas).board.nodes.length >= 32)
  check('canvas catalog edges', parse(catalogCanvas).board.edges.length > 0)

  const statusBody = JSON.stringify({ id: artifact.artifact.id, status: 'approved' })
  const approved = await callWith(wbHandler, 'POST', '/design-hub/workbench/artifact', {
    headers: { host: '127.0.0.1:60459', origin: 'http://127.0.0.1:60459', 'content-type': 'application/json' },
    body: statusBody,
  })
  check('workbench status 200', approved.status === 200 && parse(approved).artifact.status === 'approved')

  const cross = await callWith(wbHandler, 'POST', '/design-hub/workbench/artifact', {
    headers: { host: '127.0.0.1:60459', origin: 'http://evil.example', 'content-type': 'application/json' },
    body: statusBody,
  })
  check('workbench cross-origin 403', cross.status === 403)

  const cliHandler = __internals.createRouteHandler({
    cliTools: new Map([['design_catalog', { execute: async (args) => ({ ok: true, query: args.query || '', total: 1 }) }]]),
  })
  const cliList = await callWith(cliHandler, 'GET', '/design-hub/cli')
  check('cli tools list', cliList.status === 200 && parse(cliList).tools.includes('design_catalog'))
  const cliCall = await callWith(cliHandler, 'POST', '/design-hub/cli', {
    headers: { host: '127.0.0.1:60459', origin: 'http://127.0.0.1:60459', 'content-type': 'application/json' },
    body: JSON.stringify({ tool: 'design_catalog', args: { query: 'dash' } }),
  })
  check('cli call', cliCall.status === 200 && parse(cliCall).result.query === 'dash')
  const cliUnknown = await callWith(cliHandler, 'POST', '/design-hub/cli', {
    headers: { host: '127.0.0.1:60459', origin: 'http://127.0.0.1:60459', 'content-type': 'application/json' },
    body: JSON.stringify({ tool: 'nope', args: {} }),
  })
  check('cli unknown 404', cliUnknown.status === 404)
} finally {
  rmSync(workbenchDir, { recursive: true, force: true })
}

console.log('design-hub routes: ' + String(checks) + ' checks passed')
