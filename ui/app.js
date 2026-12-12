const $ = (s) => document.querySelector(s)
const icons = {
  plus: 'M12 4v16M4 12h16',
  x: 'M5 5l14 14M5 19L19 5',
  panel: 'M3 4h18v16H3zM9 4v16',
  folder: 'M2 5h8l2 3h10v12H2z',
  file: 'M5 2h9l5 5v15H5zM14 2v6h5',
  git: 'M6 4v12m0 0a3 3 0 1 0 .1 0M6 15q12 0 12-7m0 0a3 3 0 1 0-.1 0',
  refresh: 'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
  up: 'M12 20V4M5 11l7-7 7 7',
  stop: 'M6 6h12v12H6z',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3l-1 2m0 3v.1',
  clip: 'M19 12l-8 8a6 6 0 0 1-8-9l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 0 1-3-3l8-8',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  bug: 'M6 12a6 6 0 1 1 12 0v3a6 6 0 0 1-12 0zM8 7L5 3m11 4 3-4M2 10l4 2m12 0 4-2M2 18l4-2m12 0 4 2M12 15v6',
  code: 'M7 6l-6 6 6 6M17 6l6 6-6 6M14 4l-4 16',
}
function icon(name) {
  const i = document.createElement('i')
  i.innerHTML =
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    icons[name] +
    '"/></svg>'
  return i
}
document.querySelectorAll('[data-i]').forEach((i) => i.replaceWith(icon(i.dataset.i)))
function el(parent, tag, text = '', cls = '') {
  const node = document.createElement(tag)
  node.className = cls
  node.textContent = text
  parent.append(node)
  return node
}
function landscape() {
  const ctx = $('canvas').getContext('2d')
  function rect(x, y, w, h, c) {
    ctx.fillStyle = c
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  for (let y = -16; y <= 16; y++) {
    const r = Math.round(Math.sqrt(262 - y * y))
    rect(110 - r, 23 + y, r * 2, 1, y < 4 ? '#ffb674' : '#ff9260')
  }
  for (const [x, y, w] of [
    [72, 18, 16],
    [84, 20, 12],
    [121, 13, 21],
    [134, 11, 6],
    [55, 25, 10],
    [146, 24, 12],
  ])
    rect(x, y, w, 1, '#ffdfb6')
  function ridge(points, color) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [end, z] = points[i]
      for (let j = x; j < end; j++) {
        const top = Math.round(y + ((z - y) * (j - x)) / (end - x) + Math.sin(j * 7) * 0.8)
        rect(j, top, 1, 56 - top, color)
      }
    }
  }
  ridge(
    [
      [20, 55],
      [52, 31],
      [60, 35],
      [79, 22],
      [102, 42],
      [134, 25],
      [156, 44],
      [180, 55],
    ],
    '#dcded1',
  )
  ridge(
    [
      [13, 55],
      [46, 40],
      [54, 43],
      [73, 32],
      [114, 52],
      [146, 36],
      [186, 55],
    ],
    '#a6b9a5',
  )
  ridge(
    [
      [8, 56],
      [50, 47],
      [72, 52],
      [94, 49],
      [116, 53],
      [158, 45],
      [192, 56],
    ],
    '#628675',
  )
  function pine(x, y, h, c) {
    rect(x, y - h, 1, h, c)
    for (let k = 3; k < h - 2; k++) {
      let w = Math.round(k * 0.21 * (k % 6 < 2 ? 0.66 : 1))
      rect(x - w, y - h + k, w * 2 + 1, 1, c)
    }
  }
  for (let x = 23; x < 179; x += 5) pine(x, 55, 9 + Math.round(7 * Math.sin(x * 1.6)), '#628675')
  for (const [x, h] of [
    [20, 13],
    [32, 23],
    [41, 34],
    [52, 27],
    [64, 17],
    [79, 11],
    [128, 15],
    [140, 27],
    [151, 37],
    [162, 23],
    [173, 15],
  ])
    pine(x, 56, h, '#304e47')
  rect(87, 44, 29, 12, '#aa5031')
  rect(106, 33, 3, 9, '#674438')
  for (let i = 0; i < 11; i++) {
    rect(94 - i, 35 + i, 18 + i * 2, 1, '#453f34')
    if (i > 1) rect(94 - i + 2, 35 + i, i * 2 - 3, 1, '#ed8652')
  }
  rect(87, 46, 15, 10, '#ed8652')
  rect(92, 48, 5, 8, '#543f33')
  for (let x of [105, 111]) rect(x, 48, 3, 4, '#ffda8b')
  for (const [x, y, w] of [
    [6, 56, 187],
    [23, 58, 152],
    [45, 60, 53],
    [121, 60, 27],
    [79, 63, 38],
  ])
    rect(x, y, w, 2, '#304e47')
  for (let x of [68, 75, 82, 130]) rect(x, 53, 2, 3, '#fe9957')
}
landscape()
let noticeTimer
function notify(msg) {
  const n = $('#notice')
  n.textContent = msg
  n.hidden = false
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => (n.hidden = true), 3500)
}
window.onunhandledrejection = (e) => notify(e.reason.message)
async function api(name, data = {}) {
  const r = await fetch('/' + name, {
    method: 'POST',
    headers: { 'x-fold': '1' },
    body: JSON.stringify(data),
  })
  if (!r.ok) throw Error(await r.text())
  return r.json()
}
const dialog = $('dialog'),
  input = $('textarea'),
  feed = $('#feed'),
  mode = $('#mode'),
  session = $('#session')
let selected = null,
  info,
  changes = false,
  files = [],
  current = null,
  busy = null,
  historyKey = '',
  lastBody = ''
function toggle(id, limit, open) {
  const narrow = innerWidth <= limit
  const panel = $(id),
    cls = narrow ? 'show' : 'hide'
  panel.classList.remove(narrow ? 'hide' : 'show')
  if (open === undefined) panel.classList.toggle(cls)
  else panel.classList.toggle(cls, open === narrow)
}
$('#toggle').onclick = () => toggle('#left', 720)
$('#tree').onclick = () => toggle('#right', 980)
$('main').addEventListener('click', (e) => {
  if (!e.target.closest('header,#attach'))
    document.querySelectorAll('.show').forEach((a) => a.classList.remove('show'))
})
function tags() {
  $('#tags').replaceChildren()
  files.forEach(
    (path) =>
      (el($('#tags'), 'button', path + ' ×').onclick = (e) => {
        e.preventDefault()
        files = files.filter((f) => f !== path)
        tags()
      }),
  )
}
function preview(title, content, path, diff = false) {
  $('dialog strong').textContent = title
  $('dialog pre').textContent = content || '（空文件）'
  if (diff && content) {
    const pre = $('dialog pre')
    pre.replaceChildren()
    for (const line of content.split('\n')) {
      const cls = line.startsWith('@@')
        ? 'hunk'
        : line.startsWith('+')
          ? 'added'
          : line.startsWith('-')
            ? 'removed'
            : ''
      el(pre, 'span', line + '\n', cls)
    }
  }
  $('#add').hidden = !path
  $('#add').onclick = () => {
    if (files.length >= 10) return notify('最多添加 10 个文件')
    if (!files.includes(path)) files.push(path)
    tags()
    dialog.close()
    $('#right').classList.remove('show')
    input.focus()
  }
  dialog.showModal()
}
$('#close').onclick = () => dialog.close()
$('#help').onclick = () =>
  preview(
    'Fold · 使用说明',
    [
      '项目位置  ' + info.root,
      '连续会话由 Codex 在本机保存，续聊沿用初始权限。临时任务独立运行。点击文件预览并添加路径，Codex 可自行读取项目中的其他文件。提交后可能消耗模型额度。',
      '默认只读分析。允许修改会直接编辑当前工作区，请先保存重要改动。停止任务不会回滚已写入的文件。',
      '⌘ / Ctrl + Enter  运行任务\n⌘ / Ctrl + K  新建任务\nEsc  关闭预览',
      'Fold 任务列表最多保留 40 条，重启后清空。连续会话的记录仍由 Codex 管理。',
    ].join('\n\n'),
  )
async function list(parent, path = '') {
  const rows = await api('list', { path })
  parent.replaceChildren()
  for (const row of rows) {
    const p = path ? path + '/' + row.name : row.name
    const b = el(parent, 'button', '', row.dir ? 'folder' : '')
    b.append(icon(row.dir ? 'folder' : 'file'))
    el(b, 'span', row.name)
    b.title = p
    let child
    b.onclick = async () => {
      if (!row.dir) return preview(p, await api('read', { path: p }), p)
      if (child) {
        child.remove()
        child = null
        return
      }
      child = document.createElement('div')
      b.after(child)
      await list(child, p)
    }
  }
  if (!rows.length) el(parent, 'label', '空目录')
}
async function view(showChanges) {
  changes = showChanges
  $('#changes').classList.toggle('on', changes)
  $('#files').classList.toggle('on', !changes)
  const items = $('#items')
  items.replaceChildren()
  $('#review').hidden = !changes || !info.changes.length
  if (!changes) return list(items)
  if (!info.changes.length)
    el(items, 'label', info.branch ? '工作区干净' : '请从 Git 仓库根目录启动')
  for (const { path, status } of info.changes) {
    const b = el(items, 'button')
    el(b, 'span', path)
    el(b, 'em', status)
    b.title = path
    const diff = status !== '??' && !info.unborn
    b.onclick = async () =>
      preview(
        path,
        await api(diff ? 'diff' : 'read', { path }),
        status.includes('D') ? null : path,
        diff,
      )
  }
}
async function refresh() {
  info = await api('workspace')
  $('#version').textContent = info.codex || '未找到 Codex'
  $('footer b').classList.toggle('offline', !info.codex)
  controls()
  $('#project').textContent = info.name
  $('#project').title = info.root
  $('#branch').textContent = info.branch || '本地目录'
  $('#changes small').textContent = info.changes.length
  await view(changes)
}
$('#review').onclick = () => {
  if (input.value.trim() && !confirm('用审查提示替换未发送的草稿？')) return
  $('#new').click()
  input.value =
    '请只读审查当前 Git 工作区所有未提交的改动，包括暂存、未暂存和新文件。跳过敏感配置。按严重程度列出可复现的问题、文件行号、影响和建议测试。如果没有发现问题，请指出尚未验证的风险。'
  $('#right').classList.remove('show')
  controls()
  input.focus()
}
$('#refresh').onclick = refresh
$('#files').onclick = () => view(false)
$('#changes').onclick = () => view(true)
$('#attach').onclick = () => {
  toggle('#right', 980, true)
  view(false)
  notify('点击文件预览，再添加到任务')
}
const states = {
  running: '执行中…',
  stopping: '停止中…',
  stopped: '已停止',
  done: '已完成',
  failed: '执行失败',
}
function controls() {
  const stop = busy && current === busy
  $('#send').replaceChildren(icon(stop ? 'stop' : 'up'))
  $('#send').title = stop ? '停止任务' : '运行任务'
  $('#send').disabled = stop
    ? false
    : !!busy ||
      !input.value.trim() ||
      !info?.codex ||
      !!(current && !selected) ||
      !!(selected?.keep && !selected.thread)
  $('#agent').textContent = stop ? '执行中' : busy ? '任务运行中' : 'Codex CLI'
  mode.disabled = session.disabled = !!selected?.keep
  if (selected?.keep) {
    mode.value = selected.write ? 'write' : 'read'
    session.value = 'keep'
  }
  input.placeholder = selected?.keep
    ? '继续这段 Codex 会话…'
    : current
      ? '输入独立任务，不继承上文…'
      : '描述任务，或从项目中添加文件作为上下文…'
}
function select(id) {
  selected = null
  session.value = 'temp'
  mode.value = 'read'
  current = id
  lastKey = ''
  lastBody = ''
  historyKey = ''
  feed.replaceChildren()
  $('#welcome').hidden = $('#tips').hidden = !!id
  feed.hidden = !id
  $('#title').textContent = id ? '任务详情' : '新建任务'
  $('#left').classList.remove('show')
  controls()
}
$('#new').onclick = () => {
  input.value = ''
  mode.value = 'read'
  files = []
  tags()
  select(null)
  input.focus()
  poll()
}
function render(t) {
  const body = JSON.stringify(t)
  if (lastBody === body) return
  selected = t
  controls()
  lastBody = body
  const bottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 80
  const opened = [...feed.querySelectorAll('details')].map((d) => d.open)
  let index = 0
  feed.replaceChildren()
  $('#title').textContent = t.prompt
  el(feed, 'article', [t.prompt, ...t.files].join('\n'), 'prompt')
  el(feed, 'small', 'Codex · ' + (t.write ? '允许修改' : '只读分析'))
  if (t.truncated) el(feed, 'label', '较早的输出已省略')
  for (const event of t.events) {
    if (['command', 'command_execution', 'output'].includes(event.type)) {
      const d = el(feed, 'details')
      d.open = opened[index++] || false
      el(d, 'summary', '› ' + event.body.split('\n')[0])
      el(d, 'pre', event.body)
    } else if (event.type === 'agent_message') {
      const answer = el(feed, 'article')
      const blocks = event.body.split(/`{3}/)
      blocks.forEach((block, i) => {
        if (i % 2 === 0) answer.append(document.createTextNode(block))
        else {
          const code = block.replace(/^[\w+-]*\n/, '')
          const wrap = el(answer, 'div', '', 'snippet')
          el(wrap, 'button', '复制代码').onclick = async () => {
            await navigator.clipboard.writeText(code)
            notify('已复制代码')
          }
          el(wrap, 'pre', code)
        }
      })
    } else el(feed, 'article', event.body, event.type)
  }
  el(
    feed,
    'label',
    states[t.state] +
      (t.elapsed != null && !['running', 'stopping'].includes(t.state)
        ? ' · ' + (t.elapsed / 1000).toFixed(1) + ' 秒'
        : ''),
  )
  if (t.keep && t.thread) {
    const copy = el(feed, 'button', '复制终端续聊命令', 'copy')
    copy.onclick = async () => {
      await navigator.clipboard.writeText('codex resume ' + t.thread)
      notify('已复制，请在项目目录下运行')
    }
  }
  if (bottom) feed.scrollTop = feed.scrollHeight
}
let polling = false,
  pending = false
async function poll() {
  if (polling) {
    pending = true
    return
  }
  polling = true
  try {
    const tasks = await api('tasks')
    const prev = busy
    busy = tasks.find((t) => ['running', 'stopping'].includes(t.state))?.id
    if (prev && !busy) refresh()
    const key = JSON.stringify([current, tasks])
    if (key !== historyKey) {
      historyKey = key
      $('#history').replaceChildren()
      if (!tasks.length) el($('#history'), 'p', '还没有任务记录')
      for (const t of tasks) {
        const b = el($('#history'), 'button', '', current === t.id ? 'selected' : '')
        el(b, 'b', '', 'dot ' + t.state)
        el(b, 'span', t.prompt)
        b.title = states[t.state] + ' · ' + new Date(t.time).toLocaleString()
        b.onclick = () => {
          select(t.id)
          poll()
        }
      }
    }
    controls()
    if (current && (key !== lastKey || busy === current || prev === current)) {
      const t = await api('task', { id: current })
      if (t?.id === current) {
        render(t)
        lastKey = key
      } else if (!t) select(null)
    }
    if (!current) lastKey = ''
  } finally {
    polling = false
    if (pending) {
      pending = false
      void poll()
    }
  }
}
let lastKey = ''
input.oninput = controls
document.querySelectorAll('[data-p]').forEach(
  (b) =>
    (b.onclick = () => {
      input.value = b.dataset.p
      controls()
      input.focus()
    }),
)
$('form').onsubmit = async (e) => {
  e.preventDefault()
  if (busy) return current === busy ? await api('stop', { id: busy }) : undefined
  if (!input.value.trim()) return
  $('#send').disabled = true
  try {
    const task = await api('start', {
      prompt: input.value.trim(),
      write: mode.value === 'write',
      files,
      keep: session.value === 'keep',
      effort: $('#effort').value,
      resume: selected?.keep ? current : null,
    })
    busy = task.id
    input.value = ''
    files = []
    mode.value = 'read'
    tags()
    select(task.id)
    render(task)
    await poll()
  } finally {
    controls()
  }
}
document.onkeydown = (e) => {
  if (dialog.open || !(e.metaKey || e.ctrlKey)) return
  if (e.key === 'k') {
    e.preventDefault()
    $('#new').click()
  }
  if (e.key === 'Enter' && !busy) $('#send').click()
}
controls()
await refresh()
const stream = new EventSource('/updates')
stream.onmessage = () => poll()
stream.onerror = () => {
  $('#version').textContent = '连接中断，重试中…'
  $('footer b').classList.add('offline')
  $('#send').disabled = true
}
stream.onopen = () => {
  if ($('footer b').classList.contains('offline')) {
    select(null)
    refresh().then(controls)
  }
}
