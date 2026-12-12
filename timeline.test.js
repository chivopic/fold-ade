import test from 'node:test'
import assert from 'node:assert/strict'
import { timeline, clock, demoTask } from './ui/timeline.js'
import { record } from './codex.js'

test('interleaved command events keep output, exit code and elapsed time together', () => {
  const task = { state: 'running', events: [] }
  function send(type, id, extra = {}) {
    const item = { type: 'command_execution', id, command: 'run ' + id, ...extra }
    record(task, JSON.stringify({ type, item }), (type, body, meta) =>
      task.events.push({ type, body, ...meta }),
    )
  }
  send('item.started', 'a')
  send('item.started', 'b')
  send('item.completed', 'a', { aggregated_output: 'bad', exit_code: 1 })
  const view = timeline(task)
  assert.equal(view.commands, 2)
  assert.equal(view.active.itemId, 'b')
  assert.equal(view.rows[0].output, 'bad')
  assert.equal(view.rows[0].bad, true)
  assert.ok(view.rows[0].duration >= 0)
  send('item.completed', 'b', { exit_code: 0 })
  assert.equal(timeline(task).active, undefined)
})
test('resumed turns reset counters and do not reuse prior pending commands', () => {
  const task = {
    state: 'stopped',
    events: [
      { type: 'command', itemId: 'a', body: 'first' },
      { type: 'file_change', body: 'add a.js' },
      { type: 'prompt', body: 'again' },
      { type: 'result', command: 'second', itemId: 'a', body: 'ok', exit: 0 },
      { type: 'file_change', body: 'update b.js\nupdate b.js' },
    ],
  }
  const view = timeline(task)
  assert.equal(view.rows[0].output, undefined)
  assert.equal(view.commands, 1)
  assert.deepEqual(view.paths, ['b.js'])
  assert.equal(view.active, null)
})
test('preview replays the same timeline without a CLI, with a single updated plan', () => {
  assert.equal(clock(65800), '01:05')
  assert.ok(timeline(demoTask(0, 900)).active)
  const result = timeline(demoTask(0, 13000))
  assert.equal(result.live, false)
  assert.equal(result.commands, 3)
  assert.equal(result.paths.length, 2)
  assert.equal(result.rows.filter((r) => r.type === 'plan').length, 1)
})
