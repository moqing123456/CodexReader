import { _electron as electron } from 'playwright'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

mkdirSync('work', { recursive: true })
const dir = mkdtempSync(resolve('work/restart-'))
const packaged = process.argv.includes('--pack')
const names = ['纸鸢甲卷', '纸鸢乙卷']
const books = names.map(name => {
  const chapters = Array.from({ length: 4 }, (_, i) => '第' + (i + 1) + '章 隔离场景' + name)
  const text = chapters.map((title, index) => title + '\n' + Array.from({ length: 120 },
    (_, line) => name + '样本' + (index + 1) + '-' + line + '。风从远处吹来，纸鸢在清澈的天空中慢慢升高。').join('\n')).join('\n')
  return { name, text, chapters }
})

async function session(run) {
  const instance = await electron.launch({
    args: packaged ? [] : ['.'],
    ...(packaged ? { executablePath: resolve('release/CodexReader/CodexReader.exe') } : {}),
    env: { ...process.env, CODEXREADER_TEST_DIR: dir }, timeout: 20000,
  })
  try {
    assert.equal(await instance.evaluate(({ app }) => app.getPath('userData')), dir)
    const page = await instance.firstWindow()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(7000)
    const loc = selector => page.locator(selector)
    const key = chord => page.keyboard.press(chord)
    const title = name => page.waitForFunction(name => document.querySelector('#title').textContent === name, name)
    const mode = async name => {
      if (await loc('#shelf').getAttribute('data-mode') !== name) {
        await loc('#switchShelf [data-action=' + name + ']').click()
      }
      await loc('#shelf[data-mode=' + name + ']').waitFor()
    }
    const switchTo = async book => {
      await mode('shelf')
      await loc('#pins .pin[data-id]').filter({ hasText: book.name }).click()
      await title(book.name)
    }
    const check = async book => {
      await title(book.name)
      const offset = Number(await loc('#scrollProgress').inputValue())
      const text = await loc('.cr-response p').first().textContent()
      assert(text.length && book.text.slice(offset).trimStart().startsWith(text))
      assert.equal(offset, book.offset)
      assert.equal(text[0], book.start)
    }
    const chapter = async (book, index) => {
      assert.equal(await loc('.cr-response h3').first().textContent(), book.chapters[index])
      assert.equal(await loc('#leftChapters .selected .rowText').textContent(), book.chapters[index])
    }
    const advance = async (book, index) => {
      await chapter(book, index)
      for (let i = 0; i < 3; i++) await key('ArrowRight')
      book.offset = Number(await loc('#scrollProgress').inputValue())
      assert(book.offset > book.text.indexOf(book.chapters[index]))
      assert(book.offset < book.text.indexOf(book.chapters[index + 1]))
      book.start = book.text.slice(book.offset).trimStart()[0]
      await check(book)
    }
    const typography = async () => {
      const css = await loc('.cr-response p').first().evaluate(p => {
        const { fontFamily, fontSize, lineHeight } = getComputedStyle(p)
        return { fontFamily, fontSize, lineHeight }
      })
      assert.match(css.fontFamily, /KaiTi/i)
      assert.equal(css.fontSize, '17px')
      assert.equal(css.lineHeight, '34px')
    }
    await loc('.cr-response p').first().waitFor()
    await run({ page, loc, mode, key, title, chapter, advance, switchTo, check, typography })
    assert.deepEqual(errors, [])
  } finally {
    await instance.close()
  }
}

const [a, b] = books
await session(async ({ loc, key, title, mode, chapter, advance, switchTo, check, typography }) => {
  await loc('#files').setInputFiles(books.map(book => ({
    name: book.name + '.txt', mimeType: 'text/plain', buffer: Buffer.from(book.text)
  })))
  await title(a.name)
  await mode('toc')
  await key('Alt+ArrowRight')
  await chapter(a, 1)
  await key('Alt+ArrowLeft')
  await chapter(a, 0)
  await key('Alt+ArrowRight')
  await advance(a, 1)
  await switchTo(b)
  await mode('toc')
  await loc('#leftChapters .results button').nth(2).click()
  await advance(b, 2)
  await switchTo(a)
  await check(a)
  await switchTo(b)
  await check(b)
  await mode('toc')
  await key('Control+d')
  await loc('.typo-fonts button[value=kai]').click()
  await loc('#typo-size').fill('17')
  await loc('#typo-leading').fill('2')
  await loc('.typo .primary').click()
  await typography()
  await key('Control+2')
  await loc('html[data-skin=zcode]').waitFor()
  await check(b)
})

await session(async ({ loc, key, check, switchTo, typography }) => {
  await loc('html[data-skin=zcode]').waitFor()
  await check(b)
  await typography()
  await key('Control+1')
  await loc('html[data-skin=codex]').waitFor()
  await check(b)
  assert.equal(await loc('#leftChapters .selected .rowText').textContent(), b.chapters[2])
  await loc('#thread [data-action=panel]').click()
  await key('F8')
  await loc('.cr-work-source').waitFor()
  await loc('#reader').waitFor({ state: 'hidden' })
  for (const selector of ['#panel', '#switchShelf', '#leftChapters']) assert(await loc(selector).isHidden())
  assert.equal(await loc('#pins .pin[data-id]').count(), 0)
  assert.doesNotMatch(await loc('body').innerText(), /纸鸢|隔离场景/)
  await key('F8')
  await check(b)
  for (const selector of ['#panel', '#leftChapters']) {
    assert.equal(await loc(selector + ' .selected .rowText').textContent(), b.chapters[2])
  }
  await switchTo(a)
  await check(a)
  await typography()
})
console.log('PASS', packaged ? 'packaged' : 'source', 'two-book restart, chapter navigation, skin, typography and F8')
