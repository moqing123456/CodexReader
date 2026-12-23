import './zcode.css'
import { icon } from './icons.js'

const paths = {
  back: 'M20 12H4m7-7-7 7 7 7',
  forward: 'M4 12h16m-7-7 7 7-7 7',
  folder: 'M2 6q0-3 3-3h4l3 3h7q3 0 3 3v9q0 2-3 2H5q-3 0-3-2Z',
  addons: 'M3 6h8v7H3z M15 2h7v7h-7z M3 13h8v8H3z M11 13h8v8h-8z',
  phone: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2Zm4.5 16h1',
  shield: 'M3 5q6 0 9-4 3 4 9 4v7q0 7-9 11-9-4-9-11Zm9 2v6m0 3v.3',
  change: 'M3 5q0-3 3-3h9l5 5v12q0 3-3 3H6q-3 0-3-3ZM14 2v6h6m-8 2v6m-3-3h6m-6 6h6',
  gear: 'M10 2h4l1 3 2 1 3-.5 2 3.5-2 2v2l2 2-2 3.5-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5L2 15l2-2v-2L2 9l2-3.5 3 .5 2-1ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
}
const glyph = name => paths[name]
  ? `<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
  : icon(name)

export function mountZcode() {
  const $ = selector => document.querySelector(selector)
  const undo = []
  function inject(parent, html, before = null) {
    const template = document.createElement('template')
    template.innerHTML = html
    const nodes = [...template.content.children]
    parent.insertBefore(template.content, before)
    undo.push(() => nodes.forEach(node => node.remove()))
  }
  function replace(selector, html) {
    const target = $(selector)
    if (!target) return
    const old = [...target.childNodes]
    target.innerHTML = html
    undo.push(() => target.replaceChildren(...old))
  }
  function label(selector, value) {
    const text = [...$(selector).childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.data.trim())
    if (!text) return
    const original = text.data
    text.data = value
    undo.push(() => { text.data = original })
  }

  inject($('#switchStyle'), '<svg class="z-logo" viewBox="0 0 20 20" aria-hidden="true"><path fill="#fff" d="M4 4h6L8.7 6H3zm7 0h6L9 16H3zm.5 10H17v2h-7z"/></svg>')
  replace('#bar [data-action="prev"]', glyph('back'))
  replace('#bar [data-action="next"]', glyph('forward'))
  const nav = '#scrollSide nav '
  replace(nav + '[data-action="new"]', glyph('chat') + '新建任务<small>Ctrl+N</small>')
  label(nav + '[data-action="auto"]', '自动化')
  replace(nav + '[data-action="auto"] i:first-child', glyph('calendar'))
  replace(nav + '[data-action="plugins"]', glyph('addons') + '插件市场')
  label('#shelf .label', '任务列表')
  inject($('.shelf-head'), `<button class="z-filter" data-action="search" title="搜索">${icon('search')}</button>
    <button class="z-filter" data-action="sort" title="排序">${icon('filter')}</button>`)
  replace('#account [data-action="progress"]', glyph('phone'))
  replace('#account [data-action="settings"]', glyph('gear'))

  const title = $('#thread [data-action="title"]')
  inject(title, glyph('folder'), title.firstChild)
  inject(title, icon('more'))
  inject($('#thread'), `<button data-action="library" class="z-folder" title="资料空间">
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="#ffb200" d="M0 3q0-2 2-2h4l2 2h8v11H0Z"/><path fill="#ffe181" d="M0 4h16v10H0Z"/><path fill="#ffcf45" d="M0 6h16v8H0Z"/><rect x="3" y="10" width="10" height="5" rx="1" fill="#0787d6"/><path fill="#114e92" d="M4 13h8v2H4z"/></svg>${icon('down')}</button>`, $('#thread [data-action="share"]'))
  if (!$('#thread [data-action="settings"]')) {
    inject($('#thread'), `<button data-action="settings" title="设置">${icon('question')}</button>`, $('#thread [data-action="chapters"]'))
  }
  replace('#thread [data-action="chapters"]', icon('terminal'))
  if (!$('#thread [data-action="sidebar"]')) {
    inject($('#thread'), `<button data-action="sidebar" title="切换侧边栏 (Ctrl+B)">${icon('rightbar')}</button>`)
  }

  const input = $('#input')
  const original = input.placeholder
  input.placeholder = '提出后续修改要求'
  undo.push(() => { input.placeholder = original })
  replace('#tools .access', glyph('shield') + '完全访问' + icon('down'))
  inject($('#composer'), `<button class="z-changes" data-action="progress">${glyph('change')} 1 个文件变更 <span>+2</span><span>−0</span></button>`)

  // These rows participate in the same layout as the page while the reader measures it.
  const reader = $('#reader')
  function addSteps() {
    const page = reader.querySelector('.cr-page')
    if (!page || page.querySelector('.z-steps')) return
    inject(page, `<div class="z-steps">
      <div>${icon('brain')}思考</div>
      <div>${icon('magic')}代码检查 <code>ThemePanel</code> 检查切换主题后面板的显示状态</div>
      <div>${icon('search')}已查阅 1 项</div>
      <div>${icon('plug')}组件索引　查询关联样式</div>
      <div>${icon('brain')}思考</div>
    </div>`, page.firstChild)
  }
  addSteps()
  const observer = new MutationObserver(addSteps)
  observer.observe(reader, { childList: true })
  return () => {
    observer.disconnect()
    for (const reset of undo.reverse()) reset()
  }
}
