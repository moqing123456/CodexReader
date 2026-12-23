import {el,row,dialog,field,modal} from './ui.js'
import {importBook} from './books.js'
import './online.css'

const providers=[['classics','四大名著'],['gutenberg','古登堡计划']]
const cache=new Map(), loading=new Map(), importing=new Map()
async function entries(key,refresh) {
  if(loading.has(key))return loading.get(key)
  const old=cache.get(key)
  if(!refresh && old && Date.now()-old.time<1800000)return old
  const job=window.desktop.catalog(key).then(data=>{
    if(!data.items?.length)throw Error('目录暂时不可用，请检查网络。')
    const result={...data,time:Date.now()}
    if(!data.fallback)cache.set(key,result)
    return result
  }).finally(()=>loading.delete(key))
  loading.set(key,job)
  return job
}

export function online({getBooks,onAdded}) {
  let key=providers.some(([k])=>k===localStorage.provider)?localStorage.provider:'classics'
  const box=el('div','sources'),tabs=el('div','source-tabs')
  const search=field('按书名或作者搜索')
  const refresh=el('button','refresh','刷新目录')
  const status=el('div','source-note')
  const list=el('div','results')
  const visible=()=>modal.open&&box.isConnected
  const error=s=>{status.textContent=s;status.classList.add('warn')}
  let rows=[],token=0
  const identity=b=>'remote:'+key+':'+b.id
  async function select(b){
    const id=identity(b),provider=key
    if(importing.has(id))return
    if(getBooks().some(book=>book.id===id))return onAdded(id,visible())
    const job=window.desktop.download(provider,b.id).then(result=>{
      if(!result.text)throw Error('未收到正文')
      return importBook(new File([result.text],b.title+'.txt',{type:'text/plain'}),{sourceId:id,title:b.title})
    })
    importing.set(id,job)
    draw()
    try{
      const book=await job
      await onAdded(book.id,visible()&&provider===key)
    }catch{
      if(visible()&&provider===key)error('未能下载《'+b.title+'》，请重试或切换书源。')
    }finally{
      importing.delete(id)
      if(visible())draw()
    }
  }
  function draw(){
    const query=search.value.trim().toLowerCase()
    const matched=rows.filter(b=>(b.title+' '+b.author).toLowerCase().includes(query))
    const items=document.createDocumentFragment()
    const present=new Set(getBooks().map(b=>b.id))
    for(const b of matched){
      const id=identity(b)
      const button=row(b.title,()=>select(b),importing.has(id)?'下载中…':present.has(id)?'继续阅读':'加入并阅读')
      button.disabled=importing.has(id)
      button.title=b.title+' · '+(b.author||b.source)
      button.firstChild.append(el('span','byline',b.author||b.source))
      items.append(button)
    }
    list.replaceChildren(items)
  }
  async function load(force=false){
    const epoch=++token
    rows=[]
    status.classList.remove('warn')
    tabs.querySelectorAll('[data-provider]').forEach(t=>t.classList.toggle('selected',t.dataset.provider===key))
    list.hidden=true
    status.textContent='正在获取书目…'
    refresh.disabled=true
    try{
      const data=await entries(key,force)
      if(epoch!==token||!visible())return
      rows=data.items
      status.textContent=(data.fallback?'当前显示精选书目 · ':'')+rows.length+' 部作品 · 选中后下载到本地书架'
      if(data.fallback&&key==='gutenberg') watchCatalog(epoch)
    }catch{
      if(epoch!==token||!visible())return
      rows=cache.get(key)?.items||[]
      error(rows.length?'网络不可用，显示上次获取的目录。':'无法获取目录，请检查网络后重试。')
    }finally{
      if(epoch===token&&visible()){
        refresh.disabled=false
        list.hidden=!rows.length
        draw()
        list.scrollTop=0
      }
    }
  }
  async function watchCatalog(epoch){
    for(let n=0;n<45;n++){
      await new Promise(resolve=>setTimeout(resolve,4000))
      if(!visible()||epoch!==token)return
      try{
        const data=await entries('gutenberg',false)
        if(!visible()||epoch!==token)return
        if(!data.fallback){
          rows=data.items
          status.textContent=rows.length+' 部作品 · 选中后下载到本地书架'
          draw()
          return
        }
      }catch{return}
    }
  }
  for(const [id,name] of providers){
    const tab=el('button','',name)
    tab.dataset.provider=id
    tab.onclick=()=>{localStorage.provider=key=id;search.value='';load()}
    tabs.append(tab)
  }
  tabs.append(refresh)
  refresh.onclick=()=>load(true)
  search.oninput=()=>{draw();list.scrollTop=0}
  search.onkeydown=e=>{
    if(!e.isComposing&&e.key==='Enter')list.querySelector('button')?.click()
  }
  box.append(tabs,search,status,list)
  dialog('在线书源',box)
  load()
}
