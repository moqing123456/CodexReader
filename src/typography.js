import './typography.css'
import { dialog, dismiss, el } from './ui.js'

// Place each Chinese family first so Latin letters in the shell's stack
// cannot silently override the font selected for the response.
const families = new Map([
  ['default', ['跟随界面', 'inherit']],
  ['yahei', ['微软雅黑', '"Microsoft YaHei", "微软雅黑", sans-serif']],
  ['song', ['宋体', 'SimSun, "宋体", "Noto Serif SC", serif']],
  ['kai', ['楷体', 'KaiTi, "楷体", STKaiti, serif']],
  ['fang', ['仿宋', 'FangSong, "仿宋", STFangsong, serif']],
  ['hei', ['黑体', 'SimHei, "黑体", "Noto Sans SC", sans-serif']],
])
const defaults = { family: 'default', size: 14, leading: 1.643 }
const clamp = (n, min, max) => Math.max(min, Math.min(n, max))

function range(label, min, max, step, update) {
  const group = el('div', 'typo-range')
  const title = el('label', '', label)
  const output = el('output')
  const input = el('input')
  input.id = step === 1 ? 'typo-size' : 'typo-leading'
  title.htmlFor = input.id
  Object.assign(input, { type: 'range', min, max, step })
  input.oninput = () => update(input.valueAsNumber)
  function stepper(symbol, delta) {
    const button = el('button', '', symbol)
    button.ariaLabel = (delta > 0 ? '增大' : '减小') + label
    button.onclick = () => {
      input.stepUp(delta)
      input.oninput()
    }
    return button
  }
  const minus = stepper('−', -1), plus = stepper('+', 1)
  group.append(title, minus, input, plus, output)
  return { group, sync(value, display) {
    input.value = value
    input.setAttribute('aria-valuetext', display)
    output.value = display
    minus.disabled = input.valueAsNumber <= min
    plus.disabled = input.valueAsNumber >= max
  }}
}

export function initTypography(onChange) {
  let state = {
    family: families.has(localStorage.readerFont) ? localStorage.readerFont : defaults.family,
    size: clamp(Math.round(Number(localStorage.font)) || defaults.size, 12, 24),
    leading: clamp(Number(localStorage.readerLeading) || defaults.leading, 1.2, 2.4)
  }

  const panel = el('div', 'typo')
  const fonts = el('div', 'typo-fonts')
  fonts.setAttribute('role', 'group')
  fonts.ariaLabel = '字体'
  for (const [id, [label, stack]] of families) {
    const button = el('button', '', label)
    button.style.fontFamily = stack
    button.value = id
    button.onclick = () => change({ family: id })
    fonts.append(button)
  }
  const size = range('字号', 12, 24, 1, size => change({ size }))
  const leading = range('行距', 1.2, 2.4, 0.01, leading => change({ leading }))
  const preview = el('div', 'typo-preview', '雨停了，窗外的树叶还在滴水。楼下传来一声清脆的车铃，接着，整条街又安静了下来。')
  preview.ariaLabel = '排版预览'
  const actions = el('div', 'actions')
  const restore = el('button', '', '恢复默认')
  const done = el('button', 'primary', '完成')
  restore.onclick = () => change(defaults)
  done.onclick = dismiss
  actions.append(restore, done)
  panel.append(fonts, size.group, leading.group, preview, actions)

  function apply() {
    const style = document.documentElement.style
    style.setProperty('--font-size', state.size + 'px')
    style.setProperty('--reader-leading', state.leading)
    if (state.family === 'default') style.removeProperty('--reader-font')
    else style.setProperty('--reader-font', families.get(state.family)[1])
    for (const button of fonts.children) {
      button.setAttribute('aria-pressed', button.value === state.family)
    }
    size.sync(state.size, state.size + ' px')
    leading.sync(state.leading, state.leading.toFixed(2) + ' 倍')
  }
  function change(values) {
    state = { ...state, ...values }
    localStorage.font = state.size
    localStorage.readerFont = state.family
    localStorage.readerLeading = state.leading
    apply()
    onChange?.()
  }
  apply()
  return {
    open: () => dialog('阅读排版', panel),
    adjust: delta => change({ size: clamp(state.size + delta, 12, 24) }),
    reset: () => change({ size: defaults.size }),
  }
}
