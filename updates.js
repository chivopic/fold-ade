// Send only invalidations. Reconnecting tabs fetch the latest state instead of replaying history.
export function updates() {
  const clients = new Set()
  let pending
  function subscribe(res) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'X-Accel-Buffering': 'no' })
    res.write('data: sync\n\n')
    clients.add(res)
    res.on('close', () => clients.delete(res))
  }
  function invalidate() {
    pending ??= setTimeout(() => {
      pending = null
      for (const res of clients) res.write('data: sync\n\n')
    }, 80)
  }
  function close() {
    clearTimeout(pending)
    for (const res of clients) res.end()
  }
  return { subscribe, invalidate, close }
}
