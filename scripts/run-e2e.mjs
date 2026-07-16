import { spawn } from 'node:child_process'
import { once } from 'node:events'
import path from 'node:path'

const root = process.cwd()
const url = 'http://127.0.0.1:5173'
const vite = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')
const playwright = path.join(root, 'node_modules', '@playwright', 'test', 'cli.js')

async function isReachable() {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1_000) })
    return response.ok
  } catch {
    return false
  }
}

async function waitForPreview(server) {
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`Vite preview exited early with code ${server.exitCode}.`)
    }
    if (await isReachable()) return
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  throw new Error('Vite preview did not become ready within 30 seconds.')
}

async function stopProcess(child) {
  if (child.exitCode !== null) return
  child.kill('SIGTERM')
  await Promise.race([
    once(child, 'exit'),
    new Promise((resolve) => setTimeout(resolve, 5_000)),
  ])
  if (child.exitCode === null) child.kill('SIGKILL')
}

if (await isReachable()) {
  throw new Error(`${url} is already in use. Stop the existing server and retry.`)
}

const server = spawn(
  process.execPath,
  [vite, 'preview', '--host', '127.0.0.1', '--port', '5173'],
  { cwd: root, stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true },
)

let exitCode = 1
try {
  await waitForPreview(server)
  const runner = spawn(
    process.execPath,
    [playwright, 'test', ...process.argv.slice(2)],
    { cwd: root, stdio: 'inherit', windowsHide: true },
  )
  const [code] = await once(runner, 'exit')
  exitCode = typeof code === 'number' ? code : 1
} finally {
  await stopProcess(server)
}

process.exitCode = exitCode
