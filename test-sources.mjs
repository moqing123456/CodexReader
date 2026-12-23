import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import sources from './desktop/sources.cjs'

const { catalog, refreshCatalog, download } = sources
if (process.argv.includes('--live')) {
  const [books, text] = await Promise.all([refreshCatalog(), download('pg23962')])
  assert.ok(books.length > 18)
  assert.equal(books.find(book => book.id === 'pg23962').title, '西游记')
  assert.ok(text.length > 500000 && text.includes('第一回') && text.includes('西遊記》至此終'))
  assert.doesNotMatch(text, /project gutenberg/i)
  console.log('Online catalog entries:', books.length, 'Journey to the West characters:', text.length)
} else {
  const original = globalThis.fetch
  const calls = []
  let mock
  globalThis.fetch = async (url, options) => {
    calls.push(url)
    assert.equal(options.redirect, 'error')
    assert.equal(options.credentials, 'omit')
    assert.ok(options.signal instanceof AbortSignal)
    assert.ok(['gutenberg.pglaf.org', 'www.gutenberg.org', 'mirrors.xmission.com'].includes(new URL(url).hostname))
    return mock(url)
  }
  try {
    for (const id of [null, ['pg23962'], 'pg1', 'pg999999', 'pg23962/../', 'https://example.org']) {
      await assert.rejects(download(id), /目录/)
    }
    assert.equal(calls.length, 0)

    mock = () => new Response(null, { status: 503 })
    const local = await catalog()
    assert.ok(sources.isFallback(local))
    assert.ok(local.some(book => book.id === 'pg23962'))
    assert.equal(calls.length, 2)
    const csv = [
      'Text#,Type,Issued,Title,Language,Authors,Subjects,LoCC,Bookshelves',
      '23962,Text,2007-12-22,西遊記,zh,"Wu, Cheng\'en, 1500?-1582?",Folklore,PL,Category: Novels',
      '24042,Text,2007-12-26,徬徨,zh,"Lu, Xun, 1881-1936","Short stories, Chinese",PL,Fiction',
      '29000,Text,2007-12-26,测试,zh,"X, Y, 1991-2023","Short stories, Chinese",PL,Fiction',
      '29001,Text,2007-12-26,测试,zh,"X, Y, 1200-1252",Biography,PL,History'
    ].join('\r\n')
    mock = () => new Response(gzipSync(csv))
    const [books] = await Promise.all([refreshCatalog(), refreshCatalog()])
    assert.ok(!sources.isFallback(books))
    assert.equal(calls.length, 3)
    assert.equal(books.length, local.length + 1)
    assert.deepEqual(books.at(-1), { id: 'pg24042', title: '徬徨', author: '鲁迅', source: 'Project Gutenberg' })
    assert.deepEqual(await catalog(), books)

    const fixture = '*** START OF THE PROJECT GUTENBERG EBOOK 23962 ***\r\nLanguage: Chinese\r\n第一回\r\n' +
      '甲'.repeat(36) + '\r\n乙\r\n\r\n' + '天地'.repeat(120) + '\r\n*** END OF THE PROJECT GUTENBERG EBOOK 23962 ***'
    mock = url => url.includes('pglaf')
      ? new Response(null, { status: 302, headers: { location: 'https://example.org' } })
      : new Response(fixture)
    const [one, two] = await Promise.all([download('pg23962'), download('pg23962')])
    assert.equal(calls.length, 5)
    assert.equal(one, two)
    assert.match(one, /^第一回\n甲{36}乙\n\n天地/)
    assert.doesNotMatch(one, /gutenberg/i)
    mock = () => new Response(fixture + '\nOther works may be posted with permission.')
    assert.equal(await download('pg23962'),one)
    mock = () => new Response('Posted with permission\n'+fixture)
    await assert.rejects(download('pg23962'), /正文/)
    await assert.rejects(download('pg24042'), /正文/)
    mock = () => new Response(fixture, { headers: { 'content-length': String(30 * 1024 ** 2) } })
    await assert.rejects(download('pg23962'), /正文/)
    mock = () => new Response('<html>blocked</html>')
    await assert.rejects(download('pg23962'), /正文/)
    mock = () => new Response(fixture.split('*** END')[0])
    await assert.rejects(download('pg23962'), /正文/)
    console.log('Offline catalog fallback, live metadata fixture, mirror retry, limits and text validation passed')
  } finally {
    globalThis.fetch = original
  }
}
