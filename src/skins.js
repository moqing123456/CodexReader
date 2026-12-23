import { $, popup } from './ui.js'
import './skins.css'
import {mountZcode} from './zcode.js'
import {mountKimi} from './kimi.js'
import {mountOpenCode} from './opencode.js'
import {mountClaude} from './claude.js'

const variants=[
  ['codex','Codex',()=>null],
  ['zcode','ZCode',mountZcode],
  ['kimi','Kimi Code',mountKimi],
  ['opencode','OpenCode',mountOpenCode],
  ['claude','Claude Code',mountClaude]
]
export function initSkins(onChange,tools){
  let cleanup
  function activate(variant,notify=true){
    const [key,name,mount]=variant
    const html=document.documentElement
    if(html.dataset.skin===key)return
    cleanup?.()
    html.dataset.skin=key
    localStorage.skin=key
    $('#switchStyle span').textContent=name
    $('#brand button span').textContent=name
    cleanup=mount()
    const input=$('#input')
    input.setAttribute('aria-label',input.placeholder)
    document.title=name
    if(notify)onChange()
  }
  activate(variants.find(v=>v[0]===localStorage.skin)||variants[0],false)
  return {
    update:state=>cleanup?.update?.(state),
    menu:anchor=>popup(anchor,[...variants.map((v,index)=>[
      v[1],()=>activate(v),(localStorage.skin===v[0]?'✓   ':'')+'Ctrl+'+(index+1)
    ]),...tools()]),
    shortcut(key){
      const v=variants[Number(key)-1]
      if(!v)return false
      activate(v)
      return true
    }
  }
}
