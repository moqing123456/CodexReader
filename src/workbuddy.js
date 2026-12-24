import './workbuddy.css'
import { icon } from './icons.js'

const glyphs = {
  agent: 'M12 5V2m-2 0h4M8 6 5 3v6m11-3 3-3v6M4 13a8 8 0 1 1 16 0v2a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6ZM9 13v2m6-2v2',
  expert: 'M5 8H3q-2-5 3-5h10q6 0 6 7v3a8 8 0 1 1-8-8M3 12h10m3 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  clock: 'M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0ZM3 6l4-4m10 0 4 4M6 18l-2 3m14-3 2 3M8 12l3 3 5-6',
  book: 'M12 6c-3-3-7-3-10-2v14q5-2 10 2 5-4 10-2V4c-3-1-7-1-10 2Zm0 0v14',
  extra: 'M4 3h5v6H3V4Zm-1 13q3-5 6 0v5H3Zm12-9h6m-3-3v6m-1 4 4 4-4 4-4-4Z',
  bell: 'M4 17h16l-2-4V9A6 6 0 0 0 6 9v4Zm5 3q3 4 6 0M12 3V1',
  devices: 'M10 17H4q-2 0-2-2V6q0-2 2-2h13q2 0 2 2v1M7 20h4m-2-3v3m6-10h7v11h-7Z',
  lock: 'M12 2q5 3 9 3v7q0 6-9 10-9-4-9-10V5q4 0 9-3ZM8 12l3 3 5-6',
}
function glyph(name) {
  return `<svg class="ic" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[name]}"/></svg>`
}

const mark = `<svg class="wb-mark" aria-hidden="true" viewBox="0 0 24 24">
  <circle cx="12" cy="12" r="11" fill="currentColor"/>
  <g transform="rotate(-24 12 12)"><path fill="#f6fbff" d="M3 18 5 6l4 3h6l4-3 2 12-3 3H6Z"/>
    <rect x="5" y="12" width="14" height="8" rx="4" fill="currentColor"/>
    <path stroke="#fff" stroke-linecap="round" stroke-width="1.7" d="M9 15v2m6-2v2"/>
  </g></svg>`

// A small headset companion peeking over the input, drawn entirely in SVG.
const companion = `<svg class="wb-buddy" viewBox="0 0 72 51" aria-hidden="true">
  <defs>
    <linearGradient id="wb-armor" x2=".18" y2="1"><stop stop-color="#fafcff"/><stop offset=".46" stop-color="#bbc2c7"/><stop offset="1" stop-color="#535d65"/></linearGradient>
    <linearGradient id="wb-glass" x2=".1" y2="1"><stop stop-color="#53595e"/><stop offset=".6" stop-color="#14181c"/><stop offset="1" stop-color="#0b0d0f"/></linearGradient>
    <radialGradient id="wb-led"><stop stop-color="#1fe8c7" stop-opacity=".36"/><stop offset="1" stop-color="#0ae5c4" stop-opacity="0"/></radialGradient>
  </defs>
  <path d="M11 28Q8 10 13 4Q16 2 26 14L47 14Q56 2 60 4Q64 8 61 26Z" fill="url(#wb-armor)"/>
  <path d="M14 22V8l10 9m34 5V8l-10 9" fill="#353a42"/>
  <path d="M9 34Q9 12 36 12T63 34v10H9Z" fill="#222a2f" stroke="url(#wb-armor)" stroke-width="2.5"/>
  <rect x="11" y="15" width="50" height="37" rx="18" fill="url(#wb-armor)"/>
  <rect x="15" y="20" width="42" height="28" rx="14" fill="url(#wb-glass)" stroke="#3c464e" stroke-width="1.5"/>
  <path d="M21 27Q26 22 37 23" fill="none" stroke="#8c959a" stroke-linecap="round" stroke-width="1.5"/>
  <g fill="url(#wb-glass)" stroke="url(#wb-armor)" stroke-width="1.8">
    <rect x="5" y="26" width="9" height="19" rx="5"/><rect x="58" y="26" width="9" height="19" rx="5"/>
  </g>
  <circle cx="28" cy="34" r="8" fill="url(#wb-led)"/><circle cx="44" cy="34" r="8" fill="url(#wb-led)"/>
  <g fill="#39f3d6"><rect x="26.5" y="30" width="3" height="8" rx="1.5"/><path d="M44 29q1 4 5 5-4 1-5 5-1-4-5-5 4-1 5-5"/></g>
  <g fill="url(#wb-armor)"><ellipse cx="15" cy="51" rx="8" ry="6"/><ellipse cx="57" cy="51" rx="8" ry="6"/></g>
</svg>`

export function mountWorkBuddy() {
  const $ = selector => document.querySelector(selector)
  const undo = []
  function insert(selector, html, where = 'beforeend') {
    const template = document.createElement('template')
    template.innerHTML = html
    const nodes = [...template.content.children]
    const parent = $(selector)
    if (where === 'afterbegin') parent.prepend(template.content)
    else if (where === 'beforebegin') parent.before(template.content)
    else if (where === 'afterend') parent.after(template.content)
    else parent.append(template.content)
    undo.push(() => nodes.forEach(n => n.remove()))
  }
  function swap(selector, html) {
    const node = $(selector)
    const saved = [...node.childNodes]
    node.innerHTML = html
    undo.push(() => node.replaceChildren(...saved))
  }
  insert('#menubar', `<button class="wb-tool" data-action="search" title="搜索 (Ctrl+K)">${icon('search')}</button>
    <button class="wb-tool" data-action="sort" title="筛选">${icon('filter')}</button>`, 'beforebegin')
  swap('#menubar', '<button data-action="edit">编辑(E)</button><button data-action="view">窗口(W)</button><button data-action="help">帮助(H)</button><button data-action="style">关于(A)</button>')
  insert('#switchStyle', mark, 'afterbegin')
  insert('#brand', `<button class="wb-discover" data-action="plugins">${glyph('expert')}发现应用${icon('down')}</button>`)
  insert('#scrollSide nav', `
    <button class="wb-nav" data-action="new">${icon('chat')}新建任务</button>
    <button class="wb-nav" data-action="library">${glyph('agent')}助理<small>BETA</small></button>
    <button class="wb-nav" data-action="plugins">${glyph('expert')}专家·技能·连接器</button>`, 'afterbegin')
  insert('#scrollSide nav', `<button class="wb-nav" data-action="online">${glyph('book')}资料库</button>
    <button class="wb-nav" data-action="more">${glyph('extra')}更多<em>灵感</em></button>`)
  const timer = $('#autoIcon')
  const auto = timer.parentElement
  const oldChildren = [...auto.childNodes]
  auto.innerHTML = glyph('clock') + '定时任务'
  auto.append(timer)
  undo.push(() => auto.replaceChildren(...oldChildren))
  insert('#thread [data-action=typography]', `<button class="wb-code" data-action="work" title="代码工作区">${mark}</button>
    <button class="wb-search" data-action="search" title="搜索">${icon('search')}</button>`, 'beforebegin')
  swap('#account [data-action=progress]', glyph('bell'))
  swap('#account [data-action=settings]', glyph('devices'))
  insert('.cr-response', `<div class="wb-author">${mark}<strong>WorkBuddy</strong><span>预计消耗 ◇ 0.49 ～ 17.2</span></div>`, 'beforebegin')
  swap('#tools .access', glyph('lock') + '默认权限' + icon('down'))
  insert('#composer', companion)
  insert('#composer', '<div class="wb-footnote">内容由 AI 生成，请核实重要信息</div>', 'afterend')
  const input = $('#input')
  const oldPlaceholder = input.placeholder
  input.placeholder = '今天帮你做些什么？ @ 添加上下文，/ 调用技能与指令'
  undo.push(() => { input.placeholder = oldPlaceholder })
  function cleanup() {
    for (const restore of undo.reverse()) restore()
  }
  cleanup.update = () => {
    $('#shelf .label').dataset.tasks = $('#pins').childElementCount
  }
  undo.push(() => { delete $('#shelf .label').dataset.tasks })
  return cleanup
}
