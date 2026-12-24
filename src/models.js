import './models.css'
import { icon } from './icons.js'

// Only static display names and inline artwork are used in this picker.
const models = [
  ['gpt-6.3-ultra', 'GPT-6.3 Ultra', 'ultra', '模拟'],
  ['gpt-6.2-soul', 'GPT-6.2 Soul', 'soul', '模拟'],
  ['gpt-6.3-astra', 'GPT-6.3 Astra', 'openai', 'OpenAI'],
  ['gpt-6.2-sol', 'GPT-6.2 Sol', 'openai', 'OpenAI'],
  ['claude-opus-5.6', 'Claude Opus 5.6', 'claude', 'Anthropic'],
  ['claude-sonnet-5.6', 'Claude Sonnet 5.6', 'claude', 'Anthropic'],
  ['claude-haiku-5.5', 'Claude Haiku 5.5', 'claude', 'Anthropic'],
  ['claude-fable-5.2', 'Claude Fable 5.2', 'claude', 'Anthropic'],
  ['gemini-4-carbon', 'Gemini 4 Carbon', 'gemini', 'Google'],
  ['kimi-k3.2-flash', 'Kimi K3.2 Flash', 'kimi', 'Moonshot'],
  ['kimi-k3.1-pro', 'Kimi K3.1 Pro', 'kimi', 'Moonshot'],
  ['kimi-k3.1-pro-highspeed', 'Kimi K3.1 Pro Highspeed', 'kimi', 'Moonshot'],
  ['glm-5.4', 'GLM-5.4', 'glm', 'Z.ai'],
  ['glm-5.3', 'GLM-5.3', 'glm', 'Z.ai'],
  ['glm-5.3-flash', 'GLM-5.3-Flash', 'glm', 'Z.ai'],
  ['deepseek-v4.1-flash-1214', 'DeepSeek-V4.1-Flash-1214', 'deepseek', 'DeepSeek'],
  ['qwen4-max', 'Qwen4-Max', 'qwen', 'Qwen'],
  ['grok-4.7', 'Grok 4.7', 'grok', 'Grok'],
]
const specialized = [
  ['hy4','Hy4','hy','腾讯混元'],
  ['hy4-flash','Hy4 Flash','hy','腾讯混元'],
  ['minimax-m4','MiniMax M4','mini','MiniMax'],
  ['doubao-auto','自动','doubao','豆包工作'],
  ['doubao-seed-2.1','Seed 2.1','doubao','豆包'],
  ['doubao-seedream-5','Seedream 5.0','doubao','图像'],
  ['doubao-seedance-2.5','Seedance 2.5','doubao','视频'],
  ['deepseek-v4.1-flash','DeepSeek-V4.1-Flash','deepseek','DeepSeek'],
  ['deepseek-v4-pro','DeepSeek-V4-Pro','deepseek','DeepSeek'],
  ['deepseek-v4-flash','DeepSeek-V4-Flash','deepseek','DeepSeek'],
  ['qoder-auto','Auto','qoder','智能路由'],
  ['qoder-fast','Fast','fast','快速'],
  ['qoder-efficient','Efficient','qoder','经济'],
  ['trae-auto','Auto','trae','智能选择'],
  ['seed-code','Seed-Code','doubao','Seed'],
  ['seed-2.1-pro','Seed-2.1-Pro','doubao','Seed'],
]
const byId = new Map([...models, ...specialized].map(item=>[item[0],item]))
// Keep the simulator's custom names in Codex. OpenCode can display multiple providers.
const catalogs = {
  codex: { prefix: 'gpt-', plan: 'GPT Pro 500', badge: 'openai', preferred: 'gpt-6.3-ultra' },
  zcode: { prefix: 'glm-', plan: 'GLM Coding Plan Pro', badge: 'glm', preferred: 'glm-5.4' },
  kimi: { prefix: 'kimi-', plan: 'Kimi Pro', badge: 'kimi', preferred: 'kimi-k3.1-pro' },
  opencode: { plan: 'OpenCode Go', badge: 'opencode', preferred: 'claude-opus-5.6' },
  claude: { prefix: 'claude-', plan: 'Claude Max', badge: 'claude', preferred: 'claude-opus-5.6' },
  workbuddy: { plan:'WorkBuddy 旗舰版', badge:'hy', preferred:'hy4',
    ids:['hy4','hy4-flash','deepseek-v4.1-flash','kimi-k3.2-flash','minimax-m4','qwen4-max','glm-5.4'],
    labels:['快速','均衡','极致'], defaultMode:1 },
  doubao: { prefix:'doubao-', plan:'豆包高级套餐', badge:'doubao', preferred:'doubao-auto' },
  harness: { plan:'DeepSeek 预览版', badge:'deepseek', preferred:'deepseek-v4.1-flash',
    ids:['deepseek-v4.1-flash','deepseek-v4-pro','deepseek-v4-flash'], labels:['快速','High','无限模式'], defaultMode:1 },
  qoder: { plan:'Qoder Pro', badge:'qoder', preferred:'qoder-efficient',
    ids:['qoder-auto','qoder-fast','qoder-efficient','qwen4-max','deepseek-v4-pro','deepseek-v4-flash'] },
  trae: { plan:'TRAE Pro', badge:'trae', preferred:'trae-auto',
    ids:['trae-auto','seed-code','seed-2.1-pro','glm-5.3','deepseek-v4-pro','kimi-k3.1-pro','qwen4-max'] },
}
const modes = [
  ['fast', '高速模式', 'fast'],
  ['ultra', 'Ultra', 'diamond'],
  ['unlimited', '无限模式', 'infinity'],
]

const radial = (n, path) => Array.from({ length: n }, (_, i) =>
  `<path transform="rotate(${i * 360 / n} 12 12)" d="${path}"/>`).join('')
const marks = {
  hy: '<path d="M4 10a6 6 0 0 1 9-6l6 4a6 6 0 0 1-4 11L5 14a4 4 0 0 1 5-7l9 5M5 12l7 4M3 12a6 6 0 0 0 8 8"/>',
  mini: '<path d="M2 15V9l5 6 5-9 5 9 5-6v6M6 18h12"/>',
  doubao: '<path fill="currentColor" stroke="none" d="M4 4q8-5 15 1c6 5 2 16-6 16l-9 1 2-4Q-1 11 4 4Z"/><path d="m6 12 4-3 3 5 5-4" stroke="white"/>',
  qoder: '<path stroke-width="3" d="M20 20h-8a8.5 8.5 0 1 1 6-2.4L14 14"/>',
  trae: '<path d="M3 6h18v13H3zM7 10v4m10-4v4M12 6V3M1 11v4m22-4v4" stroke-width="2.4"/>',
  ultra: '<path d="M3 7 8 12 12 4 16 12 21 7 18 17H6ZM7 20H17"/>',
  soul: '<path d="M12 2C2 2-2 17 9 21c5 2 11-1 13-8A8 8 0 0 1 12 2Z"/><path d="M18 2v6m-3-3h6"/>',
  openai: radial(6, 'M8.6 10V6a4.5 4.5 0 0 1 8.3-1.6L20 9.6M8.6 10l3.4-2'),
  opencode: '<path fill="currentColor" fill-rule="evenodd" stroke="none" d="M3 2h18v20H3zM7 6v12h10V6z"/><path fill="currentColor" opacity=".4" stroke="none" d="M7 6h10v6H7z"/>',
  claude: radial(12, 'M12 12 11 2'),
  gemini: '<path fill="currentColor" stroke="none" d="M12 0C13 7 17 11 24 12 17 13 13 17 12 24 11 17 7 13 0 12 7 11 11 7 12 0"/>',
  kimi: '<path stroke-width="3.5" d="M5 4v16m14-13L6 15m6-4 7 9"/><circle cx="19" cy="3" r="1" fill="currentColor"/>',
  glm: '<path stroke-width="2.6" d="M3 5h13L3 19h13M10 19 22 5"/>',
  deepseek: '<path d="M2 11C4 20 18 24 20 11l3-3-4 1-2-4-1 5C12 5 6 7 2 11Z"/><path d="M8 15c2 2 6 1 7-1M6 11h.3"/>',
  qwen: radial(3, 'M12 12 5 5h9l5 5-4 4'),
  grok: '<path d="M4 16A9 9 0 0 1 16 4M8 20A9 9 0 0 0 20 8M2 22 22 2 14 13l-2-1"/>',
  fast: '<path fill="currentColor" d="M14.5 2 4 14h7l-1.5 8L20 9.5h-7Z"/>',
  diamond: '<path d="M2 9 7 3h10l5 6-10 12L2 9Zm0 0h20M12 3 8 9l4 12 4-12Z"/>',
  infinity: '<path stroke-width="2.5" d="M12 12C8 6 2 5 2 12s6 6 10 0 10-7 10 0-6 6-10 0Z"/>',
  check: '<path d="m5 12 5 5 9-10" stroke-width="2.5"/>',
}
function mark(name) {
  return `<svg class="mp-mark mp-${name}" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${marks[name]}</svg>`
}

export function initModels() {
  const trigger = document.querySelector('#model')
  const skin = () => document.documentElement.dataset.skin || localStorage.skin || 'codex'
  let currentCatalog, choices, displayModes
  const picker = document.createElement('div')
  picker.id = 'modelPicker'
  picker.popover = 'manual'
  picker.setAttribute('role', 'dialog')
  picker.setAttribute('aria-label', '模型与模式')
  picker.innerHTML = `
    <header>选择模型<button type="button" aria-label="关闭" class="mp-close">${icon('close')}</button></header>
    <div class="mp-list" role="group" aria-label="模型"></div>
    <div class="mp-modes" role="group" aria-label="模式"></div>
    <footer><span class="mp-plan"></span><small>本地演示 · 不调用模型</small></footer>`
  document.body.append(picker)
  trigger.setAttribute('aria-haspopup', 'dialog')
  trigger.setAttribute('aria-controls', picker.id)
  trigger.setAttribute('aria-expanded', 'false')
  const isOpen = () => picker.matches(':popover-open')

  function refresh() {
    const name = skin()
    const catalog = catalogs[name] || catalogs.codex
    if (currentCatalog !== catalog) {
      currentCatalog = catalog
      choices = catalog.ids ? catalog.ids.map(id=>byId.get(id)) :
        catalog.prefix ? [...byId.values()].filter(([id])=>id.startsWith(catalog.prefix)) :
        models.filter(([,,,provider])=>provider!=='模拟')
      displayModes = modes.map(([id,label,logo],i)=>[id,catalog.labels?.[i]??label,logo])
      picker.querySelector('.mp-modes').innerHTML = displayModes.map(([id, label, logo]) =>
        `<button type="button" data-mode="${id}">${mark(logo)}${label}</button>`).join('')
      picker.querySelector('.mp-list').innerHTML = choices.map(([id, title, logo, provider]) =>
        `<button type="button" data-model="${id}" aria-label="${title}">
          ${mark(logo)}<span>${title}</span><small${provider === '模拟' ? ' class="mp-demo"' : ''}>${provider}</small>${mark('check')}
        </button>`).join('')
      picker.querySelector('.mp-plan').innerHTML = mark(catalog.badge) + catalog.plan
    }
    const model = choices.find(([id]) => id === localStorage['previewModel:' + name])
      || choices.find(([id]) => id === catalog.preferred) || choices[0]
    const mode = displayModes.find(([id]) => id === localStorage['previewMode:' + name]) || displayModes[catalog.defaultMode??0]
    trigger.dataset.preview = model[0]
    trigger.title = model[1] + ' · ' + mode[1]
    trigger.setAttribute('aria-label', '选择模型，' + trigger.title)
    trigger.innerHTML = `${mark(model[2])}<strong>${model[1]}</strong>${mark(mode[2])}<em>${mode[1]}</em>${icon('down')}`
    for (const button of picker.querySelectorAll('[data-model], [data-mode]')) {
      button.setAttribute('aria-pressed', String(button.dataset.model === model[0] || button.dataset.mode === mode[0]))
    }
  }

  function close() {
    if (isOpen()) picker.hidePopover()
    trigger.setAttribute('aria-expanded', 'false')
  }

  function open(anchor = trigger) {
    if (isOpen()) return close()
    const bounds = anchor.getBoundingClientRect()
    picker.style.maxHeight = Math.max(180, bounds.top - 18) + 'px'
    picker.showPopover()
    picker.style.left = Math.max(8, Math.min(innerWidth - picker.offsetWidth - 8, bounds.right - picker.offsetWidth)) + 'px'
    picker.style.top = Math.max(8, bounds.top - picker.offsetHeight - 7) + 'px'
    trigger.setAttribute('aria-expanded', 'true')
    const selected = picker.querySelector('[data-model][aria-pressed="true"]')
    selected.focus({ preventScroll: true })
    selected.scrollIntoView({ block: 'nearest' })
  }

  picker.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button) return
    if (button.dataset.mode) {
      localStorage['previewMode:' + skin()] = button.dataset.mode
      refresh()
      return
    }
    if (button.dataset.model) {
      localStorage['previewModel:' + skin()] = button.dataset.model
      refresh()
    }
    close()
    trigger.focus({ preventScroll: true })
  })
  document.addEventListener('pointerdown', event => {
    if (isOpen() && !picker.contains(event.target) && !trigger.contains(event.target)) close()
  }, true)
  window.addEventListener('keydown', event => {
    if (!isOpen()) return
    if (event.key === 'F8' || event.key === 'F1' || event.ctrlKey || event.metaKey) return close()
    if (event.key === 'Escape') {
      close()
      trigger.focus({ preventScroll: true })
    } else if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.key)) {
      const selector = event.key === 'Tab' ? 'button' : event.key === 'ArrowLeft' || event.key === 'ArrowRight' ? '[data-mode]' : '[data-model]'
      const items = [...picker.querySelectorAll(selector)]
      const index = items.indexOf(document.activeElement)
      const delta = event.key === 'ArrowUp' || event.key === 'ArrowLeft' || event.shiftKey ? -1 : 1
      const active = items.find(item => item.getAttribute('aria-pressed') === 'true')
      const next = index < 0 ? active : items[(index + delta + items.length) % items.length]
      next.focus()
    } else return
    event.preventDefault()
    event.stopPropagation()
  }, true)
  window.addEventListener('blur', close)
  window.addEventListener('resize', close)
  refresh()
  return { open, refresh, close }
}
