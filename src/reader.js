const segments = new Intl.Segmenter('zh-CN', { granularity: 'grapheme' })
const prompts = [
  '继续梳理这段逻辑，保留关键细节。',
  '接着上面的内容，继续往下看。',
  '再检查一下后面的处理流程。',
  '继续，结合上下文分析一下。',
]

// Keep positions in UTF-16 offsets, like String.slice and the chapter index.
function snap(text, offset) {
  const pos = Math.max(0, Math.min(text.length - 1, Math.floor(+offset || 0)))
  if (!pos) return 0
  const base = Math.max(0, pos - 128)
  return base + segments.segment(text.slice(base, pos + 128)).containing(pos - base).index
}

function chapterIndex(chapters, position) {
  let left = 0, right = chapters.length
  while (left < right) {
    const mid = (left + right) >> 1
    if (chapters[mid].offset <= position) left = mid + 1
    else right = mid
  }
  return left - 1
}

function chapterAt(chapters, position) {
  return chapters[chapterIndex(chapters, position)] ?? null
}

const actions = [
  ['GitHub', ['git status --short', 'git log -5 --oneline', 'git diff --stat']],
  ['文件系统', ['rg --files src', 'rg -n "context" src']],
  ['GitHub', ['git branch --show-current', 'git fetch origin', 'git diff origin/main -- src', 'git diff --check']],
  ['终端', ['npm run typecheck', 'npm test', 'npm run build']],
]

function activity(index) {
  const [name, commands] = actions[index % actions.length]
  const details = document.createElement('details')
  details.className = 'cr-commands'
  details.dataset.oc = commands.length + ' 个 ' + ['编辑、执行和Shell','读取和搜索','Shell和执行','执行'][index % actions.length]
  details.style.setProperty('--oc-label',JSON.stringify(details.dataset.oc))
  details.innerHTML = `
    <summary>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
        <circle cx="4.5" cy="4.5" r="2.1"/><circle cx="11.5" cy="4.5" r="2.1"/>
        <circle cx="4.5" cy="11.5" r="2.1"/><circle cx="11.5" cy="11.5" r="2.1"/>
        <path d="m6 10 4-4"/>
      </svg>
      已使用 ${name} 集成，已运行 ${commands.length} 条命令
      <svg width="14" height="14" viewBox="0 0 16 16"
      fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"
      stroke-linejoin="round" aria-hidden="true"><path d="m6 4 4 4-4 4"/></svg></summary>
    <div>${commands.map(line => `<code>${line}</code>`).join('')}</div>`
  return details
}

export function createReader(host, { onProgress, onMenu } = {}) {
  const page = document.createElement('article')
  page.className = 'cr-page'
  page.innerHTML = `
    <div class="cr-question"></div>
    <div class="cr-response"></div>
    <div class="cr-thinking">
      <span>正在思考中</span>
      <button type="button" title="继续" data-action="next" class="cr-continue"><i></i><i></i><i></i></button>
    </div>`
  const question = page.querySelector('.cr-question')
  const response = page.querySelector('.cr-response')
  const rows = []
  host.classList.add('cr-host')
  host.replaceChildren(page)

  let book, start = 0, end = 0
  let width, height, animation, frame
  // Cache both directions so going left after a jump and then right returns
  // to the exact initial character, even when that page started mid-sentence.
  const previous = new Map()
  const next = new Map()

  function draw(from, to) {
    const text = book.text.slice(from, to)
    const seed = Math.floor(from / 137)
    question.textContent = prompts[seed % prompts.length]
    const fragment = document.createDocumentFragment()
    let count = 0, inserted = 0
    function insertActivity() {
      const index = seed % actions.length + inserted++
      rows[index] ??= activity(index)
      fragment.append(rows[index])
    }
    for (const match of text.matchAll(/[^\r\n]+/g)) {
      const line = match[0].trim()
      if (!line) continue
      const chapter = chapterAt(book.chapters || [], from + match.index)
      const heading = chapter?.offset === from + match.index && chapter.title?.trim() === line
      // Give single-paragraph chapters natural pauses without breaking words.
      const parts = line.split(/(?<=[。！？.!?][”」』]?)(?=.{125})/u)
      let part = ''
      for (let i = 0; i < parts.length; i++) {
        part += parts[i]
        if (part.length < 110 && i < parts.length - 1) continue
        if (count === 1 + inserted * 2) insertActivity()
        const item = document.createElement(heading ? 'h3' : 'p')
        item.textContent = part
        fragment.append(item)
        part = ''
        if (!heading) count++
      }
    }
    if (!inserted) insertActivity()
    response.replaceChildren(fragment)
    return page.getBoundingClientRect().height <= height + 0.25
  }

  // Measure the actual layout. Only segment a small window, even on multi-MB
  // books. Reverse fitting allows immediate navigation before a restored page.
  function fit(anchor, reverse) {
    const text = book.text
    // Keep the next heading with its text. On a left turn from a chapter
    // boundary, measure the chapter *before* it rather than the new one.
    const chapters = book.chapters || []
    const index = chapterIndex(chapters, reverse ? anchor - 1 : anchor)
    const first = chapters[index]?.offset ?? 0
    const limit = chapters[index + 1]?.offset ?? text.length
    const remaining = reverse ? anchor - first : limit - anchor
    if (!remaining) return anchor
    let span = Math.min(remaining, 1024)
    const boundary = n => reverse ? anchor - n : anchor + n
    const fits = n => reverse ? draw(boundary(n), anchor) : draw(anchor, boundary(n))
    while (fits(span)) {
      if (span === remaining) return boundary(span)
      span = Math.min(remaining, span * 2)
    }
    const chunk = reverse ? text.slice(anchor - span, anchor) : text.slice(anchor, anchor + span)
    const stops = [0]
    for (const { index } of segments.segment(chunk)) if (index > 0) stops.push(index)
    stops.push(span)
    const distance = i => reverse ? span - stops[stops.length - 1 - i] : stops[i]
    let low = 0, high = stops.length - 1
    while (high - low > 1) {
      const mid = (low + high) >> 1
      if (fits(distance(mid))) low = mid
      else high = mid
    }
    // Prefer a nearby sentence break. Never discard the text after the break.
    let result = boundary(distance(low || Math.min(100, stops.length - 1)))
    for (let i = low; i > 0 && i >= low * 0.87; i--) {
      const pos = boundary(distance(i))
      if (/[。！？!?.”」』\s]/u.test(text[pos - 1]) && fits(distance(i))) {
        result = pos
        break
      }
    }
    const title = chapters[index]?.title
    if (title && result <= first + title.length + 1 && text.startsWith(title + '\n', first)) {
      // At the largest line spacing in a short window, allow scrolling
      // instead of leaving only a title (or a piece of it) on a page.
      if (reverse) return first
      if (anchor === first) {
        const body = first + title.length + 1
        const last = segments.segment(text.slice(body, Math.min(limit, body + 128))).containing(11)
        return last ? body + last.index + last.segment.length : limit
      }
    }
    return result
  }

  function render(backwards = false, direction = 0) {
    if (!book) return
    // A scrollbar appearing when a command expands must not re-page and
    // immediately collapse that command. Observe the outer width instead.
    width = host.offsetWidth
    height = host.clientHeight
    if (!width || !height) {
      // A tab can be hidden and shown in the same frame. Its measured size
      // then stays unchanged from ResizeObserver's point of view.
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (host.clientWidth && host.clientHeight) refresh()
      })
      return
    }
    animation?.cancel()
    for (const row of rows) if (row) row.open = false
    host.classList.add('cr-measuring')
    try {
      if (backwards) start = previous.get(end) ?? fit(end, true)
      else end = next.get(start) ?? fit(start, false)
      draw(start, end)
      previous.set(end, start)
      next.set(start, end)
    } finally {
      host.classList.remove('cr-measuring')
    }
    host.scrollTop = 0
    if (direction && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      animation = page.animate([
        { transform: `translateY(${direction * 14}px)`, opacity: 0.5 },
        { transform: 'translateY(0)', opacity: 1 },
      ], { duration: 155, easing: 'ease-out' })
    }
    onProgress?.({ offset: start, end, total: book.text.length, chapter: chapterAt(book.chapters || [], start) })
  }

  function refresh() {
    previous.clear()
    next.clear()
    render()
  }

  function seek(offset) {
    if (!book) return
    if (offset >= book.text.length - 1) {
      previous.clear()
      next.clear()
      start = 0
      end = book.text.length
      render(true)
      return
    }
    start = end = snap(book.text, offset)
    refresh()
  }

  function turn(delta) {
    if (!book || !delta || !host.clientWidth || !host.clientHeight) return false
    if (delta > 0) {
      if (end >= book.text.length) return false
      start = end
      render(false, 1)
    } else {
      if (!start) return false
      end = start
      render(true, -1)
    }
    return true
  }

  const observer = new ResizeObserver(() => {
    if (width === host.offsetWidth && height === host.clientHeight) return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(refresh)
  })
  observer.observe(host)
  const contextMenu = event => {
    if (!book || !onMenu) return
    event.preventDefault()
    onMenu(event)
  }
  host.addEventListener('contextmenu', contextMenu)
  return {
    open(value, offset = 0) {
      book = value
      seek(offset)
    },
    turn, seek, refresh,
    getOffset: () => start,
    destroy() {
      observer.disconnect()
      cancelAnimationFrame(frame)
      animation?.cancel()
      host.removeEventListener('contextmenu', contextMenu)
      host.classList.remove('cr-host')
      page.remove()
      book = null
    },
  }
}
