import './style.css'
import './reader.css'
import { createReader } from './reader.js'
import { createCover, packs } from './cover.js'
import {initModels} from './models.js'
import {createProfile} from './profile.js'
import { listBooks, getBook, importBook, removeBook, saveProgress } from './books.js'
import { icon } from './icons.js'
import {initTypography} from './typography.js'
import {online} from './online.js'
import {initSkins} from './skins.js'
import { $, modal, menu, el, row, popup, dialog, listDialog, heading, dismiss, toast, closeMenu } from './ui.js'

let titles=[]
const prefs = localStorage
const root = document.documentElement
const input = $('#input'), panel = $('#panel'), pins = $('#pins')
const track = $('#scrollProgress')
const desk = window.desktop
let globalKey=false
desk?.onShortcutStatus(active=>globalKey=active)
let books=[], current, position, timer, paused=false, seq=0, draft='', reopenPanel=false
let statusBeforeCover=false, resumeRequested=false
let covered = prefs.covered==='yes', selected = 0
let seconds=Number(prefs.delay)||30
let sidebarMode=prefs.sidebarMode||'all'
let renderingChapter, renderingBook
const ratio = (n,total)=>Math.floor(100*n/total)+'%'
const stored = (key,flag)=>prefs[key]=flag?'yes':'no'
const filePicker = ()=>{dismiss();$('#files').click()}
const showIcons = ()=>document.querySelectorAll('[data-icon]').forEach(n=>{
  n.innerHTML=icon(n.dataset.icon)
  if(n.title) n.ariaLabel=n.title
})
showIcons()
root.classList.toggle('light',prefs.theme==='light')
if(prefs.width) root.style.setProperty('--side',prefs.width+'px')
document.body.classList.toggle('collapsed',prefs.collapsed==='yes')
desk?.onMaximized(max=>{
  $('#maximize').innerHTML=icon(max?'restore':'max')
  $('#maximize').title=max?'向下还原':'最大化'
})
const cover = createCover($('#stage'))
const models=initModels()
const profile=createProfile(packs,({pack,order})=>{
  titles=order.map(i=>packs[pack].titles[i])
  cover.setPack(pack)
  if(covered)cover.show(order[selected])
})
const typography=initTypography(()=>reader.refresh())
const reader = createReader($('#reader'),{
  onProgress(value) {
    if(!current)return
    position=value
    track.max=value.total-1
    track.value=value.end===value.total?track.max:value.offset
    track.hidden=value.total===value.end&&!value.offset
    track.style.setProperty('--thumb',Math.round(Math.max(36,Math.min(95,$('#stage').offsetHeight*(value.end-value.offset)/value.total)))+'px')
    $('.cr-continue').hidden=value.end===value.total
    const meta=books.find(b=>b.id===current.id)
    if(meta) meta.offset=value.offset
    if(current.offset!==value.offset) {
      current.offset=value.offset
      prefs['resume:'+current.id]=value.offset
      saveProgress(current.id,value.offset).catch(()=>{ if(!covered) toast('保存进度失败') })
    }
    if(!covered && (renderingChapter!==value.chapter||renderingBook!==current)){
      renderingChapter=value.chapter
      renderingBook=current
      if(!panel.hidden)renderPanel()
      if(sidebarMode==='toc')renderLeft()
    }
    updateArrows()
  },
  onMenu(event) {
    if(covered) return
    const text=String(window.getSelection())
    popup(event,[
      text && ['复制',()=>copy(text),'Ctrl+C'],
      ['上一页',()=>turn(-1),'←'],['下一页',()=>turn(1),'→'],
      ['上一章',()=>jumpChapter(-1),'Alt+←'],['下一章',()=>jumpChapter(1),'Alt+→'],
      ['章节目录',chapters,'Ctrl+T'],['阅读进度',progress],
      ['查找正文',()=>searchText(text),'Ctrl+F'],'-',
      ['字体、字号和行距',typography.open,'Ctrl+D'],
      ['阅读设置',settings],['切换到代码页',()=>conceal(),'F8']
    ])
  }
})
const skins=initSkins(()=>{models.close();reader.refresh();paint()},()=>[
  '-', ...covered?[]:[['书架',library,'Ctrl+K'],['在线书源',networkBooks,'Ctrl+L'],
  ['章节目录',chapters,'Ctrl+T'],['字体、字号和行距',typography.open,'Ctrl+D']],
  ['会话示例',examples],['随机换一组',shuffle,'Ctrl+Shift+R'],['键盘快捷键',help,'F1']
])
function examples(){profile.open(paint)}
function shuffle(){profile.shuffle();paint()}

function jumpChapter(dir){
  if(!current)return
  const index=current.chapters.indexOf(position?.chapter)
  const next=current.chapters[index+dir]
  if(next)go(next.offset)
  else toast(dir<0?'已是第一章':'已是最后一章')
}
function setSideMode(mode){
  sidebarMode=sidebarMode===mode?'all':mode
  prefs.sidebarMode=sidebarMode
  pins.hidden=false
  paint()
}
function renderLeft(){
  const left=$('#leftChapters')
  const mode=covered?'all':sidebarMode
  $('#switchShelf').hidden=covered
  $('#shelf').dataset.mode=mode
  $('#shelf .label').firstChild.nodeValue=mode==='toc'?'章节':mode==='shelf'?'书架':root.dataset.skin==='zcode'?'任务列表':'置顶'
  for(const btn of $('#switchShelf').children)btn.classList.toggle('selected',btn.dataset.action===mode)
  left.hidden=mode!=='toc'
  if(left.hidden){left.replaceChildren();return}
  const jump=el('div','chapter-nav')
  jump.append(row('上一章',()=>jumpChapter(-1)),row('目录',chapters),row('下一章',()=>jumpChapter(1)))
  const list=el('div','results')
  if(current)chapterList(list)
  left.replaceChildren(jump,list)
  const mark=list.querySelector('.selected')
  if(mark)list.scrollTop=Math.max(0,mark.offsetTop-list.clientHeight/2)
}
function networkBooks(){
  online({
    getBooks:()=>books,
    async onAdded(id,activate){
      books=await listBooks()
      if(activate&&!covered&&modal.open&&modal.querySelector('.sources'))await openBook(id)
      else paint()
    }
  })
}

function updateArrows(){
  $('[data-action="prev"]').disabled=covered ? selected===1 : !current||!position?.offset
  $('[data-action="next"]').disabled=covered ? selected===0 : !current||position?.end===position?.total
}
track.onchange=()=>{if(!covered&&current)reader.seek(+track.value);track.blur()}
function controls(){
  const send=$('#send')
  send.innerHTML=icon(input.value.trim()?'send':paused?'play':'stop')
  send.title=input.value.trim()?'发送':paused?'继续':'停止'
  $('#autoIcon').classList.toggle('enabled',!!timer)
  $('#autoIcon').innerHTML=icon(timer?'play':'pause')
  document.body.classList.toggle('paused',paused)
  updateArrows()
}
function turn(dir){
  if(covered){
    const n=(selected||8)+dir
    if(n>0 && n<=8) conceal(n%8)
    return
  }
  if(!current)return
  if(!reader.turn(dir)){
    stopAuto()
    toast(dir===1?'已到最后一页':'已在第一页')
  }
}
function stopAuto(){clearInterval(timer);timer=undefined;controls()}
function auto(){
  if(timer){stopAuto();return}
  if(!current)return library()
  paused=false
  timer=setInterval(()=>{
    if(!modal.open && !document.querySelector(':popover-open') && !covered && document.hasFocus() && document.activeElement!==input) turn(1)
  },seconds*1000)
  controls()
  toast('每 '+seconds+' 秒自动翻页')
}

function paint(){
  profile.render()
  models.refresh()
  const title=covered?titles[selected]:current?.title||'新聊天'
  $('#title').textContent=title
  pins.replaceChildren()
  function pin(title,active,click,id){
    const item=el('button','pin'+(active?' active':''))
    const span=el('span','',title)
    item.append(span)
    if(active) item.append(el('span','spin'))
    if(id){
      item.dataset.id=id
      item.insertAdjacentHTML('beforeend',icon('more'))
      item.oncontextmenu=e=>{e.preventDefault(); bookMenu(e,id)}
    }
    item.onclick=e=>{
      if(id && e.detail && e.clientX>item.getBoundingClientRect().right-36) return bookMenu(item,id)
      click()
    }
    pins.append(item)
  }
  if(covered||sidebarMode==='all')titles.slice(1).forEach((title,i)=>pin(title,covered && selected===i+1,()=>conceal(i+1)))
  if(covered) pin(titles[0],selected===0,()=>conceal())
  else{
    const list=[...books]
    if(prefs.sort==='title')list.sort((a,b)=>a.title.localeCompare(b.title,'zh-CN'))
    for(const b of list) if(sidebarMode!=='toc'||b.id===current?.id)pin(b.title,b.id===current?.id,()=>openBook(b.id),b.id)
  }
  document.body.classList.toggle('covered',covered)
  renderLeft()
  skins.update({books,current,covered,selected,titles,openBook,conceal})
  $('#empty').hidden=!!current || covered
  $('#reader').hidden=!current
  if(!current)track.hidden=true
  controls()
}
function conceal(index=0){
  models.close()
  dismiss()
  if(!covered){
    draft=input.value
    reopenPanel=!panel.hidden
    statusBeforeCover=paused
    paused=false
    stopAuto()
    input.value=''
    input.style.height=''
  }
  input.blur()
  panel.hidden=true
  panel.replaceChildren()
  covered=true
  selected=index
  stored('covered',true)
  cover.show(profile.index(index))
  $('.cr-work-status').hidden=false
  paused=false
  paint()
}
function restore(){
  models.close()
  dismiss()
  cover.hide()
  covered=false
  stored('covered',false)
  paused=statusBeforeCover
  input.value=draft
  fitInput()
  paint()
  if(reopenPanel && current){panel.hidden=false;renderPanel()}
  if(resumeRequested){
    resumeRequested=false
    init().catch(e=>{if(!covered)dialog('无法打开本地资料',el('p','',e.message))})
  }
}
desk?.onConceal(()=>conceal())

async function openBook(id){
  const token=++seq
  dismiss()
  stopAuto()
  const b=await getBook(id)
  if(!b || token!==seq)return
  if(covered){resumeRequested=true;return}
  current=b
  const saved=Number(prefs['resume:'+id])
  if(Number.isSafeInteger(saved)&&saved>=0&&saved<b.total)b.offset=saved
  position=null
  const meta=books.find(x=>x.id===id)
  if(meta)meta.updatedAt=Date.now()
  books.sort((a,b)=>b.updatedAt-a.updatedAt)
  saveProgress(id,b.offset).catch(()=>{if(!covered)toast('保存进度失败')})
  prefs.last=id
  paused=false
  paint()
  reader.open(b,b.offset)
  if(!covered) pins.querySelector('.active')?.scrollIntoView({block:'nearest'})
}
async function init(){
  if(covered){
    // Never mount a book underneath the entrance animation on a protected launch.
    resumeRequested=true
    conceal()
    return
  }
  books=await listBooks()
  if(covered){resumeRequested=true;return}
  const book=books.find(b=>b.id===prefs.last)||books[0]
  if(book)await openBook(book.id)
  else paint()
}
async function receive(files){
  if(covered || !files.length)return
  const errors=[]
  let first
  for(const file of files) {
    try {
      const result=await importBook(file)
      first??=result
    } catch(e){errors.push(file.name+' · '+e.message)}
  }
  books=await listBooks()
  if(first && !covered)await openBook(first.id)
  if(errors.length && !covered)dialog('部分文件未能导入',...errors.map(s=>el('p','',s)))
}
$('#files').onchange=e=>{const files=[...e.target.files];e.target.value='';receive(files)}
window.addEventListener('dragover',e=>e.preventDefault())
window.addEventListener('drop',e=>{e.preventDefault();receive([...e.dataTransfer.files])})

function library(){
  listDialog('资料空间','搜索名称',(list,q)=>{
    for(const book of books){
      if(book.title.toLowerCase().includes(q.toLowerCase()))
        list.append(row(book.title,()=>openBook(book.id),ratio(book.offset,book.total)))
    }
  },'',row('浏览在线书源',networkBooks,'Ctrl+L'),row('＋  导入 TXT / EPUB',filePicker,'Ctrl+O'))
}
function bookMenu(target,id){
  if(covered)return
  popup(target,[['打开',()=>openBook(id)],id===current?.id && ['章节目录',chapters],'-',
    ['移除',()=>remove(id),'','danger']])
}
function remove(id){
  const meta=books.find(x=>x.id===id)
  if(!meta)return
  const actions=el('div','actions')
  const cancel=el('button','','取消'), ok=el('button','primary','移除')
  cancel.onclick=dismiss
  ok.onclick=async()=>{
    dismiss()
    await removeBook(id)
    prefs.removeItem('resume:'+id)
    books=await listBooks()
    if(current?.id===id){
      ++seq
      current=position=null
      panel.hidden=true
      stopAuto()
      if(books.length)return openBook(books[0].id)
      prefs.removeItem('last')
    }
    paint()
  }
  actions.append(cancel,ok)
  dialog('移除「'+meta.title+'」？',el('p','','将删除本地副本和阅读进度。原文件会保留。'),actions)
}
function go(offset){dismiss();reader.seek(offset)}
function chapterList(list,q=''){
  for(const c of current.chapters){
    if(c.title.toLowerCase().includes(q.toLowerCase()))
      list.append(row(c.title,()=>go(c.offset),ratio(c.offset,current.total),position?.chapter===c?'selected':''))
  }
}
function chapters(){
  if(!current)return library()
  listDialog('章节目录','查找章节',chapterList)
  modal.querySelector('.selected')?.scrollIntoView({block:'nearest'})
}
function renderPanel(){
  const list=el('div','results')
  panel.replaceChildren(heading('章节目录',()=>panel.hidden=true),list)
  chapterList(list)
  list.querySelector('.selected')?.scrollIntoView({block:'nearest'})
}
function searchText(value=''){
  if(!current)return library()
  const text=current.text
  listDialog('查找正文','输入要查找的内容',(list,q)=>{
    if(!q) return chapterList(list)
    let at=0
    while(list.childElementCount<100 && (at=text.indexOf(q,at))!==-1){
      const offset=at
      list.append(row(text.slice(Math.max(0,at-10),at+q.length+24).replaceAll('\n',' '),()=>go(offset),ratio(at,text.length)))
      at+=q.length
    }
  },value)
}
function progress(){
  if(!current)return library()
  const range=el('input')
  range.type='range';range.min=0;range.max=current.total-1;range.value=position.offset
  const desc=el('p')
  range.oninput=()=>{
    const chapter=current.chapters.findLast(c=>c.offset<=Number(range.value))
    desc.textContent=(chapter?.title||'')+'   ·   '+ratio(+range.value,current.total)
  }
  range.oninput()
  const button=el('button','primary','跳转')
  button.onclick=()=>go(+range.value)
  dialog(current.title,desc,range,button)
}
function theme(){
  prefs.theme=root.classList.toggle('light')?'light':'dark'
}
function settings(){
  dialog('设置',
    row('会话示例',examples),
    row('字体、字号和行距',typography.open,'Ctrl+D'),
    row('在线书源',networkBooks,'Ctrl+L'),
    row('切换外观',()=>{theme();settings()},prefs.theme==='light'?'浅色':'深色'),
    row('自动翻页间隔',()=>{
      const options=[10,15,20,30,45,60,90,120]
      seconds=options[(options.indexOf(seconds)+1)%options.length]
      prefs.delay=seconds
      if(timer){stopAuto();auto()}
      settings()
    },seconds+' 秒'),
    row('键盘快捷键',help,'F1'))
}
function help(){
  dialog('键盘快捷键', ...[
    ['切回 Codex','Ctrl+1'],
    ['切换到 ZCode','Ctrl+2'],
    ['切换到 Kimi Code','Ctrl+3'],
    ['切换到 OpenCode','Ctrl+4'],
    ['切换到 Claude Code','Ctrl+5'],
    ['随机换一组会话示例','Ctrl+Shift+R'],
    ['向前 / 向后翻页','← / →'],['导入本地 TXT 或 EPUB','Ctrl+O'],['资料空间','Ctrl+K'],
    ['上一章 / 下一章','Alt+← / Alt+→'],['在线书源 / 阅读排版','Ctrl+L / Ctrl+D'],
    ['查找正文 / 章节目录','Ctrl+F / Ctrl+T'],['显示或隐藏侧栏','Ctrl+B'],['切换代码页并返回','F8'],
    ['后台切到代码页',globalKey?'Ctrl+Shift+F8':'全局快捷键不可用']
  ].map(([name,key])=>row(name,()=>{},key)),el('p','','点击 dot 切换自动翻页。输入框仅在本书中查找，所有内容保存在本机。代码和命令均为模拟展示。'))
}
function fitInput(){
  input.style.height='36px'
  if(input.scrollHeight>36)input.style.height=Math.min(120,input.scrollHeight)+'px'
  controls()
}
input.oninput=fitInput
async function copy(value){
  try { await navigator.clipboard.writeText(value); if(!covered)toast('已复制') }
  catch {if(!covered)toast('复制失败，请选中文字后按 Ctrl+C')}
}
function share(target){
  popup(target,[['复制标题',()=>copy($('#title').textContent)],current && ['复制当前页',()=>copy(current.text.slice(position.offset,position.end))]])
}
function sidebar(){
  if(root.dataset.skin==='opencode'){
    stored('ocSide',document.body.classList.toggle('oc-side'))
    return
  }
  stored('collapsed',document.body.classList.toggle('collapsed'))
}
function send(){
  if(input.value.trim()){
    const q=input.value.trim()
    input.value=''
    fitInput()
    if(covered) return tasks(q)
    searchText(q)
  } else if(covered){
    document.querySelector('.cr-work-status')?.toggleAttribute('hidden')
    paused=!paused
    controls()
  } else if(current){
    paused=!paused
    stopAuto()
  } else filePicker()
}
function tasks(q=''){
  listDialog('项目','搜索任务',(list,query)=>{
    titles.forEach((name,i)=>{
      if(name.toLowerCase().includes(query.toLowerCase()))list.append(row(name,()=>conceal(i)))
    })
  },q)
}

const actions = {
  style:t=>{dismiss();skins.menu(t)},online:networkBooks,typography:typography.open,
  shelf:()=>setSideMode('shelf'),toc:()=>setSideMode('toc'),
  prevChapter:()=>jumpChapter(-1),nextChapter:()=>jumpChapter(1),
  prev:()=>turn(-1),next:()=>turn(1),sidebar,
  pinToggle:()=>pins.hidden=!pins.hidden,
  projectToggle:()=>$('#projects').toggleAttribute('hidden'),
  task:t=>conceal(Number(t.dataset.value)),work:()=>conceal(),send,
  new:filePicker,import:filePicker,library,auto,search:library,progress,settings,chapters,
  title:t=>popup(t,[['上一章',()=>jumpChapter(-1),'Alt+←'],['下一章',()=>jumpChapter(1),'Alt+→'],['章节目录',chapters,'Ctrl+T'],['阅读进度',progress],['查找正文',()=>searchText(),'Ctrl+F'],['字体、字号和行距',typography.open,'Ctrl+D'],current&&['移除',()=>remove(current.id),'','danger']]),
  panel:()=>{if(!current)return library();panel.hidden=!panel.hidden;if(!panel.hidden)renderPanel()},
  file:t=>popup(t,[['打开本地文件…',filePicker,'Ctrl+O'],['资料空间',library,'Ctrl+K'],['在线书源',networkBooks,'Ctrl+L'],'-',['关闭窗口',()=>desk?.frame('close'),'Alt+F4']]),
  sort:t=>popup(t,[['按最近打开排序',()=>{prefs.sort='time';books.sort((a,b)=>b.updatedAt-a.updatedAt);paint()},prefs.sort!=='title'?'✓':''],['按名称排序',()=>{prefs.sort='title';paint()},prefs.sort==='title'?'✓':'']]),
  edit:t=>popup(t,[['查找正文',()=>searchText(),'Ctrl+F'],['查找章节',chapters,'Ctrl+T']]),
  view:t=>popup(t,[['切换侧边栏',sidebar,'Ctrl+B'],['切换外观',theme],['字体、字号和行距',typography.open,'Ctrl+D'],['增大字号',()=>typography.adjust(1),'Ctrl++'],['减小字号',()=>typography.adjust(-1),'Ctrl+−'],['重置字号',typography.reset,'Ctrl+0']]),
  help,share,
  account:t=>popup(t,[['会话示例',examples],['随机换一组',shuffle,'Ctrl+Shift+R'],!covered&&['本地工作区',library],!covered&&['设置',settings],['键盘快捷键',help,'F1']]),
  plugins:t=>popup(t,[['TXT · 本地文本',filePicker],['EPUB · 电子书',filePicker],['自动翻页',auto,timer?'开启':'关闭']]),
  more:t=>popup(t,[['搜索',library,'Ctrl+K'],['章节目录',chapters],['阅读进度',progress],['设置',settings]]),
  plus:t=>popup(t,[['添加文件',filePicker,'Ctrl+O'],['在线书源',networkBooks,'Ctrl+L'],['资料空间',library],['章节目录',chapters]]),
  access:t=>popup(t,[['完全访问',()=>toast('仅浏览在线书源时联网'),'本地书架'],['设置',settings]]),
  model:t=>models.open(t),
  mic:t=>popup(t,[['语音输入不可用',()=>toast('本地模式未接入语音服务')],['自动翻页',auto,timer?'关闭':'开启']])
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-action]')
  if(!t)return
  const key=t.dataset.action
  if(['minimize','maximize','close'].includes(key))return desk?.frame(key)
  if(covered && !['task','sidebar','pinToggle','projectToggle','prev','next','send','work','style','model','account','help'].includes(key)){
    if(key==='view')return popup(t,[['切换侧边栏',sidebar,'Ctrl+B'],['切换外观',theme]])
    if(key==='share')return copy(titles[selected])
    return tasks()
  }
  actions[key]?.(t)
})
document.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase()
  if(k==='f8'){
    e.preventDefault()
    if(!e.repeat) covered&&!e.ctrlKey?restore():conceal()
    return
  }
  if(e.isComposing)return
  if(e.ctrlKey&&e.shiftKey&&k==='r'){
    e.preventDefault()
    models.close()
    dismiss()
    if(!e.repeat)shuffle()
    return
  }
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&/^[1-5]$/.test(k)){
    e.preventDefault()
    models.close()
    dismiss()
    skins.shortcut(k)
    return
  }
  if(k==='f1'){e.preventDefault();models.close();help();return}
  if(modal.open || document.querySelector(':popover-open'))return
  if(k==='escape'){input.blur();panel.hidden=true;return}
  if(e.altKey){
    if(!covered&&['arrowleft','arrowright'].includes(k)){e.preventDefault();jumpChapter(k==='arrowleft'?-1:1)}
    return
  }
  if(e.ctrlKey||e.metaKey){
    const fn={b:sidebar,o:filePicker,n:filePicker,k:library,l:networkBooks,d:typography.open,f:()=>searchText(),t:chapters,'+':()=>typography.adjust(1),'=':()=>typography.adjust(1),'-':()=>typography.adjust(-1),'0':typography.reset}[k]
    if(fn){e.preventDefault();if(!covered||k==='b')fn()}
    return
  }
  if(e.target===input){
    if(k==='enter'&&!e.shiftKey){e.preventDefault();send()}
    return
  }
  if(covered)return
  if(['arrowleft','arrowright','pageup','pagedown'].includes(k)){
    e.preventDefault()
    turn(['arrowleft','pageup'].includes(k)?-1:1)
  }
},true)
$('#split').onpointerdown=e=>{
  const splitter=e.currentTarget
  splitter.setPointerCapture(e.pointerId)
  splitter.onpointermove=event=>{
    const w=Math.round(Math.max(200,Math.min(event.clientX,innerWidth*.41,480)))
    prefs.width=w
    root.style.setProperty('--side',w+'px')
  }
  splitter.onlostpointercapture=()=>splitter.onpointermove=null
}
$('#split').ondblclick=()=>{prefs.removeItem('width');root.style.removeProperty('--side')}
init().catch(e=>{if(!covered)dialog('无法打开本地资料',el('p','',e.message))})
