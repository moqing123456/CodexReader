import './cover.css'

const paths = {
  tools: 'M10 6.5A3.5 3.5 0 1 1 6.5 3 3.5 3.5 0 0 1 10 6.5ZM21 17.5A3.5 3.5 0 1 1 17.5 14 3.5 3.5 0 0 1 21 17.5ZM20 4a3.5 3.5 0 0 1 0 5l-11 11a3.54 3.54 0 0 1-5-5L15 4a3.5 3.5 0 0 1 5 0Z',
  arrow: 'M9 6l6 6-6 6',
  copy: 'M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2',
  check: 'M4 12l5 5L20 6',
  terminal: 'M4 5l7 7-7 7m9 0h7'
}

function icon(name, size = 16) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d="${paths[name]}"/></svg>`
}

// The fixtures below are independent of local projects, profiles and books.
// Commands and their progress are presentation only.
function task(title, prompt, intro, explanation, code, next) {
  return { title, prompt, intro, explanation, code, next }
}

function pack(name, projects, tasks) {
  const threads = tasks.map((entry, index) => {
    const symbol = entry.code.match(/function (\w+)/)[1]
    const dir = projects[Math.floor(index / 3)] + '/src'
    const commands = ['rg -n "' + symbol + '" ' + dir]
    if (index % 2 === 0) commands.push('Get-Content ' + dir + '/' + symbol + '.ts')
    commands.push('pnpm vitest run ' + dir + '/' + symbol + '.test.ts')
    return { ...entry, commands, status: '正在检查 ' + symbol + ' 的调用位置' }
  })
  return { name, projects, titles: tasks.map(t => t.title), threads }
}

export const packs = [
  pack('创意工具', ['InkQuarry', 'SwatchGrove', 'FrameNest'], [
    task('修正画布缩放中心',
      '滚轮缩放时，能让光标下的点一直停在原地吗？',
      '我先看一下缩放前后的坐标换算。现在只改了比例，画面会跟着左上角移动。',
      '先求出光标对应的画布坐标，再按新比例反推平移量。这样即使画布已经拖动过，缩放中心也不会漂移。',
      `function zoomAt(view: View, point: Point, factor: number) {
  const scale = Math.min(8, Math.max(0.1, view.scale * factor))
  const x = (point.x - view.x) / view.scale
  const y = (point.y - view.y) / view.scale
  return { scale, x: point.x - x * scale, y: point.y - y * scale }
}`,
      '我会分别在中心和四角连续放大、缩小，再核对光标下方的坐标。'),
    task('给笔刷加压力曲线',
      '手写笔轻轻落下的时候线条太粗，鼠标绘制希望保持原样。',
      '我先把手写笔和鼠标的输入分开。鼠标的压力值通常固定，用它计算笔宽没有意义。',
      '把笔压归一化到 0 到 1，然后用平方曲线控制笔宽。最细处保留基础宽度的十分之一，避免落笔时断线。',
      `function brushWidth(event: PointerEvent, size: number) {
  if (event.pointerType !== 'pen') return size
  const pressure = Math.min(1, Math.max(0, event.pressure))
  return size * (0.1 + 0.9 * pressure ** 2)
}`,
      '接着对比轻触、正常书写和重压三种笔迹，再检查鼠标画出的直线。'),
    task('合并拖动产生的撤销记录',
      '拖动一个图层后，要按很多次撤销才能回到原位。',
      '指针移动一次就会触发一次更新。预览需要跟手，历史记录可以等到松开时再写入。',
      '把起点和终点作为一次操作保留。拖回原位或者只点了一下时直接退出，避免挤占撤销栈。',
      `function commitMove(id: string, from: Point, to: Point) {
  if (from.x === to.x && from.y === to.y) return
  historyStack.push({
    undo: () => moveLayer(id, from),
    redo: () => moveLayer(id, to)
  })
}`,
      '我会补上取消拖动的用例，确认按 Escape 也能恢复起点。'),
    task('调色板按色相排序',
      '给调色板加个按色相排序的选项，灰色都放到最后。',
      '无彩色的色相值通常也会记成零，直接排序就会和红色混在一起。',
      '优先把饱和度为零的色块分到最后，再比较色相和亮度。排序在副本上完成，便于随时切回原始顺序。',
      `function sortPalette(colors: HSL[]) {
  return colors.toSorted((a, b) => {
    const group = Number(!a.s) - Number(!b.s)
    if (group) return group
    return (a.s ? a.h - b.h : 0) || a.l - b.l
  })
}`,
      '再试一下纯灰色和相同色相的渐变色，检查排序是否稳定。'),
    task('支持三位十六进制色值',
      '输入 #abc 时也想看到对应的完整颜色。',
      '我会先统一处理空白和大小写，再把短写形式转换为六位色值。',
      '输入不完整时返回空值，让编辑框继续接受键盘输入。预览可以沿用上一次有效颜色。',
      `function parseHex(raw: string) {
  const hex = raw.trim().replace(/^#/, '').toLowerCase()
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(hex)) return null
  const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex
  return '#' + full
}`,
      '我会补测带空格的小写色值、大小写混输和无效字符。'),
    task('调整渐变色标的位置',
      '在两个渐变节点中间双击，插入一个新节点，原来的节点不要动。',
      '我先沿用预览条的相对坐标，避免窗口宽度变化后插入位置偏移。',
      '用新数组保存色标，并在插入后按位置排序。相同位置允许有两个色标，方便做硬边渐变。',
      `function insertStop(stops: ColorStop[], x: number, color: string) {
  const position = Math.min(1, Math.max(0, x))
  const stop = { position, color }
  return [...stops, stop].sort((a, b) => a.position - b.position)
}`,
      '下一步检查两端边界和重叠色标的选中顺序。'),
    task('让裁剪框保持原始比例',
      '裁剪图片时按住 Shift，希望能锁定原图的宽高比。',
      '我先看从右下角拖动的情况，固定左上角后只需要计算新的尺寸。',
      '按原图比例计算候选宽度，再从水平和垂直两个约束里选更小的一个。这样裁剪框会留在拖动范围内。',
      `function fitCrop(width: number, height: number, ratio: number) {
  const w = Math.min(width, height * ratio)
  return {
    width: w,
    height: w / ratio
  }
}`,
      '我会用横图、竖图和正方形三种素材检查四个方向的拖动。'),
    task('预览时间轴吸附到整帧',
      '时间轴慢慢拖动的时候，游标偶尔会停在两帧中间。',
      '我先把吸附逻辑放进时间换算函数，让拖动和方向键共用同一套规则。',
      '以帧号作为中间值，先四舍五入再限制到有效区间。最后一帧的索引比总帧数少一。',
      `function snapFrame(seconds: number, fps: number, count: number) {
  if (count < 1 || fps <= 0) return 0
  const frame = Math.round(seconds * fps)
  return Math.max(0, Math.min(count - 1, frame)) / fps
}`,
      '我会再验证非整数帧率，重点检查最后一帧能否准确停住。')
  ]),
  pack('影音播放', ['LoopFinch', 'CaptionCove', 'WaveOrchard'], [
    task('修复随机播放连续重复',
      '随机播放时总有机会连续播两次同一首歌，能跳过当前曲目吗？',
      '我先核对队列的索引规则。只有一首时继续播放，空队列则返回空索引。',
      '先在少一个位置的范围里抽取索引。遇到当前曲目或更靠后的位置就向后移一位，这样不用反复重试。',
      `function randomNext(count: number, current: number) {
  if (count < 2) return count - 1
  if (current < 0 || current >= count) return Math.floor(Math.random() * count)
  const pick = Math.floor(Math.random() * (count - 1))
  return pick >= current ? pick + 1 : pick
}`,
      '接下来固定随机数的上下界，验证首曲和末曲都不会选中自己。'),
    task('播放列表拖动排序',
      '在队列里调整歌曲顺序，正在播放的那首不要被打断。',
      '我先把播放状态和行号分离，用曲目实例的标识来追踪当前播放项。',
      '拖动时只更新队列顺序，不重新创建播放器。相同歌曲出现多次也能保留各自的位置。',
      `function reorder(queue: Track[], from: number, to: number) {
  if (!queue[from] || from === to) return queue
  const copy = queue.slice()
  const [track] = copy.splice(from, 1)
  copy.splice(to, 0, track)
  return copy
}`,
      '我会检查把当前曲目移到第一行之后，再按下一首是否符合新顺序。'),
    task('给暂停动作加淡出',
      '暂停声音太突然了，想留一小段淡出。',
      '我先检查音量控制节点，避免淡出过程改写音量滑杆保存的值。',
      '把过渡安排到音频时钟上，先保留当前增益，再用 120 毫秒线性降到零。暂停事件可以在过渡结束后触发。',
      `function fadeOut(gain: AudioParam, now: number) {
  const end = now + 0.12
  gain.cancelAndHoldAtTime(now)
  gain.linearRampToValueAtTime(0, end)
  return end
}`,
      '还要检查快速恢复播放时，之前挂起的暂停事件是否已经取消。'),
    task('同步双语字幕偏移量',
      '字幕整体慢了半秒，调整偏移时要让两行一起移动。',
      '我会在查询当前字幕之前修正播放时间，这样两条字幕轨可以共享一个偏移量。',
      '正值表示延后显示，负值表示提前。用左闭右开的区间匹配，避免两句在同一时间点同时出现。',
      `function activeCue(cues: Cue[], time: number, offset: number) {
  const at = time - offset
  return cues.find(cue => cue.start <= at && at < cue.end)
}`,
      '下一步验证从视频开头拖到字幕交界处，确保上下两行保持同步。'),
    task('转换字幕时间格式',
      '导出的字幕时间偶尔显示 60 秒，帮我查一下进位。',
      '可能是先拆分分秒再做了四舍五入。我会把舍入提前到计算总毫秒数的步骤。',
      '使用整数毫秒拆出小时、分钟、秒和小数部分。这样超过一分钟时会自然进位。',
      `function cueTime(seconds: number) {
  const ms = Math.max(0, Math.round(seconds * 1000))
  const parts = [Math.floor(ms / 3600000),
    Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60]
  const time = parts.map(n => String(n).padStart(2, '0')).join(':')
  return time + ',' + String(ms % 1000).padStart(3, '0')
}`,
      '我会补上跨分钟、跨小时和不足一秒的导出样例。'),
    task('按关键词定位字幕',
      '输入一段台词，点搜索结果就跳到这一句。',
      '我先沿用字幕时间轴的原始起点，搜索只生成匹配结果的引用。',
      '关键词和原句都转成小写比较，保留原始文案和时间。展示层可以直接用匹配项的起始时间定位。',
      `function findLines(lines: Cue[], query: string) {
  const term = query.trim().toLowerCase()
  if (!term) return []
  return lines.filter(line => line.text.toLowerCase().includes(term))
}`,
      '接下来检查重复台词和中英文混输的情况。'),
    task('保留波形中的短促峰值',
      '缩小波形预览后，一些很短的鼓点消失了。',
      '当前缩放每隔一段取一个样本，落在两个采样点之间的峰值有可能被跳过。',
      '为每个像素对应的区间保留最大振幅。这样即使瞬间峰值只持续一个采样点，也能在预览里看到。',
      `function peak(samples: Float32Array, from: number, to: number) {
  let value = 0
  for (let i = from; i < to; i++) {
    value = Math.max(value, Math.abs(samples[i]))
  }
  return value
}`,
      '我会用静音片段和单点脉冲检查预览高度。'),
    task('调整循环播放区间',
      '拖动循环区间的左端点超过右端点时，播放器就卡住了。',
      '我先统一处理两端的顺序，再限制循环范围，避免出现负时长。',
      '端点相同时先停用循环。只有有效区间才会写回播放器，拖动方向不影响最终范围。',
      `function loopRange(a: number, b: number, duration: number) {
  const start = Math.max(0, Math.min(a, b))
  const end = Math.min(duration, Math.max(a, b))
  if (end <= start) return null
  return { start, end }
}`,
      '我会再检查超出音频长度和从右向左拖动的情况。')
  ]),
  pack('日常应用', ['CloudMosaic', 'WeekSprout', 'TrailPebble'], [
    task('天气列表切换温标',
      '切换几次摄氏和华氏后，列表里的温度会偏差一度。',
      '我先核对温度字段的来源。重复换算已经取整的展示值，会把舍入误差带到下一次显示。',
      '保留原始摄氏温度，渲染时再按偏好转换。缺少数据时显示短横线，零度仍然是有效温度。',
      `function temperature(celsius: number | null, unit: 'C' | 'F') {
  if (celsius === null) return '—'
  const value = unit === 'F' ? celsius * 1.8 + 32 : celsius
  return Math.round(value) + '°' + unit
}`,
      '我会比较零度、负温度和连续切换十次后的结果。'),
    task('风向箭头对齐方位',
      '风向从西北变到北时，箭头会反向转一大圈。',
      '角度从 315 度切到零度时，动画会按数值差旋转。需要先取最短的旋转路径。',
      '把相对角度归一化到半圈以内，再加回当前角度。返回值允许超过一整圈，便于动画平滑衔接。',
      `function rotateTo(current: number, target: number) {
  const delta = (target - current) % 360
  const shortest = (delta + 540) % 360 - 180
  return current + shortest
}`,
      '我会在正北方向来回切换，确认两边都只走短弧。'),
    task('补齐逐小时预报空档',
      '有一两个小时没数据时，图表后面的点全部错位了。',
      '我先检查时间轴生成方式，缺一条记录时横坐标仍然要保留对应的刻度。',
      '先用毫秒时间戳建立索引，再按固定间隔生成整天的刻度。缺测位置填空值，让折线在这里断开。',
      `function hourly(points: Forecast[], start: number) {
  const values = new Map(points.map(p => [p.time, p.temp]))
  return Array.from({ length: 24 }, (_, i) => {
    const time = start + i * 3600000
    return { time, temp: values.get(time) ?? null }
  })
}`,
      '接下来检查开头缺一小时和中间连续缺测的图表。'),
    task('周视图从星期一开始',
      '日程周视图默认从周一开始，周日应该排到最后一列。',
      '日期接口把星期日表示成零。如果直接减去这个值，周日会被分到下一周。',
      '把星期编号往前平移一位后取余，再按日历日期回退到周一。这样月初和年初也能正确跨界。',
      `function weekStart(date: Date) {
  const start = new Date(date)
  const elapsed = (start.getDay() + 6) % 7
  start.setDate(start.getDate() - elapsed)
  start.setHours(0, 0, 0, 0)
  return start
}`,
      '我会再看一下周日当天打开周视图时的默认选中状态。'),
    task('日程冲突提示排除相邻时段',
      '前一项刚好结束，下一项紧接着开始，不应该提示冲突。',
      '我先核对日程编辑器和列表的时间比较规则。两个时段只接触边界时，没有实际重叠。',
      '取两个起点中较晚的一个，再与较早的终点比较。只有起点严格早于终点才算冲突。',
      `function overlaps(a: TimeSlot, b: TimeSlot) {
  const start = Math.max(a.start, b.start)
  const end = Math.min(a.end, b.end)
  return start < end
}`,
      '下一步补测部分重叠、完全包含和首尾相接三种情况。'),
    task('按完成状态整理待办',
      '勾掉的任务自动放到底部，剩下的顺序保持不变。',
      '我会把完成状态作为唯一的排序条件，保留同一组内原本的排列顺序。',
      '把待办分成两组再拼接，避免直接排序改变原列表。取消勾选时可以恢复之前的手动排序。',
      `function groupTasks(tasks: Task[]) {
  const open = tasks.filter(task => !task.done)
  const done = tasks.filter(task => task.done)
  return [...open, ...done]
}`,
      '我会检查重复勾选、清空已完成项，以及整组都完成时的显示。'),
    task('路线里程单位自动切换',
      '短路线直接显示米，超过一公里再显示公里。',
      '我先把里程格式化收进一个函数，让路线列表和地图标注使用同样的精度。',
      '先把距离取整到米，再决定显示单位。这样接近一公里的距离不会出现四位数的米数。',
      `function formatDistance(meters: number) {
  const whole = Math.max(0, Math.round(meters))
  if (whole < 1000) return whole + ' 米'
  return (whole / 1000).toFixed(1) + ' 公里'
}`,
      '我会在单位切换的临界值两侧各取几个样本核对。'),
    task('压缩路线中的连续重复点',
      '轨迹里有不少连续重复点，能在绘制之前去掉吗？',
      '我只比较相邻的两个坐标。绕一圈回到起点时，末尾的坐标仍然需要保留。',
      '将每个点与前一个点逐项比较，横纵坐标只要有一个变化就保留。整个过程按原顺序扫描一遍。',
      `function compactPath(points: Point[]) {
  return points.filter((point, index) => {
    const prev = points[index - 1]
    return !prev || prev.x !== point.x || prev.y !== point.y
  })
}`,
      '接下来用闭合路线和只有一个点的路线验证绘制结果。')
  ])
]

function highlight(source) {
  const tokens = /('[^'\n]*')|\b(const|new|export|function|return|if|await|async|type|switch|case|default|throw|let|def|for|in)\b|\b([A-Z]\w*|string)\b|\b\w+(?=\()/g
  const escaped = source.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  return escaped.replace(tokens, (word, literal, keyword, type) => {
    const kind = literal ? 'literal' : keyword ? 'keyword' : type ? 'type' : 'call'
    return `<span class="cr-${kind}">${word}</span>`
  })
}

function render({ prompt, intro, commands, explanation, language = 'typescript', code, next }) {
  return `<article class="cr-work-thread">
    <div class="cr-work-prompt">${prompt}</div>
    <p>${intro}</p>
    <details>
      <summary>${icon('tools', 15)}已运行 ${commands.length} 条命令 ${icon('arrow', 14)}</summary>
      ${commands.map(command => `<div>${icon('terminal', 14)}<code>${command}</code></div>`).join('')}
    </details>
    <p>${explanation}</p>
    <section class="cr-work-source">
      <header>${language}<button type="button" aria-label="复制代码" title="复制代码">${icon('copy')}</button></header>
      <pre><code>${highlight(code)}</code></pre>
    </section>
    <p>${next}</p>
    <div class="cr-work-status"><span>正在思考</span></div>
  </article>`
}

export function createCover(host) {
  const panel = document.createElement('div')
  panel.className = 'cr-work'
  panel.hidden = true
  host.append(panel)
  let nextStep, resetCopy, active
  let selectedPack = packs[0]
  let selectedThread = 0
  const paused = new Set()

  panel.addEventListener('click', async event => {
    const copy = event.target.closest('button')
    if (!copy) return
    const code = panel.querySelector('pre code')
    try {
      await navigator.clipboard.writeText(code.textContent)
      if (!panel.contains(copy)) return
      copy.innerHTML = icon('check')
      copy.title = '已复制'
      clearTimeout(resetCopy)
      resetCopy = setTimeout(() => {
        copy.innerHTML = icon('copy')
        copy.title = '复制代码'
      }, 1500)
    } catch {
      if (!panel.contains(copy) || panel.hidden) return
      window.getSelection()?.selectAllChildren(code)
      copy.title = '按 Ctrl+C 复制'
    }
  })

  function setPack(index) {
    selectedPack = packs[Number(index)] ?? packs[0]
    if (!panel.hidden) show(selectedThread)
  }

  function show(index = 0) {
    const { threads } = selectedPack
    selectedThread = threads[Number(index)] ? Number(index) : 0
    const thread = threads[selectedThread]
    if (!panel.hidden && active === thread) return
    window.getSelection()?.removeAllRanges()
    for (const child of host.children) {
      if (child !== panel && !child.inert) {
        paused.add(child)
        child.inert = true
      }
    }
    clearInterval(nextStep)
    clearTimeout(resetCopy)
    active = thread
    panel.innerHTML = render(thread)
    panel.hidden = false
    host.classList.add('cr-work-active')
    panel.scrollTop = panel.scrollHeight
    const status = panel.querySelector('.cr-work-status span')
    const steps = ['正在思考', thread.status, '正在运行 ' + thread.commands.at(-1), '正在分析测试结果', '正在检查变更']
    let step = 0
    nextStep = setInterval(() => {
      status.textContent = steps[++step % steps.length]
    }, 9500)
  }

  function hide() {
    if (panel.hidden) return
    clearInterval(nextStep)
    host.classList.remove('cr-work-active')
    panel.hidden = true
    for (const child of paused) child.inert = false
    paused.clear()
  }

  return {
    show, hide, setPack,
    destroy() {
      hide()
      clearTimeout(resetCopy)
      panel.remove()
    }
  }
}
