import { _electron as electron } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { resolve } from 'node:path'

// Run manually after building. Uses the live public book sources and an isolated profile.
mkdirSync('work', { recursive: true })
const dir = mkdtempSync(resolve('work/online-'))
const packaged = process.argv.includes('--pack')
const app = await electron.launch({
  args: [...(packaged ? [] : ['.']), '--user-data-dir=' + dir],
  ...(packaged ? { executablePath: resolve('release/CodexReader/CodexReader.exe') } : {}),
  env: { ...process.env, CODEXREADER_TEST_DIR: dir },
  timeout: 20000
})
try {
  assert.equal(await app.evaluate(({ app }) => app.getPath('userData')), dir)
  const page = await app.firstWindow()
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const modal = page.locator('#modal .sources')
  const title = page.locator('#title')
  const article = page.locator('#reader .cr-response')
  const progress = page.locator('#scrollProgress')
  const row = name => modal.locator('.results button[title^="' + name + ' ·"]')
  const openSources = async () => {
    await page.keyboard.press('Control+l')
    await modal.waitFor()
  }
  async function download(name) {
    const item = row(name)
    await item.getByText('加入并阅读', { exact: true }).waitFor({ timeout: 20000 })
    console.log(name, await modal.locator('.source-note').innerText())
    const started = Date.now()
    await item.click()
    try {
      await title.getByText(name, { exact: true }).waitFor({ timeout: 80000 })
    } catch (error) {
      if (await modal.isVisible()) console.error(await modal.locator('.source-note').innerText())
      throw error
    }
    await modal.waitFor({ state: 'hidden' })
    await article.waitFor()
    console.log(name, 'opened in', Date.now() - started, 'ms')
  }

  // Read the two stored records after pending writes, without changing either one.
  function stored(id) {
    return page.evaluate(key => new Promise((resolve, reject) => {
      const open = indexedDB.open('CodexReader')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction(['shelf', 'body'], 'readonly')
        const shelf = tx.objectStore('shelf').get(key)
        const body = tx.objectStore('body').get(key)
        tx.onabort = () => reject(tx.error)
        tx.oncomplete = () => {
          db.close()
          resolve({
            title: shelf.result?.title,
            offset: shelf.result?.offset,
            total: shelf.result?.total,
            length: body.result?.text.length,
            first: body.result?.text.slice(0, 400)
          })
        }
      }
    }), id)
  }

  await article.locator('p').first().waitFor()
  await openSources()
  await modal.locator('[data-provider="classics"].selected').waitFor()
  await download('西游记')
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(() => Number(document.querySelector('#scrollProgress').value) > 0)
  const offset = Number(await progress.inputValue())
  const secondPage = await article.innerText()
  const id = 'remote:classics:xyj'
  const saved = await stored(id)
  assert.equal(saved.title, '西游记')
  assert.equal(saved.offset, offset)
  assert.ok(saved.length > 100000)
  assert.equal(saved.length, saved.total)

  await page.reload()
  await title.getByText('西游记', { exact: true }).waitFor()
  await openSources()
  const resume = row('西游记')
  await resume.getByText('继续阅读', { exact: true }).waitFor({ timeout: 20000 })
  await resume.click()
  await modal.waitFor({ state: 'hidden' })
  await article.waitFor()
  assert.equal(Number(await progress.inputValue()), offset)
  assert.equal(await article.innerText(), secondPage)
  assert.deepEqual(await stored(id), saved)

  await openSources()
  await modal.locator('[data-provider="gutenberg"]').click()
  await row('狂人日记').waitFor({ timeout: 20000 })
  assert.ok(await modal.locator('.results button').count() >= 18)
  await page.screenshot({ path: 'work/online.png' })
  await modal.locator('input').fill('狂人日记')
  await download('狂人日记')
  const short = await stored('remote:gutenberg:pg25297')
  assert.equal(short.title, '狂人日记')
  assert.equal(short.total, short.length)
  assert.ok(short.length > 4000)
  assert.match(short.first, /某君昆仲/)
  assert.deepEqual(await stored(id), saved)
  assert.deepEqual(errors, [])
  console.log('PASS', packaged ? 'packaged build' : 'source build',
    'online library, two live TXT downloads, IndexedDB persistence and resume', saved.total, short.total)
} finally {
  await app.close()
}
