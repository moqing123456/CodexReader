import './qoder.css'
import { icon } from './icons.js'
import { lineIcon, skinTools } from './skin-tools.js'

const monitor=lineIcon('M3 4h18v13H3zM12 17v3M8 20h8')
const cloud=lineIcon('M6 18a4 4 0 0 1-.5-8 6.5 6.5 0 0 1 13 0A4 4 0 0 1 18 18Z')
const clip=lineIcon('m7 13 7-7a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l8-8m-4 10a1.6 1.6 0 0 0 2 2l7-7')
const folder=icon('folder')
const qmark='<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M12 1a10.5 10.5 0 1 0 0 21H23l-4.2-3.8A10.5 10.5 0 0 0 12 1Zm0 4a6.5 6.5 0 0 0 0 13h1.6L11 15.5h5.7A6.5 6.5 0 0 0 12 5Z"/></svg>'

export function mountQoder(){
  const {insert,swap,placeholder,cleanup}=skinTools()
  swap('#switchStyle',qmark+'<span>Qoder</span>'+icon('down'))
  const shortcuts=[
    ['new',icon('plus'),'新建任务'],
    ['library',lineIcon('m3 10 9-8 9 8v10h-6v-7H9v7H3z'),'工作台'],
    ['search',icon('chat'),'会话'],
    ['auto',icon('calendar'),'自动化'],
    ['plugins',icon('puzzle'),'插件'],
    ['work',icon('terminal'),'代码审查'],
    ['more',icon('more'),'更多'],
    ['settings',icon('settings'),'设置']
  ]
  insert('#side','<div class="qd-dock">'+shortcuts.map(([action,glyph,text])=>
    `<button data-action="${action}" title="${text}" aria-label="${text}">${glyph}</button>`).join('')+'</div>',true)
  insert('#scrollSide nav',`<button class="qd-nav" data-action="new">${icon('plus')}新建任务</button>
    <button class="qd-nav" data-action="auto">${icon('calendar')}自动化</button>
    <button class="qd-nav" data-action="search">${icon('search')}搜索</button>
    <div class="qd-tabs">
      <button data-action="library" title="本地工作区">${monitor} 本地</button>
      <button data-action="online" title="在线书源">${cloud} 云端</button>
    </div>`,true)
  const pinned=insert('#shelf',`<div class="qd-pinned">
    <button aria-expanded="true">${folder}<span data-project="0"></span></button>
    <button data-action="task" data-value="2">${icon('branch')}<span class="rowText"></span></button>
    <button data-action="task" data-value="4">${icon('branch')}<span class="rowText"></span></button>
  </div>`,true)
  const group=pinned.querySelector('button')
  const tasks=pinned.querySelectorAll('[data-action=task]')
  group.onclick=()=>{
    const expanded=group.getAttribute('aria-expanded')!=='true'
    group.setAttribute('aria-expanded',String(expanded))
    tasks.forEach(b=>b.hidden=!expanded)
  }
  swap('#tools .access',lineIcon('M12 2 3 6v6q0 6 9 10 9-4 9-10V6ZM8 11l3 3 5-5')+'每次询问'+icon('down'))
  insert('#tools',`<button class="qd-clip" data-action="import" title="添加文件">${clip}</button>`)
  const toggle=insert('#thread',`<button title="任务概览" aria-label="任务概览" class="qd-show">${icon('magic')}</button>`)
  const rail=insert('#workspace',`<aside class="qd-rail">
    <div class="qd-summary">
      <div>${icon('magic')}<strong>任务摘要</strong></div>
      <p>已完成工作区索引。正在对照现有实现核对变更，后续将补充测试。</p>
    </div>
    <details open><summary>产物 ${icon('down')}</summary>
      <button data-action="work">${icon('files')}<span>Changes.diff</span></button>
      <button data-action="work">${icon('terminal')}<span>Test results</span></button>
    </details>
    <details open><summary>来源 ${icon('down')}</summary>
      <button data-action="library">${folder}<span data-project="0"></span></button>
    </details>
  </aside>`)
  insert('#center',`<div class="qd-foot"><button data-action="library">${monitor} 本地</button><button data-action="task" data-value="3">${icon('branch')}main ${icon('down')}</button></div>`)
  placeholder('按住语音键说话，或输入消息')
  const mq=matchMedia('(max-width:1120px)')
  function show(open){
    rail.hidden=!open
    toggle.setAttribute('aria-expanded',String(open))
  }
  const resize=()=>show(!mq.matches)
  resize()
  mq.addEventListener('change',resize)
  toggle.onclick=()=>{
    const panel=document.querySelector('#panel')
    const open=rail.hidden||!panel.hidden
    panel.hidden=true
    show(open)
  }
  const unmount=()=>{mq.removeEventListener('change',resize);cleanup()}
  unmount.update=({titles})=>{
    tasks.forEach(b=>b.querySelector('span').textContent=titles[Number(b.dataset.value)])
  }
  return unmount
}
