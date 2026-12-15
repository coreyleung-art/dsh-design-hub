#!/usr/bin/env node
/**
 * Design Hub MCP stdio server.
 *
 * Speak newline-delimited JSON-RPC 2.0 on stdin/stdout and bridge every tool
 * call to the running Design Hub Host via its loopback CLI endpoint.
 */
import { runMcpCommand } from '../lib/mcp-server.js'

try {
  await runMcpCommand(process.argv.slice(2), { env: process.env, stdin: process.stdin, stdout: process.stdout, stderr: process.stderr })
} catch (error) {
  process.stderr.write('design-hub-mcp: ' + String(error && error.message ? error.message : error) + '\n')
  process.exitCode = 1
}
