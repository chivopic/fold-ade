import test from 'node:test'
import assert from 'node:assert/strict'
import { command, record } from './codex.js'

test('temporary tasks explicitly request read-only and ephemeral execution', () => {
  assert.deepEqual(command({}, false), [
    'exec',
    '--sandbox',
    'read-only',
    '--json',
    '--skip-git-repo-check',
    '--ephemeral',
    '-',
  ])
})
test('resume targets a single thread and passes effort and permission explicitly', () => {
  const args = command({ thread: 'thread-id', keep: true, write: true, effort: 'high' }, true)
  assert.deepEqual(args, [
    'exec',
    '--sandbox',
    'workspace-write',
    '-c',
    'model_reasoning_effort="high"',
    'resume',
    '--json',
    '--skip-git-repo-check',
    'thread-id',
    '-',
  ])
})
test('a malformed session ID cannot be forwarded as a CLI option', () => {
  const task = { keep: true }
  record(task, JSON.stringify({ type: 'thread.started', thread_id: '--last' }), () => {})
  assert.equal(task.thread, undefined)
})
test('file changes and non-JSON diagnostics are readable', () => {
  const output = []
  const log = (...args) => output.push(args)
  record({}, 'diagnostic', log)
  record(
    {},
    JSON.stringify({
      type: 'item.completed',
      item: { type: 'file_change', changes: [{ path: 'timer.js', kind: 'update' }] },
    }),
    log,
  )
  assert.deepEqual(output, [
    ['output', 'diagnostic'],
    ['file_change', 'update timer.js'],
  ])
})
