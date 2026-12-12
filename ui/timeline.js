// A session can reuse item IDs on a later turn. Only match commands inside one turn.
export function timeline(task) {
  const rows = []
  const pending = new Map()
  const paths = new Set()
  let commands = 0,
    plan
  const live = ['running', 'stopping'].includes(task.state)
  for (const event of task.events) {
    const { type, body, itemId } = event
    if (type === 'prompt') {
      pending.clear()
      plan = null
      paths.clear()
      commands = 0
    }
    if (type === 'command') {
      const row = { ...event, active: true }
      pending.set(itemId, row)
      rows.push(row)
      commands++
    } else if (type === 'result') {
      let row = pending.get(itemId)
      if (!row) {
        row = { type: 'command', body: event.command, seq: event.seq }
        rows.push(row)
        commands++
      }
      row.output = body
      row.active = false
      row.exit = event.exit
      row.bad = event.status === 'failed' || (event.exit != null && event.exit !== 0)
      if (row.at != null) row.duration = Math.max(0, event.at - row.at)
      pending.delete(itemId)
    } else if (type === 'plan') {
      if (!plan) {
        plan = { ...event }
        rows.push(plan)
      } else plan.body = body
    } else {
      if (type === 'file_change')
        for (const line of body.split('\n')) paths.add(line.replace(/^\S+ /, ''))
      rows.push(event)
    }
  }
  const active = live ? [...pending.values()].at(-1) : null
  return { rows, commands, paths: [...paths], active, live }
}

export function clock(ms) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return [Math.floor(s / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':')
}

export function demoTask(start, now) {
  const elapsed = now - start
  const events = [
    [0, 'agent_message', '我会先检查计时器如何暂停和恢复，再加上重置按钮。'],
    [400, 'command', 'cat timer.js', { itemId: 1 }],
    [
      2300,
      'result',
      'let remaining = 1500\nlet timer\nbutton.onclick = () => { … }',
      { itemId: 1, exit: 0 },
    ],
    [2800, 'plan', '✓ 检查计时状态\n○ 添加重置按钮\n○ 验证暂停后重置'],
    [4700, 'file_change', 'update index.html\nupdate timer.js'],
    [5100, 'plan', '✓ 检查计时状态\n✓ 添加重置按钮\n○ 验证暂停后重置'],
    [5700, 'command', 'node --check timer.js', { itemId: 2 }],
    [8100, 'result', '', { itemId: 2, exit: 0 }],
    [8600, 'command', 'node --test timer.test.js', { itemId: 3 }],
    [11800, 'result', '✔ 暂停后重置\n✔ 运行中重置\n✔ 重复点击重置', { itemId: 3, exit: 0 }],
    [12000, 'plan', '✓ 检查计时状态\n✓ 添加重置按钮\n✓ 验证暂停后重置'],
    [
      12500,
      'agent_message',
      '**重置按钮已就绪。** 点击后会停止计时并恢复到 `25:00`。三项测试均通过。',
    ],
  ]
  return {
    id: 'demo',
    demo: true,
    prompt: '给专注计时器加一个重置按钮，并验证暂停后重置的行为。',
    files: [],
    write: true,
    time: start,
    state: elapsed >= 12500 ? 'done' : 'running',
    elapsed: 12500,
    events: events
      .filter(([at]) => at <= elapsed)
      .map(([at, type, body, meta], seq) => ({ seq, type, body, at: start + at, ...meta })),
  }
}
