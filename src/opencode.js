import './opencode.css'
import { $, el } from './ui.js'
import {icon} from './icons.js'

export function mountOpenCode(){
  const revert=[]
  const swap=(selector,html)=>{
    const target=$(selector)
    const old=[...target.childNodes]
    target.innerHTML=html
    revert.push(()=>target.replaceChildren(...old))
  }
  function button(action,glyph,label){
    const b=el('button')
    b.dataset.action=action
    b.innerHTML=icon(glyph)
    b.title=label
    b.ariaLabel=label
    return b
  }
  const tabs=el('div','oc-tabs')
  const plus=button('library','plus','打开会话')
  plus.className='oc-plus'
  $('#switchStyle').after(tabs,plus)
  swap('#bar [data-action="sidebar"]','<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="M2 4h12M2 8h12M2 12h12"/></svg>')
  swap('#switchStyle','<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor"><path d="M2 2h5v5H2ZM10 2h5v5h-5ZM2 10h5v5H2Zm11 0v6m-3-3h6"/></svg>')
  const monitor=el('i','oc-monitor')
  monitor.innerHTML='<svg width="17" height="17" viewBox="0 0 18 18" stroke="currentColor" fill="none"><path d="M2 3h14v9H2ZM6 15h6m-3-3v3"/></svg>'
  const dots=el('i','oc-more')
  dots.innerHTML=icon('more')
  const heading=$('#thread [data-action="title"]')
  heading.prepend(monitor)
  heading.append(dots)
  const input=$('#input')
  const saved=input.placeholder
  input.placeholder='随便问点什么， / 可查看命令， @ 可添加上下文…'
  swap('#tools .access','High '+icon('down'))
  document.body.classList.toggle('oc-side',localStorage.ocSide==='yes')
  const hidden=new Set()
  const cleanup=()=>{
    for(const undo of revert.reverse())undo()
    document.body.classList.remove('oc-side')
    input.placeholder=saved
    for(const node of [monitor,dots,tabs,plus])node.remove()
  }
  cleanup.update=({books,current,covered,selected,titles,openBook,conceal})=>{
    const task=i=>({id:'task-'+i,title:titles[i],click:()=>conceal(i)})
    const book=b=>({id:b.id,title:b.title,click:()=>openBook(b.id)})
    const active=covered?task(selected):current?book(current):null
    const available=[task(7),...(!covered?books.map(book):[]),task(4),task(5),task(1),task(2),task(3)]
      .filter(t=>t.id!==active?.id&&!hidden.has(t.id)).slice(0,3)
    if(active)available.splice(1,0,active)
    tabs.replaceChildren()
    for(const t of available){
      const tab=el('button','oc-tab')
      tab.classList.toggle('active',t===active)
      tab.append(el('b','','P'),el('span','rowText',t.title))
      const close=el('i','oc-close')
      close.innerHTML=icon('close')
      tab.append(close)
      tab.onclick=e=>{
        if(close.contains(e.target)){
          hidden.add(t.id)
          tab.remove()
          if(t===active){
            const alternate=available.find(a=>a!==active&&!hidden.has(a.id))
            if(alternate)alternate.click()
            else plus.click()
          }
        }else t.click()
      }
      tabs.append(tab)
    }
  }
  return cleanup
}
