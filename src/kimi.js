import './kimi.css'
import { icon } from './icons.js'

const stats = [
  ['系统提示词', '~4.7k', '0.5%', '#979797', 1.5],
  ['工具定义', '~27.3k', '2.7%', '#bc9ec9', 2.7],
  ['用户消息', '~1.5k', '0.1%', '#42a5fa', 1.5],
  ['系统提醒', '~10.8k', '1.1%', '#d7b540', 1.5],
  ['模型回复', '~139k', '13.5%', '#52bbc3', 13.5],
  ['工具结果', '~500k', '48.8%', '#f38d3f', 48.8]
]
const logo = `<svg class="k-logo" viewBox="0 0 24 24" aria-hidden="true">
  <rect x=".5" y=".5" width="23" height="23" rx="5" fill="#010101" stroke="#393939"/>
  <path fill="#1665c1" d="M4 12h14v7H4z"/><path fill="#4399fa" d="M4 13a7.2 7.2 0 0 1 14.4 0z"/>
  <path d="m5.5 15 1.5 1-1.5 1m2.5 0h2" fill="none" stroke="white" stroke-width=".8"/>
  <circle cx="18.6" cy="6.4" r="1.1" fill="#68adff"/>
  <path d="M11 9v1m3.5-1v1" stroke="white" stroke-width="1.5" stroke-linecap="round"/></svg>`

function sidebarStats() {
  return `<section id="kimiStats" aria-label="上下文详情">
    <details open><summary><span data-project="0">sample-dashboard</span> ${icon('down')}</summary>
      <div class="k-change">${icon('branch')} main <span>↑2</span><b>↓1</b></div>
      <div class="k-change">${icon('files')} 改动 <span>+36</span><b>−8</b></div>
    </details>
    <details open><summary>上下文 ${icon('down')}</summary>
      <div class="k-used">67% 已用 <span>683k / 1M</span></div>
      <div class="k-meter">${stats.map(([, , , color, width]) => `<i style="background:${color};width:${width}%"></i>`).join('')}</div>
      <div class="k-metrics">${stats.map(([name, tokens, percent, color]) =>
        `<div><i style="background:${color}"></i>${name}<span>${tokens}</span><b>${percent}</b></div>`).join('')}</div>
      <div class="k-buttons"><button class="k-compress">压缩上下文</button><button data-action="panel">查看详情</button></div>
    </details>
    <div class="k-open">可打开
      <button data-action="online">${icon('globe')}浏览器</button>
      <button data-action="work">${icon('terminal')}终端</button>
      <button data-action="library">${icon('folder')}文件</button>
      <button data-action="panel">${icon('chat')}侧边聊天</button>
    </div>
  </section>`
}

export function mountKimi() {
  const $ = q => document.querySelector(q)
  const cleanup = []
  function inject(selector, markup, first = false) {
    const parent = $(selector)
    const template = document.createElement('template')
    template.innerHTML = markup
    const nodes = [...template.content.children]
    parent.insertBefore(template.content, first ? parent.firstChild : null)
    cleanup.push(() => nodes.forEach(node => node.remove()))
    return nodes[0]
  }
  function set(target, key, value) {
    const previous = target[key]
    target[key] = value
    cleanup.push(() => { target[key] = previous })
  }
  inject('#switchStyle', logo, true)
  set($('#switchStyle span'), 'textContent', 'Kimi Code')
  inject('#scrollSide nav', `
    <button data-action="new" class="k-nav">${icon('chat')}新建会话</button>
    <button data-action="search" class="k-nav">${icon('search')}搜索</button>
    <div class="k-tabs">
      <button title="全部会话">进行中</button><button data-action="shelf">已完成</button><button data-action="toc">项目</button>
    </div>`)
  $('.k-tabs button').onclick = () => {
    const mode = $('#shelf').dataset.mode
    if (mode === 'shelf' || mode === 'toc') $('#switchShelf [data-action=' + mode + ']').click()
    $('#pins').hidden = false
  }
  inject('#account [data-action=account]', '<span class="k-plan">Pro</span>')
  inject('#thread [data-action=title]', '<span class="k-path"><span data-project="0">sample-dashboard</span> <b>/</b></span>', true)
  inject('#thread [data-action=title]', icon('more'))
  inject('#thread', `<button class="k-editor" data-action="library" title="资料空间">
    <svg width="14" height="14" viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="#fff"/>
    <path d="m2 5 2-1 8 7V5l-8 7-2-1 10-9 2 1v10l-2 1z" fill="#007acc"/></svg>${icon('down')}</button>`)
  inject('#thread', `<button class="k-terminal" data-action="work" title="终端">${icon('terminal')}</button>`)
  const toggle = inject('#thread', `<button class="k-toggle" title="显示或隐藏上下文" aria-label="显示或隐藏上下文">${icon('rightbar')}</button>`)
  const rail = inject('#workspace', sidebarStats())
  const compact = matchMedia('(max-width: 1060px)')
  function responsive() {
    rail.hidden = compact.matches
    toggle.setAttribute('aria-expanded', String(!rail.hidden))
  }
  responsive()
  compact.addEventListener('change', responsive)
  cleanup.push(() => compact.removeEventListener('change', responsive))
  toggle.onclick = () => {
    if (!$('#panel').hidden) {
      $('#panel').hidden = true
      rail.hidden = false
    } else rail.hidden = !rail.hidden
    toggle.setAttribute('aria-expanded', String(!rail.hidden))
  }
  $('.k-compress').onclick = event => {
    $('.k-metrics').hidden = !$('.k-metrics').hidden
    event.currentTarget.textContent = $('.k-metrics').hidden ? '展开上下文' : '压缩上下文'
  }
  set($('#input'), 'placeholder', '输入 @ 引用文件，以 / 开头使用命令或技能')
  inject('#composer', `<button class="k-progress" data-action="progress">${icon('list')}当前进度 <span>4/4</span></button>`, true)
  return () => {
    for (const fn of cleanup.reverse()) fn()
  }
}
