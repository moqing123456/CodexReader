import { $, popup } from './ui.js'
import './skins.css'
import {mountZcode} from './zcode.js'
import {mountKimi} from './kimi.js'
import {mountOpenCode} from './opencode.js'
import {mountClaude} from './claude.js'
import {mountWorkBuddy} from './workbuddy.js'
import {mountDoubao} from './doubao.js'
import {mountHarness} from './harness.js'
import {mountQoder} from './qoder.js'
import {mountTrae} from './trae.js'

const variants=[
  ['codex','Codex',()=>null],
  ['zcode','ZCode',mountZcode],
  ['kimi','Kimi Code',mountKimi],
  ['opencode','OpenCode',mountOpenCode],
  ['claude','Claude Code',mountClaude],
  ['workbuddy','WorkBuddy',mountWorkBuddy],
  ['doubao','豆包工作',mountDoubao],
  ['harness','DeepSeek Harness',mountHarness],
  ['qoder','Qoder',mountQoder],
  ['trae','TRAE',mountTrae]
]
const binding = i => i===9 ? 'Ctrl+Alt+0' : 'Ctrl+'+(i+1)
export function initSkins(onChange,tools){
  let cleanup
  function activate(variant,notify=true){
    const [key,name,mount]=variant
    const html=document.documentElement
    if(html.dataset.skin===key)return
    cleanup?.()
    html.dataset.skin=key
    html.classList.toggle('light',localStorage.theme==='light'||(!localStorage.theme && key==='qoder'))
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
      v[1],()=>activate(v),binding(index),localStorage.skin===v[0]?'skin-choice selected':'skin-choice'
    ]),...tools()],'skin-menu'),
    help:variants.map((v,i)=>[(i?'切换到 ':'切回 ')+v[1],binding(i)]),
    shortcut(key){
      const v=variants[key==='0'?9:Number(key)-1]
      if(!v)return false
      activate(v)
      return true
    }
  }
}
