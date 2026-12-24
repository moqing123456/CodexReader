import './trae.css'
import { icon } from './icons.js'

const mark = `<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" class="tr-mark">
  <rect x="1" y="1" width="22" height="22" rx="4" fill="currentColor"/>
  <path d="M5 7h14v10H5zM7 9v6h10V9Z" fill="#18191b" fill-rule="evenodd"/>
  <path d="M9 11v2m5-2v2" stroke="#18191b" stroke-width="1.7"/></svg>`

// All files in the comparison pane are local UI examples.
const changes = [
  ['App.tsx', 124, 46, [
    ['import { useState } from \'react\'', 'import { useEffect, useState } from \'react\''],
    ['import Header from \'./Header\''],
    ['import Feed from \'./Feed\''],
    ['import { list } from \'./api\'', 'import { loadPage } from \'./api\''],
    [''],
    ['function App() {'],
    ['  const items = list()', '  const [items, setItems] = useState([])'],
    ['', '  const [page, setPage] = useState(1)'],
    ['', '  const limit = 20'],
    [''],
    ['', '  useEffect(() => {'],
    ['', '    loadPage(page, limit).then(setItems)'],
    ['', '  }, [page])'],
    ['  return ('],
    ['    <Feed items={items} />', '    <Feed items={items} onPage={setPage} />'],
    ['  )'],
    ['}']
  ]],
  ['Header.tsx', 12, 0, [['', 'import { Filter } from \'./Filter\''], ['<header>', '<header><Filter />']]],
  ['Feed.tsx', 36, 0, [['const size = 10', 'const size = 20'], ['<List rows={rows} />', '<List rows={rows} limit={size} />']]],
  ['api.ts', 42, 6, [['export function list() {', 'export function loadPage(page, limit) {'], ["  return get('/feed')", "  return get('/feed', { page, limit })"], ['}']]],
  ['Pagination.tsx', 48, 2, [['<button>Next</button>', '<button onClick={next}>Next</button>']]],
  ['theme.css', 14, 3, [['.pager {', '.pager {'], ['  display: block;', '  display: flex;'], ['', '  gap: 8px;'], ['}']]]
]

function line(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replace(/'[^']*'|\b(import|from|function|return|const)\b|\b\w+(?=\()/g, (s, keyword) =>
      `<span class="${keyword ? 'tr-key' : s.startsWith("'") ? 'tr-string' : 'tr-call'}">${s}</span>`)
}

function fileView([name, plus, minus, lines], index) {
  const code = [0, 1].map(side => {
    let n = index ? 1 : 23
    return '<pre>' + lines.map(pair => {
      const value = pair[side] ?? pair[0]
      const kind = pair.length === 1 ? '' : value ? (side ? 'tr-add' : 'tr-del') : 'tr-empty'
      return `<div class="${kind}"><i>${kind === 'tr-empty' ? '' : n++}</i>${line(value)}</div>`
    }).join('') + '</pre>'
  }).join('')
  return `<details ${index ? '' : 'open'}>
    <summary>${icon('right')}<span class="tr-file-icon">${icon('files')}</span>${name}
      <span class="tr-num">+${plus}</span><span class="tr-minus">-${minus}</span>
    </summary><div class="tr-diff">${code}</div>
  </details>`
}

function changesView() {
  const additions = changes.reduce((sum, row) => sum + row[1], 0)
  const deletions = changes.reduce((sum, row) => sum + row[2], 0)
  return `<aside class="tr-changes" aria-label="代码变更">
    <h3>为内容流添加 API 分页支持，按需加载列表数据，提升页面响应速度。</h3>
    <div class="tr-total">${changes.length} 个代码变更 <span class="tr-num">+${additions}</span><span class="tr-minus">-${deletions}</span></div>
    ${changes.map(fileView).join('')}
  </aside>`
}

export function mountTrae() {
  const $ = q => document.querySelector(q)
  const undo = []
  function add(parent, markup, before = null) {
    const template = document.createElement('template')
    template.innerHTML = markup
    const nodes = [...template.content.children]
    parent.insertBefore(template.content, before)
    undo.push(() => nodes.forEach(node => node.remove()))
    return nodes[0]
  }
  function move(node, parent, before = null) {
    const anchor = document.createComment('trae')
    node.before(anchor)
    parent.insertBefore(node, before)
    undo.push(() => anchor.replaceWith(node))
  }

  const bar = $('#bar')
  const brand = add(bar, '<div class="tr-brand"></div>', bar.firstChild)
  const selector = $('#switchStyle')
  move(selector, brand)
  add(selector, mark, selector.lastElementChild)
  move($('#bar [data-action=sidebar]'), brand)
  const space = $('#bar > .spacer')
  move($('#thread'), bar, space)
  const tabs = add(bar, `<div class="tr-tabs">
    <button data-action="panel">${icon('globe')} Flow</button>
    <button data-action="library">${icon('files')} 文档</button>
    <button data-action="online">${icon('globe')} 浏览器</button>
    <button class="tr-active" title="显示或隐藏代码变更">${icon('branch')} 代码变更</button>
    <button data-action="plus" title="添加">${icon('plus')}</button>
  </div>`, space)
  const toggle = add($('#thread'), `<button class="tr-toggle" title="显示或隐藏代码变更" aria-label="代码变更">${icon('terminal')}</button>`)
  const pane = add($('#workspace'), changesView())
  const update = () => {
    const open = !pane.hidden && $('#panel').hidden
    toggle.setAttribute('aria-expanded', String(open))
    tabs.querySelector('.tr-active').setAttribute('aria-pressed', String(open))
  }
  toggle.onclick = tabs.querySelector('.tr-active').onclick = () => {
    const chapters = $('#panel')
    pane.hidden = !pane.hidden && chapters.hidden
    chapters.hidden = true
    update()
  }
  const observer = new MutationObserver(update)
  observer.observe($('#panel'), { attributes: true, attributeFilter: ['hidden'] })
  update()
  add($('#scrollSide nav'), `<button class="tr-new" data-action="new">${icon('plus')}新建任务<small>Ctrl N</small></button>`)
  add($('#composer'), `<div class="tr-agent">
    <button data-action="work">${mark}SOLO Coder${icon('plug')}</button>
    <button data-action="auto" title="自动翻页">Plan<i></i></button>
  </div>`, $('#input'))
  const input = $('#input')
  const original = input.placeholder
  input.placeholder = '您正在与 SOLO Coder 聊天'
  return () => {
    observer.disconnect()
    input.placeholder = original
    undo.reverse().forEach(fn => fn())
  }
}
