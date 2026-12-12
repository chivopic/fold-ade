import { updates } from './updates.js'
import { command, record } from './codex.js'
import http from 'node:http'
import { mkdir, copyFile, readFile, readdir, realpath, stat } from 'node:fs/promises'
import { resolve, relative, basename, sep } from 'node:path'
import { spawn, execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

const home = fileURLToPath(new URL('.', import.meta.url))
const run = promisify(execFile)
if (!process.argv[2] && (await mkdir(home + 'playground', { recursive: true }))) {
  const cwd = home + 'playground'
  const files = ['README.md', 'index.html', 'timer.js']
  for (const file of files) await copyFile(home + 'examples/timer/' + file, cwd + '/' + file)
  try {
    const setup = (...args) => run('git', args, { cwd })
    await setup('init', '-q', '-b', 'main')
    await setup('add', '--', ...files)
    await setup(
      '-c',
      'user.name=Fold',
      '-c',
      'user.email=demo@localhost',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-qm',
      'Initial timer example',
    )
  } catch {
    console.warn('示例 Git 初始化失败，可继续浏览文件')
  }
}
const root = await realpath(resolve(process.argv[2] || home + 'playground'))
if (!(await stat(root)).isDirectory()) throw Error('需要项目目录')
const host = '127.0.0.1:' + Number(process.env.PORT || 4387)
const git = async (...args) => (await run('git', args, { cwd: root, timeout: 5000 })).stdout
const ignored = new Set([
  'node_modules',
  '.git',
  '.venv',
  '.next',
  'dist',
  'build',
  '__pycache__',
  '.DS_Store',
])
function check(ok, msg = '无效请求') {
  if (!ok) throw Error(msg)
}
async function local(path) {
  check(
    typeof path === 'string' &&
      !path.split('/').some((x) => ignored.has(x) || x.startsWith('.env')),
  )
  const file = resolve(root, path)
  check(
    !relative(root, file).split(sep).includes('..') && (await realpath(file)) === file,
    '路径不在项目内或为符号链接',
  )
  return file
}
let version
async function workspace() {
  const info = { name: basename(root), root, branch: null, changes: [], codex: null }
  try {
    version ??= (await run('codex', ['--version'], { timeout: 4000 })).stdout.trim()
    info.codex = version
  } catch {}
  try {
    if ((await git('rev-parse', '--show-toplevel')).trim() !== root) return info
    info.branch = (
      await git('rev-parse', '--abbrev-ref', 'HEAD').catch(() => {
        info.unborn = true
        return git('symbolic-ref', '--short', 'HEAD')
      })
    ).trim()
    info.changes = (await git('status', '--porcelain=v1', '-z', '--no-renames', '-uall'))
      .split('\0')
      .filter(Boolean)
      .filter(
        (x) =>
          !x
            .slice(3)
            .split('/')
            .some((s) => s.startsWith('.env')),
      )
      .map((x) => ({ status: x.slice(0, 2).trim(), path: x.slice(3) }))
  } catch {
    info.branch = null
  }
  return info
}
const stream = updates()
let active = null,
  serial = 0
const tasks = []
function start({ prompt, write, files, keep = false, effort = '', resume = null }) {
  check(!active, '已有任务运行中')
  check(typeof prompt === 'string' && prompt.trim() && typeof write === 'boolean')
  check(Array.isArray(files) && files.length <= 10 && files.every((x) => typeof x === 'string'))
  check(typeof keep === 'boolean' && ['', 'low', 'medium', 'high'].includes(effort))
  let task
  if (resume !== null) {
    task = tasks.find((t) => t.id === resume)
    check(task?.keep && task.thread, '该任务不能续聊，请新建任务')
    check(task.write === write, '续聊不能切换权限，请新建任务')
    tasks.splice(tasks.indexOf(task), 1)
  } else {
    task = { id: ++serial, prompt, write, files, keep, events: [] }
  }
  Object.assign(task, { time: Date.now(), state: 'running', failed: false, effort })
  tasks.unshift(task)
  tasks.splice(40)
  if (resume !== null) log('prompt', [prompt, ...files].join('\n'))
  const child = spawn('codex', command(task, resume !== null), { cwd: root, detached: true })
  active = { child, task }
  stream.invalidate()
  let stderr = ''
  child.stderr.on('data', (s) => (stderr = (stderr + s).slice(-3000)))
  child.stdin.on('error', () => {})
  child.stdin.end(
    (files.length ? '请先查阅这些项目文件 ' + JSON.stringify(files) + '\n' : '') + prompt,
  )
  function log(type, body, meta = {}) {
    if (!body && type !== 'result') return
    task.events.push({
      ...meta,
      seq: (task.seq = (task.seq || 0) + 1),
      type,
      body: String(body).slice(0, 24000),
    })
    task.bytes = (task.bytes || 0) + (task.events.at(-1)?.body.length || 0)
    while (task.events.length > 200 || task.bytes > 300000) {
      task.bytes -= task.events.shift().body.length
      task.truncated = true
    }
    stream.invalidate()
  }
  createInterface({ input: child.stdout }).on('line', (line) => record(task, line, log))
  child.on('error', (e) => log('error', e.message))
  child.on('close', (code) => {
    task.state =
      task.state === 'stopping' ? 'stopped' : code === 0 && !task.failed ? 'done' : 'failed'
    if (task.state === 'failed') log('error', stderr)
    task.elapsed = Date.now() - task.time
    active = null
    stream.invalidate()
  })
  return task
}
function stop() {
  if (!active || active.task.state === 'stopping') return
  const job = active
  job.task.state = 'stopping'
  stream.invalidate()
  function signal(sig) {
    try {
      process.kill(-job.child.pid, sig)
    } catch {}
  }
  if (job.child.pid) {
    signal('SIGTERM')
    setTimeout(() => {
      if (active === job) signal('SIGKILL')
    }, 3000).unref()
  }
}
async function api(action, data) {
  switch (action) {
    case 'workspace':
      return workspace()
    case 'list':
      return (await readdir(await local(data.path), { withFileTypes: true }))
        .filter(
          (f) =>
            (f.isDirectory() || f.isFile()) && !ignored.has(f.name) && !f.name.startsWith('.env'),
        )
        .map((f) => ({ name: f.name, dir: f.isDirectory() }))
        .sort((a, b) => b.dir - a.dir || a.name.localeCompare(b.name))
    case 'read': {
      const file = await local(data.path),
        meta = await stat(file)
      check(meta.isFile() && meta.size <= 512000, '仅支持预览 500 KB 以内的文件')
      const content = await readFile(file, 'utf8')
      check(!content.includes('\0'), '暂不支持二进制文件')
      return content
    }
    case 'diff':
      check((await workspace()).changes.some((c) => c.path === data.path))
      return git(
        '--literal-pathspecs',
        'diff',
        '--no-ext-diff',
        '--no-textconv',
        'HEAD',
        '--',
        data.path,
      )
    case 'tasks':
      return tasks.map(({ id, prompt, state, time }) => ({
        id,
        prompt: prompt.slice(0, 120),
        state,
        time,
      }))
    case 'task':
      return tasks.find((t) => t.id === data.id) || null
    case 'start':
      return start(data)
    case 'stop':
      if (active?.task.id === data.id) stop()
      return true
    default:
      throw Error('未知操作')
  }
}
const assets = {
  '/': 'index.html',
  '/style.css': 'style.css',
  '/app.js': 'app.js',
  '/timeline.js': 'timeline.js',
}
const server = http.createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
  )
  try {
    check(req.headers.host === host)
    if (req.method === 'GET' && req.url === '/updates') {
      check(
        req.headers['sec-fetch-site'] === 'same-origin' || req.headers.origin === 'http://' + host,
      )
      return stream.subscribe(res)
    }
    if (req.method === 'GET' && Object.hasOwn(assets, req.url)) {
      res.setHeader(
        'Content-Type',
        {
          '/': 'text/html',
          '/timeline.js': 'text/javascript',
          '/app.js': 'text/javascript',
          '/style.css': 'text/css',
        }[req.url] + '; charset=utf-8',
      )
      return res.end(await readFile(home + 'ui/' + assets[req.url]))
    }
    check(
      req.method === 'POST' &&
        req.headers.origin === 'http://' + host &&
        req.headers['x-fold'] === '1',
    )
    let body = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      body += chunk
      check(body.length <= 64000, '输入过长')
    }
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(await api(req.url.slice(1), JSON.parse(body))))
  } catch (e) {
    res.writeHead(400)
    res.end(e.message)
  }
})
server.listen(Number(host.split(':')[1]), '127.0.0.1', () =>
  console.log('Fold → http://' + host + '  ' + root),
)
for (const sig of ['SIGINT', 'SIGTERM'])
  process.once(sig, () => {
    stop()
    stream.close()
    server.close()
  })
