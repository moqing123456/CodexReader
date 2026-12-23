import './claude.css'
import { icon } from './icons.js'

const sun = `<svg class="cl-sun" viewBox="0 0 24 24" aria-hidden="true">
  ${Array.from({ length: 12 }, (_, i) =>
    `<path fill="currentColor" transform="rotate(${i * 30 + (i % 3) * 2} 12 12)" d="M11 13 10.6 ${i % 2 ? 2 : 1} 13 ${i % 3 ? 1 : 0} 13 13Z"/>`).join('')}
</svg>`

function panes() {
  return `<aside class="cl-panes" aria-label="代码工作区">
    <details open><summary>${icon('branch')} 变更 <span>+14</span><b>−3</b>${icon('down')}</summary>
      <section class="cl-file">
        <div>${icon('down')}src/ui/<strong>List.tsx</strong></div>
        <pre><code> 21   const rows = useRows()
 22   const key = item.id
<del> 23 − return render(item)</del>
<ins> 23 + return render(item, key)</ins>
 24 }</code></pre>
        <div>${icon('right')}src/ui/<strong>List.test.tsx</strong></div>
      </section>
    </details>
    <details open><summary>${icon('terminal')} 终端 ${icon('down')}</summary>
      <pre class="cl-terminal"><i>❯</i> npm run test

<i>✓</i> src/ui/List.test.tsx (8)
<i>✓</i> src/ui/Filters.test.tsx (6)

 Test Files  <i>2 passed</i> (2)
      Tests  <i>14 passed</i> (14)
   Duration  481ms

<i>❯</i> ▏</pre>
    </details>
    <details open><summary>${icon('list')} 任务 <small>2 / 3</small>${icon('down')}</summary>
      <ul><li>检查列表渲染逻辑</li><li>运行组件测试</li><li>整理代码变更</li></ul>
    </details>
  </aside>`
}

export function mountClaude() {
  const $ = selector => document.querySelector(selector)
  const added = []
  function inject(selector, markup, first = false) {
    const parent = $(selector)
    const template = document.createElement('template')
    template.innerHTML = markup
    const nodes = [...template.content.children]
    added.push(...nodes)
    parent.insertBefore(template.content, first ? parent.firstChild : null)
    return nodes[0]
  }
  const caption = $('#switchStyle span')
  const oldCaption = caption.textContent
  caption.textContent = 'Claude'
  inject('#switchStyle', sun, true)
  inject('#side', `<div class="cl-tabs">
    <button data-action="library">${icon('chat')}Chat</button>
    <button data-action="work">${icon('files')}Cowork</button>
    <button data-action="style" class="cl-on">${icon('terminal')}Code</button>
  </div>`, true)
  inject('#scrollSide nav', `<button class="cl-nav" data-action="new">${icon('plus')}新建会话<small>Ctrl N</small></button>
    <button class="cl-nav" data-action="search">${icon('search')}搜索<small>Ctrl K</small></button>
    <button class="cl-nav" data-action="settings">${icon('filter')}自定义</button>`, true)
  inject('#thread [data-action=title]', `<span class="cl-project">${icon('folder')}<span data-project="0"></span> /</span>`, true)
  const toggle = inject('#thread', `<button class="cl-toggle" title="代码工作区" aria-label="代码工作区">${icon('terminal')}</button>`)
  const workspace = inject('#workspace', panes())
  const narrow = matchMedia('(max-width: 1130px)')
  function show(visible) {
    workspace.hidden = !visible
    toggle.setAttribute('aria-expanded', String(visible))
  }
  const responsive = () => show(!narrow.matches)
  responsive()
  narrow.addEventListener('change', responsive)
  toggle.onclick = () => {
    const panel = $('#panel')
    const visible = workspace.hidden || !panel.hidden
    if (!panel.hidden) panel.hidden = true
    show(visible)
  }
  inject('#composer', `<div class="cl-branch">
    <button data-action="library">${icon('folder')}<span data-project="0"></span></button>
    <button class="cl-diff">${icon('branch')}main ← claude/list-keys <span>+14</span><b>−3</b></button>
    <button data-action="work">审查代码</button>
  </div>`, true)
  $('.cl-diff').onclick = toggle.onclick
  const input = $('#input')
  const original = input.placeholder
  input.placeholder = '输入 / 使用命令'
  return () => {
    narrow.removeEventListener('change', responsive)
    added.forEach(node => node.remove())
    caption.textContent = oldCaption
    input.placeholder = original
  }
}
