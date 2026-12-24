import './doubao.css'
import { icon } from './icons.js'

// Locally drawn ribbon mark. No image or account data is fetched by this skin.
const ribbon = `<svg class="db-mark" viewBox="0 0 40 40" aria-hidden="true">
  <defs>
    <linearGradient id="db-blue" x1="0" y1=".6" x2="1" y2=".3">
      <stop stop-color="#418dfd"/><stop offset=".21" stop-color="#b7efff"/>
      <stop offset=".62" stop-color="#3384fd"/><stop offset="1" stop-color="#90d8ff"/>
    </linearGradient>
    <radialGradient id="db-sky" cx=".48" cy=".66" r=".6">
      <stop stop-color="#d4f7ff"/><stop offset=".7" stop-color="#479eff"/><stop offset="1" stop-color="#1264f7"/>
    </radialGradient>
  </defs>
  <path fill="url(#db-blue)" d="M2 29V14C2 4 12-1 22 2c12 3 20 15 14 25l-7 4c8-10 4-20-4-20C17 11 6 21 2 29Z"/>
  <path fill="url(#db-sky)" d="M8 20c9 6 21 17 30-1C37 30 22 42 11 38 2 35-2 28 8 20Z"/>
</svg>`

const paths = {
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6h5',
  stack: 'm2 7 10-5 10 5-10 5zM7 10l-5 3 10 5 10-5-5-3M6 15l-4 2 10 5 10-5-4-2',
  phone: 'M8 2h8q4 0 4 4v12q0 4-4 4H8q-4 0-4-4V6q0-4 4-4M10 5h4M11 19h2',
  cloud: 'M7 19h11a5 5 0 0 0 0-10A7 7 0 0 0 5 9a5.2 5.2 0 0 0 2 10ZM5 9q0 3 2 4',
  computer: 'M4 16V7q0-3 3-3h10q3 0 3 3v9M3 16h18l1 2q0 2-2 2H4q-2 0-2-2Z',
  check: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M7 12l3 3 7-7',
  link: 'M11 6a3 3 0 1 0-6 0 3 3 0 1 0 6 0h6q3 0 3 3t-3 3H7q-3 0-3 3t3 3h6a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  note: 'M5 5h8l5 5v9q0 2-2 2H5q-2 0-2-2V7q0-2 2-2zm7 0v6h6M7 15h6M7 18h4',
}

function glyph(key) {
  if (!paths[key]) return icon(key)
  return `<svg class="ic db-${key}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`
}

const report = `<aside class="db-doc" hidden aria-label="工作台">
  <div class="db-tabs">
    <button class="db-dismiss" title="关闭文档">${glyph('note')}工作复盘报告${icon('close')}</button>
    <button data-action="library" title="打开资料">${icon('plus')}</button>
    <span class="spacer"></span>
    <button class="db-dismiss" title="收起工作台">${icon('rightbar')}</button>
  </div>
  <div class="db-file">
    <div><span data-project="0"></span>　/　工作复盘报告<small>云盘　｜　示例文档</small></div>
    <button class="db-copy">${icon('upload')}复制</button>
  </div>
  <div class="db-paper">
    <h1>项目进度复盘报告</h1>
    <small>部分内容由豆包生成</small>
    <div class="db-highlight"><b>核心结论</b>　主要功能已完成验证，下一阶段将集中处理小屏适配，补齐异常状态的提示和测试用例。</div>
    <h2><span>1.</span> 关键指标</h2>
    <table>
      <thead><tr><th>模块</th><th>用例</th><th>通过率</th><th>待跟进</th></tr></thead>
      <tbody><tr><td>工作台</td><td>48</td><td>100%</td><td>0</td></tr>
      <tr><td>文档预览</td><td>32</td><td>93.8%</td><td>2</td></tr>
      <tr><td>基础组件</td><td>60</td><td>100%</td><td>0</td></tr></tbody>
    </table>
    <h2><span>2.</span> 下一步安排</h2>
    <p>先处理窄窗口下表格换行和文档标题被截断的问题，再重新检查不同缩放比例下的显示效果。</p>
  </div>
</aside>`

export function mountDoubao() {
  const $ = selector => document.querySelector(selector)
  const undo = []
  function add(selector, markup, before = null) {
    const template = document.createElement('template')
    template.innerHTML = markup
    const nodes = [...template.content.children]
    $(selector).insertBefore(template.content, before)
    undo.push(() => nodes.forEach(node => node.remove()))
    return nodes[0]
  }
  function set(node, property, value) {
    const old = node[property]
    node[property] = value
    undo.push(() => { node[property] = old })
  }
  function label(selector, name, symbol) {
    const button = $(selector)
    const text = [...button.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.data.trim())
    if (text) set(text, 'data', name)
    if (symbol) add(selector, glyph(symbol), button.firstChild)
  }
  add('#switchStyle', ribbon, $('#switchStyle').firstChild)
  set($('#brand button span'), 'textContent', '豆包')
  set($('#input'), 'placeholder', '发消息或创建任务… / 使用技能 @ 添加资料')
  label('nav [data-action=new]', '新工作任务')
  label('nav [data-action=auto]', '定时任务', 'clock')
  label('nav [data-action=plugins]', '技能 · 连接器 · 伙伴', 'stack')
  label('nav [data-action=library]', '云盘', 'cloud')
  label('nav [data-action=work]', '手机遥控电脑', 'phone')
  label('#tools .access', '按需确认', 'check')
  add('#scrollSide', `<div class="db-pin">
    <button class="label" data-action="pinToggle">置顶</button>
    <button data-action="task" data-value="0"><i>${glyph('phone')}</i>主对话</button>
  </div>`, $('#shelf'))
  add('#thread', `<div class="db-start">
    <button class="db-sidebar" title="切换侧边栏">${icon('sidebar')}</button>
    <button data-action="import" title="新工作任务">${icon('compose')}</button>
  </div>`)
  $('.db-sidebar').onclick = () => $('#bar [data-action=sidebar]').click()
  const toggle = add('#thread', `<button class="db-result" title="工作台" aria-expanded="false">${glyph('note')}1</button>`)
  const pane = add('#workspace', report)
  const show = open => {
    if (document.body.classList.contains('covered')) return
    if (open) $('#panel').hidden = true
    pane.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
  }
  toggle.onclick = () => show(pane.hidden || !$('#panel').hidden)
  for (const b of pane.querySelectorAll('.db-dismiss')) b.onclick = () => show(false)
  const copy = pane.querySelector('.db-copy')
  copy.onclick = async () => {
    const content = pane.querySelector('.db-paper')
    try {
      await navigator.clipboard.writeText(content.innerText)
      copy.textContent = '已复制'
      copy.onpointerleave = () => { copy.textContent = '复制' }
    } catch {
      window.getSelection()?.selectAllChildren(content)
    }
  }
  add('#tools', `<button class="db-machine" data-action="library">${glyph('computer')}本地电脑${icon('right')}</button>
    <button class="db-project" data-action="library">${icon('folder')}项目${icon('right')}</button>`, $('#tools .access'))
  add('#tools', `<button class="db-skills" data-action="plugins">${glyph('stack')}技能${icon('right')}</button>
    <button class="db-link" data-action="more">${glyph('link')}连接器${icon('right')}</button>`, $('#tools .spacer'))
  return () => { for (const restore of undo.reverse()) restore() }
}
