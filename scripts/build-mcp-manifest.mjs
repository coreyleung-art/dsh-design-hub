#!/usr/bin/env node
/**
 * Regenerate lib/mcp-tool-manifest.json from the real Host tool definitions.
 * The MCP adapter reads this static manifest so `tools/list` works even before
 * the Host HTTP endpoint is reachable (e.g. during client startup probes).
 */
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describeDesignHubTools } from '../index.js'

const tools = describeDesignHubTools()
const manifest = {
  schemaVersion: 1,
  serverName: 'design-hub',
  generatedBy: 'scripts/build-mcp-manifest.mjs',
  toolCount: tools.length,
  tools,
}
const target = new URL('../lib/mcp-tool-manifest.json', import.meta.url)
writeFileSync(target, JSON.stringify(manifest, null, 2) + '\n', 'utf8')
console.log('design-hub MCP manifest: ' + String(tools.length) + ' tools → ' + fileURLToPath(target))
