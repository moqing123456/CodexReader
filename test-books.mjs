import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { strToU8, unzipSync, zipSync } from 'fflate'

const epub = zipSync({
  mimetype: [strToU8('application/epub+zip'), { level: 0 }],
  'META-INF/container.xml': strToU8('<container><rootfiles><rootfile full-path="Book/pkg.opf"/></rootfiles></container>'),
  'Book/pkg.opf': strToU8('<package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/">' +
    '<metadata><dc:title>逆序</dc:title></metadata><manifest>' +
    '<item id="b" href="chapters/2.xhtml" media-type="application/xhtml+xml"/>' +
    '<item id="a" href="chapters/a%20b.xhtml" media-type="application/xhtml+xml"/>' +
    '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>' +
    '</manifest><spine><itemref idref="nav"/><itemref idref="a"/><itemref idref="b"/></spine></package>'),
  'Book/nav.xhtml': strToU8('<html><body>目录链接</body></html>'),
  'Book/chapters/2.xhtml': strToU8('<html xmlns="http://www.w3.org/1999/xhtml"><body><h2>落日</h2><p>晚霞</p></body></html>'),
  'Book/chapters/a b.xhtml': strToU8('<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>清晨</h1>' +
    '<script>window.bookScriptRan = true</script><style>body { color: red }</style>' +
    '<img src="https://reader.test/leak"/><p hidden="">隐藏内容</p><p>日<em>出</em></p></body></html>'),
})

const { outputFiles } = await build({
  entryPoints: ['src/books.js'], bundle: true, platform: 'browser',
  globalName: 'books', write: false, format: 'iife',
})
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage()
  const unexpectedRequests = []
  await page.route('**/*', route => {
    const url = route.request().url()
    if (url === 'https://reader.test/') {
      return route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><meta charset="utf-8"><script src="/books.js"></script>' })
    }
    if (url === 'https://reader.test/books.js') {
      return route.fulfill({ contentType: 'application/javascript; charset=utf-8', body: outputFiles[0].text })
    }
    unexpectedRequests.push(url)
    return route.abort()
  })
  const list = () => page.evaluate(() => books.listBooks())
  const get = id => page.evaluate(id => books.getBook(id), id)
  const load = (name, data, options) => page.evaluate(({ name, data, options }) =>
    books.importBook(new File([typeof data === 'string' ? data : new Uint8Array(data)], name), options), { name, data, options })
  await page.goto('https://reader.test/')
  assert.deepEqual((await list()).map(b => b.id), ['sample'])
  assert.equal((await get('sample')).chapters.length, 6)

  const txt = await load('测 试.TXT', '\uFEFF第一章 云\r\n　白云\n\n第二章 水\r清水')
  assert.equal(txt.title, '测 试')
  assert.equal(txt.text, '第一章 云\n白云\n第二章 水\n清水')
  assert.equal(txt.chapters[1].offset, txt.text.indexOf('第二章'))
  assert.equal((await load('中文.txt', [0xd6, 0xd0, 0xce, 0xc4])).text, '中文')
  assert.equal((await load('utf16.txt', [0xff, 0xfe, 0x2d, 0x4e])).text, '中')
  await assert.rejects(load('empty.txt', ' \r\n'), /正文/)
  await assert.rejects(load('broken.epub', 'broken'), /EPUB/)

  const book = await load('book.epub', Array.from(epub))
  assert.equal(book.title, '逆序')
  assert.equal(book.text, '清晨\n日出\n落日\n晚霞')
  assert.deepEqual(book.chapters, [{ title: '清晨', offset: 0 }, { title: '落日', offset: 6 }])
  assert.equal(await page.evaluate(() => window.bookScriptRan), undefined)
  assert.equal((await list()).length, 5)
  const headings = [
    '序', '楔子', '第一百零八回 夜归', '第四章節　洛陽', '【第貳節】問津', '第３話：旅人',
    '第 一 卷 海上', '卷之十二 雨夜', '上卷', '番外篇二', '尾聲', '終章', '後記', '跋',
    '001 风起', '2. 人间', '三、告别', '（四）永夜', '5：夜话', 'Chapter 10: The End',
    'CHAPTER TWENTY-TWO', 'Part II', 'BOOK ONE', 'IV. Summer', 'Ⅵ Dawn', 'Prologue', 'Epilogue',
  ]
  const sentences = [
    '第一回合就败下阵来', '第二节课', '上部电影还没看完', '第三章的标题很长', '第五回他才敢抬头。',
    '序言里说了什么', '尾声响起', '2024 年的雪', '12:30', '3.14', 'I was here', 'Chapter 2 was brief.',
  ]
  const mixed = await load('chapters.txt', headings.concat(sentences).join('\n'))
  assert.deepEqual(mixed.chapters.map(c => c.title), headings)
  for (const { title, offset } of mixed.chapters) assert.ok(mixed.text.startsWith(title, offset))
  const nested = zipSync({
    ...unzipSync(epub),
    'Book/chapters/2.xhtml': strToU8('<html><body><h1>山谷</h1><p>薄雾</p><h2>深林</h2><p>小径</p>' +
      '<p>第六節 夜色</p><p>鸟语</p></body></html>'),
  })
  const multi = await load('nested.epub', Array.from(nested))
  assert.deepEqual(multi.chapters.map(c => c.title), ['清晨', '山谷', '深林', '第六節 夜色'])
  for (const { title, offset } of multi.chapters) assert.ok(multi.text.startsWith(title, offset))

  const source = { sourceId: 'fixture:123', title: '外部书名' }
  const remote = await load('download.txt', '测试正文 12345', source)
  assert.equal(remote.id, source.sourceId)
  assert.equal(remote.title, source.title)
  await page.evaluate(id => books.saveProgress(id, 3), remote.id)
  const saved = await get(remote.id)
  assert.equal(saved.offset, 3)
  assert.deepEqual(await load('changed.txt', '新正文', { ...source, title: '新标题' }), saved)
  const local = await load('download.txt', remote.text)
  assert.notEqual(local.id, remote.id)
  assert.equal(local.offset, 0)
  const [a, b] = await Promise.all(['first', 'second'].map(text => load('race.txt', text, { sourceId: 'fixture:race' })))
  assert.deepEqual(a, b)

  // Replace two bodies with the exact schema used before chapter index upgrades.
  await page.evaluate(async ([txtId, epubId]) => {
    await books.saveProgress(txtId, 7)
    await new Promise((resolve, reject) => {
      const request = indexedDB.open('CodexReader')
      request.onsuccess = () => {
        const tx = request.result.transaction('body', 'readwrite')
        const store = tx.objectStore('body')
        for (const id of [txtId, epubId]) {
          const old = store.get(id)
          old.onsuccess = () => {
            const { text, chapters } = old.result
            store.put({ text, chapters: id === txtId ? [{ title: '开头', offset: 0 }] : chapters }, id)
          }
        }
        tx.oncomplete = () => { request.result.close(); resolve() }
        tx.onabort = () => reject(tx.error)
      }
      request.onerror = () => reject(request.error)
    })
  }, [mixed.id, book.id])
  const migrated = await get(mixed.id)
  assert.equal(migrated.offset, 7)
  assert.equal(migrated.text, mixed.text)
  assert.deepEqual(migrated.chapters, mixed.chapters)
  for (const [input, expected] of [[4, 4], [-1, 0], [999, txt.total], [5.5, 5]]) {
    await page.evaluate(([id, offset]) => books.saveProgress(id, offset), [txt.id, input])
    assert.equal((await get(txt.id)).offset, expected)
  }
  await page.reload()
  assert.deepEqual(await get(book.id), book)
  assert.deepEqual(await get(mixed.id), migrated)
  assert.deepEqual(await get(remote.id), saved)
  assert.equal((await get(txt.id)).offset, 5)
  const shelf = await list()
  assert.ok(shelf.every(entry => !('text' in entry)))
  for (const { id } of shelf) {
    await page.evaluate(id => books.removeBook(id), id)
    assert.equal(await get(id), undefined)
  }
  await page.evaluate(() => books.saveProgress('sample', 10))
  await page.reload()
  assert.deepEqual(await list(), [])
  assert.deepEqual(unexpectedRequests, [])
  console.log('Books OK: TXT, EPUB, chapter offsets, script filtering, progress, persistence, empty shelf')
} finally {
  await browser.close()
}
