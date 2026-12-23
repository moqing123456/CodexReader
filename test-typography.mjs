import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright'

// Exercise only the UI modules. No desktop process or real bookshelf is used.
const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import './src/style.css'
    import './src/reader.css'
    import { createReader } from './src/reader.js'
    import { initTypography } from './src/typography.js'
    const chapters = []
    let text = ''
    for (let i = 1; i <= 4; i++) {
      const title = '第' + i + '章 雨夜'
      chapters.push({ title, offset: text.length })
      text += title + '\\n' + '她推开门，雨声忽然变大。夜色里还有一盏路灯亮着。\\n'.repeat(14)
    }
    const reader = createReader(document.querySelector('#reader'), {
      onProgress: progress => window.progress = progress
    })
    const typo = initTypography(() => reader.refresh())
    const book = { chapters, text: text.trimEnd() }
    reader.open(book, chapters[1].offset)
    Object.assign(window, { reader, book, typo })
  ` },
  bundle: true, write: false, outdir: 'work',
})
const browser = await chromium.launch(process.platform === 'win32' ? { channel: 'msedge' } : {})
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(5000)
  await page.route('https://reader.test/**', route => route.fulfill({
    contentType: 'text/html',
    body: '<meta charset="utf-8"><div id="layout"><div id="reader"></div></div><div id="shade" hidden></div><dialog id="modal"></dialog><div popover id="menu"></div><div id="toast"></div>',
  }))
  async function load() {
    await page.goto('https://reader.test/')
    await page.addStyleTag({ content: outputFiles.find(x => x.path.endsWith('.css')).text })
    await page.addScriptTag({ content: outputFiles.find(x => x.path.endsWith('.js')).text })
  }
  await load()
  const header = page.locator('.cr-response h3').first()
  assert.equal(await header.textContent(), '第2章 雨夜')
  await page.evaluate(() => typo.open())
  const preview = page.locator('.typo-preview')
  const original = await preview.screenshot()
  await page.getByRole('button', { name: '楷体', exact: true }).click()
  assert(!original.equals(await preview.screenshot()), 'Font switch should change rendered pixels')
  await page.getByRole('button', { name: '增大字号' }).click()
  assert.equal(await page.evaluate(() => localStorage.font), '15')
  await page.locator('#typo-leading').fill('2.20')
  await page.getByRole('button', { name: '完成' }).click()
  await load()
  const css = () => page.locator('.cr-response p').first().evaluate(p => {
    const { fontFamily, fontSize, lineHeight } = getComputedStyle(p)
    return { fontFamily, fontSize, lineHeight }
  })
  assert.match((await css()).fontFamily, /KaiTi/)
  assert.equal((await css()).lineHeight, '33px')
  await page.evaluate(() => {
    for (let i = 0; i < 12; i++) typo.adjust(1)
  })
  assert.equal((await css()).fontSize, '24px')
  assert.equal(await page.evaluate(() => reader.getOffset() === book.chapters[1].offset), true)
  await page.evaluate(() => typo.reset())
  assert.equal((await css()).fontSize, '14px')
  assert.match((await css()).fontFamily, /KaiTi/)
  await page.evaluate(() => typo.open())
  await page.getByRole('button', { name: '恢复默认' }).click()
  assert.equal(await page.evaluate(() => localStorage.readerLeading), '1.643')
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 480, height: 355 })
  await page.evaluate(() => {
    reader.seek(0)
    let previousEnd = 0
    do {
      const { offset, end, chapter } = progress
      if (offset !== previousEnd || end <= offset) throw Error('Gap in pagination')
      if (book.chapters.some(c => c.offset > offset && c.offset < end)) throw Error('Split chapter')
      if (offset === chapter.offset && !document.querySelector('.cr-response h3 + p')) throw Error('Orphan title')
      previousEnd = end
    } while (reader.turn(1))
    if (previousEnd !== book.text.length) throw Error('Missed end')
    while (reader.turn(-1)) {
      if (progress.end >= previousEnd) throw Error('Reverse navigation')
      previousEnd = progress.end
    }
    if (reader.getOffset() !== 0) throw Error('Missed start')
  })
  console.log('PASS typography, persistence, chapter navigation, continuous pagination')
} finally {
  await browser.close()
}
