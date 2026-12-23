import { $, dialog, dismiss, el, row } from './ui.js'
import './profile.css'

const prefixes=['Aero','Blue','Cloud','Dune','Echo','Fern','Glow','Lake','Mint','Nova','Pine','Rain','Sage','Snow','Tide','Vale']
const suffixes=['Bay','Fox','Hill','Lab','Leaf','Lynx','Map','Moon','Owl','Peak','Ray','Sky','Tree','Wave']
const choose=n=>Math.floor(Math.random()*n)
const alias=()=>prefixes[choose(prefixes.length)]+suffixes[choose(suffixes.length)]+(10+choose(90))

export function createProfile(packs,onChange){
  const key='readerDemoProfile'
  let config
  function apply(value){
    config=value
    localStorage.setItem(key,JSON.stringify(value))
    onChange(value)
  }
  function shuffle(pack){
    if(pack==null){
      pack=config?(config.pack+1+choose(packs.length-1))%packs.length:choose(packs.length)
    }
    const order=packs[pack].titles.map((_,i)=>i)
    for(let i=order.length-1;i>0;i--){
      const j=choose(i+1)
      ;[order[i],order[j]]=[order[j],order[i]]
    }
    let name=alias()
    while(name===config?.name)name=alias()
    apply({name,pack,order})
  }
  try {
    const saved=JSON.parse(localStorage.getItem(key))
    const {name,pack,order}=saved
    if(/^[A-Za-z]{4,12}[0-9]{2}$/.test(name)&&Number.isInteger(pack)&&packs[pack]&&
      Array.isArray(order)&&order.length===packs[pack].titles.length&&new Set(order).size===order.length&&
      order.every(i=>Number.isInteger(i)&&i>=0&&i<order.length))apply(saved)
  } catch {}
  if(!config)shuffle()
  function render(){
    const {name,pack}=config
    const {projects}=packs[pack]
    $('#username').textContent=name
    $('#username').title=name
    $('#account .avatar').textContent=name.replace(/[^A-Z]/g,'').slice(0,2)
    for(const el of document.querySelectorAll('[data-project]')){
      el.textContent=projects[Number(el.dataset.project)]||projects[0]
    }
    const root=document.documentElement
    ;['first','second','third'].forEach((key,i)=>root.style.setProperty('--project-'+key,JSON.stringify(projects[i])))
  }
  function open(repaint){
    const introduction=el('div','profile-intro')
    introduction.append(el('b','',config.name),el('span','demo-plan','GPT Pro 500'))
    const items=packs.map((pack,i)=>{
      const item=row(pack.name,()=>{dismiss();shuffle(i);repaint()},config.pack===i?'✓':'',config.pack===i?'selected':'')
      item.dataset.pack=i
      item.firstChild.append(el('small','',pack.projects.join('  /  ')))
      return item
    })
    const choices=el('div','profile-options')
    choices.append(...items)
    const actions=el('div','actions')
    const change=el('button','','仅换昵称')
    change.onclick=()=>{
      const next=alias()
      apply({...config,name:next===config.name?alias():next})
      repaint()
      introduction.firstChild.textContent=config.name
    }
    const random=el('button','primary','随机换一组')
    random.onclick=()=>{dismiss();shuffle();repaint()}
    actions.append(change,random)
    dialog('会话示例',introduction,el('p','','选择一组示例，随机生成昵称和会话顺序。书架和阅读进度保持不变。'),choices,actions)
  }
  return {shuffle,render,open,index:i=>config.order[i]}
}
