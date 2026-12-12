import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { spawn, execFileSync } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'

test('local workspace and CLI integration', { timeout: 12000 }, async (t) => {
  const dir = await mkdtemp(tmpdir() + '/fold-')
  t.after(() => rm(dir, { recursive: true, force: true }))
  await writeFile(
    dir + '/codex',
    `#!/usr/bin/env node
if(process.argv.includes('--version')){console.log('fake');process.exit()}
let prompt=''
process.stdin.on('data',c=>prompt+=c).on('end',()=>{
  const thread='01234567-1234-1234-1234-123456789abc'
  console.log(JSON.stringify({type:'thread.started',thread_id:thread}))
  if(prompt==='follow' && process.argv.at(-2)!==thread)process.exit(2)
  if(prompt==='fail')console.log(JSON.stringify({type:'turn.failed',error:{message:'test error'}}))
  const mode=process.argv[process.argv.indexOf('--sandbox')+1]
  console.log(JSON.stringify({type:'item.completed',item:{type:'agent_message',text:mode+prompt}}))
  console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:50,output_tokens:10}}))
  if(prompt==='wait')setInterval(()=>{},1000)
})
`,
    { mode: 0o755 },
  )
  const git = (...args) => execFileSync('git', args, { cwd: dir })
  git('init', '-q', '-b', 'main')
  git('add', 'codex')
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@localhost',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-qm',
    'test',
  )
  await writeFile(dir + '/codex', '\n// update', { flag: 'a' })
  await symlink('../', dir + '/outside')
  const port = 20000 + Math.floor(Math.random() * 20000)
  const url = 'http://127.0.0.1:' + port
  const server = spawn(process.execPath, ['server.js', dir], {
    env: { ...process.env, PORT: port, PATH: dir + ':' + process.env.PATH },
  })
  t.after(() => server.kill())
  await once(server.stdout, 'data')
  async function api(name, data = {}, origin = url) {
    const r = await fetch(url + '/' + name, {
      method: 'POST',
      headers: { origin, 'x-fold': '1' },
      body: JSON.stringify(data),
    })
    if (!r.ok) throw Error(await r.text())
    return r.json()
  }
  await t.test('assets, Git changes and diff', async () => {
    for (const path of ['/', '/style.css', '/app.js', '/timeline.js'])
      assert.equal((await fetch(url + path)).status, 200)
    assert.equal((await api('workspace')).codex, 'fake')
    assert.match(await api('diff', { path: 'codex' }), /update/)
    assert.match(await api('read', { path: 'codex' }), /update/)
  })
  await t.test('origin and path boundaries', async () => {
    await assert.rejects(api('workspace', {}, 'https://example.org'))
    for (const path of ['../', '.git', 'outside', '.env'])
      await assert.rejects(api('list', { path }))
  })
  async function until(id, state) {
    for (let i = 0; i < 80; i++) {
      const task = await api('task', { id })
      if (task.state === state) return task
      await delay(40)
    }
    assert.fail(state)
  }
  await t.test('read-only, file references and event parsing', async () => {
    const task = await api('start', { prompt: 'test', files: ['codex'], write: false })
    assert.match((await until(task.id, 'done')).events[0].body, /read-only.*codex/)
  })
  await t.test('only opt-in sessions can resume, with original permissions', async () => {
    const data = { prompt: 'first', files: [], write: false }
    const temp = await api('start', data)
    assert.equal((await until(temp.id, 'done')).thread, undefined)
    await assert.rejects(api('start', { ...data, resume: temp.id }))
    const { id } = await api('start', { ...data, keep: true, effort: 'high' })
    await until(id, 'done')
    await assert.rejects(api('start', { ...data, resume: id, write: true }))
    await assert.rejects(api('start', { ...data, effort: 'bad' }))
    await api('start', { ...data, prompt: 'follow', resume: id })
    const { events } = await until(id, 'done')
    assert.deepEqual(
      events.map((e) => e.type),
      ['agent_message', 'usage', 'prompt', 'agent_message', 'usage'],
    )
  })
  await t.test('turn errors override a successful process exit', async () => {
    const { id } = await api('start', { prompt: 'fail', write: false, files: [] })
    assert.equal((await until(id, 'failed')).events[0].body, 'test error')
  })
  await t.test('event stream syncs on connect and invalidates on task change', async () => {
    const controller = new AbortController()
    try {
      const r = await fetch(url + '/updates', {
        headers: { origin: url },
        signal: controller.signal,
      })
      assert.equal(r.headers.get('content-type'), 'text/event-stream')
      const reader = r.body.getReader()
      assert.match(new TextDecoder().decode((await reader.read()).value), /data: sync/)
      const { id } = await api('start', { prompt: 'events', write: false, files: [] })
      assert.match(new TextDecoder().decode((await reader.read()).value), /data: sync/)
      await until(id, 'done')
    } finally {
      controller.abort()
    }
  })
  await t.test('write mode, concurrency guard and cancellation', async () => {
    const data = { prompt: 'wait', files: [], write: true }
    const { id } = await api('start', data)
    try {
      await assert.rejects(api('start', data))
      for (let i = 0; i < 40 && !(await api('task', { id })).events.length; i++) await delay(50)
      assert.match((await api('task', { id })).events[0].body, /workspace-write/)
    } finally {
      await api('stop', { id })
    }
    await until(id, 'stopped')
  })
})
