// Only resume threads observed in this process. Never accept a raw CLI session ID from a client.
export function command(task, resume) {
  const args = ['exec', '--sandbox', task.write ? 'workspace-write' : 'read-only']
  if (task.effort) args.push('-c', 'model_reasoning_effort="' + task.effort + '"')
  if (resume) args.push('resume')
  args.push('--json', '--skip-git-repo-check')
  if (!task.keep) args.push('--ephemeral')
  if (resume) args.push(task.thread)
  args.push('-')
  return args
}

export function record(task, line, log) {
  let event
  try {
    event = JSON.parse(line)
  } catch {
    return log('output', line)
  }
  const { type, item, error, message, usage, thread_id } = event ?? {}
  if (
    type === 'thread.started' &&
    task.keep &&
    /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(thread_id)
  ) {
    task.thread = thread_id
  }
  if (item?.type === 'command_execution' && item.command) {
    const meta = { itemId: item.id, at: Date.now() }
    if (type === 'item.started') return log('command', item.command, meta)
    if (type === 'item.completed')
      return log('result', item.aggregated_output || '', {
        ...meta,
        command: item.command.slice(0, 2000),
        exit: item.exit_code,
        status: item.status,
      })
  }
  if (item?.type === 'todo_list' && Array.isArray(item.items)) {
    return log('plan', item.items.map((row) => (row.completed ? '✓ ' : '○ ') + row.text).join('\n'))
  }
  if (item?.type === 'mcp_tool_call' && type === 'item.started') {
    return log('tool', [item.server, item.tool].filter(Boolean).join(' / '))
  }
  if (item?.type === 'file_change' && item.status === 'failed') {
    return log('error', '文件修改失败 ' + (item.changes || []).map((c) => c.path).join(', '))
  }
  if (type === 'item.completed' && item) {
    const changes = item.changes?.map((c) => c.kind + ' ' + c.path).join('\n')
    const result =
      item.aggregated_output || (item.exit_code != null ? '退出码 ' + item.exit_code : '')
    log(item.type, item.text || changes || result || item.message)
  }
  if (type === 'turn.completed' && usage) {
    log(
      'usage',
      '输入 ' +
        usage.input_tokens +
        ' · 缓存 ' +
        (usage.cached_input_tokens || 0) +
        ' · 输出 ' +
        usage.output_tokens +
        ' tokens',
    )
  }
  if (type === 'turn.failed') task.failed = true
  if (type === 'error' || type === 'turn.failed') log('error', error?.message || message)
}
