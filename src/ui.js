import { icon } from './icons.js'

export const $ = selector => document.querySelector(selector)
export const modal = $('#modal'), menu = $('#menu')

export function el(tag, className, text) {
  const node = document.createElement(tag)
  if(className) node.className = className
  if(text != null) node.textContent = text
  return node
}
export function row(label, fn, hint='', extra='') {
  const item = el('button','row '+extra)
  item.append(el('span','rowText',label))
  if(hint) item.append(el('small','',hint))
  item.addEventListener('click',()=>{
    closeMenu()
    fn(item)
  })
  return item
}
let toastTimer
export function toast(message) {
  clearTimeout(toastTimer)
  const box=$('#toast')
  box.textContent=message
  box.hidden=!message
  if(message) toastTimer=setTimeout(()=>toast(''),2000)
}
export function closeMenu(){
  if(menu.matches(':popover-open')) menu.hidePopover()
}
export function dismiss(){
  closeMenu()
  if(modal.open) modal.close()
  $('#shade').hidden=true
  $('#layout').inert=false
  modal.replaceChildren()
  toast('')
}
export function popup(anchor, items, kind='') {
  closeMenu()
  menu.className=kind
  menu.replaceChildren()
  for(const item of items){
    if(!item) continue
    menu.append(item==='-' ? el('hr') : row(...item))
  }
  menu.showPopover()
  menu.scrollTop=0
  const rect=anchor.getBoundingClientRect?.() || {
    left:anchor.clientX,top:anchor.clientY,bottom:anchor.clientY
  }
  const x=Math.min(innerWidth-menu.offsetWidth-6,rect.left)
  const y=rect.bottom+4+menu.offsetHeight < innerHeight ? rect.bottom+4 :
    rect.top>=menu.offsetHeight+8?rect.top-menu.offsetHeight-4:innerHeight-menu.offsetHeight-5
  menu.style.left=Math.max(x,5)+'px'
  menu.style.top=Math.max(y,5)+'px'
}
export function heading(title, fn){
  const header=el('div','heading',title)
  const button=el('button')
  button.innerHTML=icon('close')
  button.ariaLabel='关闭'
  button.onclick=fn
  header.append(button)
  return header
}
export function dialog(title, ...nodes){
  dismiss()
  modal.replaceChildren(heading(title,dismiss),...nodes)
  // Keep the real title bar usable while the workspace below is blocked.
  $('#shade').hidden=false
  $('#layout').inert=true
  modal.show()
  modal.querySelector('input')?.focus()
}
export function field(placeholder, value=''){
  const input=el('input','field')
  input.type='search'
  input.placeholder=placeholder
  input.value=value
  return input
}
export function listDialog(title, placeholder, fill, value='', ...extra){
  const input=field(placeholder,value)
  const list=el('div','results')
  function render(){
    list.replaceChildren()
    fill(list,input.value.trim())
    list.scrollTop=0
  }
  input.oninput=render
  input.onkeydown=event=>{
    if(event.isComposing) return
    if(event.key==='Enter') list.querySelector('button')?.click()
    if(event.key==='ArrowDown') list.querySelector('button')?.focus()
  }
  render()
  dialog(title,input,list,...extra)
}
$('#shade').onclick=dismiss
document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))closeMenu()},true)
document.addEventListener('keydown',e=>{
  if(modal.open && e.key==='Escape' && !e.isComposing){dismiss();e.preventDefault();return}
  if(!menu.matches(':popover-open')) return
  if(e.key==='Escape') { closeMenu();e.preventDefault();return }
  const grid=menu.classList.contains('skin-menu')
  if(!['ArrowUp','ArrowDown'].includes(e.key)&&!(grid&&['ArrowLeft','ArrowRight'].includes(e.key)))return
  const buttons=[...menu.querySelectorAll('button')]
  const index=buttons.indexOf(document.activeElement)
  const step=grid&&index>=0&&buttons[index].classList.contains('skin-choice')&&['ArrowUp','ArrowDown'].includes(e.key)?2:1
  buttons[index<0?0:(index+(['ArrowUp','ArrowLeft'].includes(e.key)?-step:step)+buttons.length)%buttons.length]?.focus()
  e.preventDefault()
})
modal.addEventListener('click',e=>{
  if(e.target!==modal)return
  const r=modal.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss()
})
window.addEventListener('resize',closeMenu)
window.addEventListener('blur',closeMenu)
