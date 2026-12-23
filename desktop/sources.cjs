'use strict'

const { promisify } = require('node:util')
const gunzip = promisify(require('node:zlib').gunzip)
const { setTimeout: delay } = require('node:timers/promises')

// Machine-readable catalog and static file mirrors only. No search pages or arbitrary URLs.
// https://www.gutenberg.org/policy/robot_access.html
// https://www.gutenberg.org/MIRRORS.ALL
const mirror = 'https://gutenberg.pglaf.org'
const feeds = [mirror, 'https://www.gutenberg.org']
const source = 'Project Gutenberg'
const MiB = 1024 * 1024

async function read(url, limit, timeout) {
  const client = process.versions.electron ? require('electron').net : globalThis
  const response = await client.fetch(url, {
    method: 'GET', credentials: 'omit', redirect: 'error',
    signal: AbortSignal.timeout(timeout)
  })
  if (response.status !== 200 || !response.body || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel()
    throw new Error('文件不可用或过大')
  }
  let size = 0
  const parts = []
  for await (const chunk of response.body) {
    size += chunk.byteLength
    if (size > limit) throw new Error('文件过大')
    parts.push(chunk)
  }
  return Buffer.concat(parts, size)
}

// Minimal local index, also used to localize the most common searches in simplified Chinese.
const featured = [
  [23962, '西游记', '吴承恩'], [23950, '三国演义', '罗贯中'], [23863, '水浒传', '施耐庵'],
  [24264, '红楼梦', '曹雪芹'], [51828, '聊斋志异', '蒲松龄'], [23910, '封神演义', '佚名'],
  [25376, '三侠五义', '石玉昆'], [24032, '儒林外史', '吴敬梓'], [23818, '镜花缘', '李汝珍'],
  [25349, '东周列国志', '冯梦龙'], [23835, '隋唐演义', '褚人获'], [23850, '老残游记', '刘鹗'],
  [25362, '搜神记', '干宝'], [24141, '警世通言', '冯梦龙'], [24239, '醒世恒言', '冯梦龙'],
  [27582, '喻世明言', '冯梦龙'], [27166, '呐喊', '鲁迅'], [25297, '狂人日记', '鲁迅']
].map(([num, title, author]) => ({ id: 'pg' + num, title, author, source }))

const names = new Map([
  ['Lu, Xun', '鲁迅'], ['Wu, Jianren', '吴趼人'], ['Li, Boyuan', '李伯元'],
  ['Li, Yu', '李渔'], ['Luo, Guanzhong', '罗贯中'], ['Feng, Menglong', '冯梦龙'],
  ['Pu, Songling', '蒲松龄'], ['Yuan, Mei', '袁枚'], ['Ling, Mengchu', '凌濛初'],
  ['Su, Manshu', '苏曼殊'], ['Zeng, Pu', '曾朴'], ['Gan, Bao', '干宝']
])

function parseCatalog(csv) {
  if (!csv.startsWith('Text#,Type,Issued,Title,Language,Authors,')) throw new Error('目录格式异常')
  const books = [...featured]
  const seen = new Set(featured.map(book => book.id))
  const titles = new Set()
  // Accept single-line rows only. Skip uncertain dates, translations and annotated editions.
  const rows = []
  for (const match of csv.matchAll(/^(\d{1,7}),Text,\d{4}-\d\d-\d\d,([^\r\n,"]{1,64}),zh,("[^"\r\n]+"|[^",\r\n]+),(.+)$/gm)) {
    const [, num, title, authors, subjects] = match
    const id = 'pg' + num
    if (seen.has(id)) { titles.add(title); continue }
    if (!/^[\p{Script=Han}Ａ-ＺA-Z]+$/u.test(title) || !/fiction|short stories|novels|tales/i.test(subjects)) continue
    if (/history and criticism|erotic fiction|bibliography/i.test(subjects)) continue
    const dated = /^"([^;[\]]+), \d{3,4}\?*-(\d{3,4})\?*"$/.exec(authors)
    if (!dated || Number(dated[2]) > 1940) continue
    const author = names.get(dated[1]) ?? dated[1].replace(', ', ' ')
    rows.push({ id, title, author, source })
  }
  for (const row of rows) {
    if (seen.has(row.id) || titles.has(row.title)) continue
    seen.add(row.id)
    titles.add(row.title)
    books.push(row)
  }
  if (books.length === featured.length) throw new Error('未取得扩展书目')
  return books
}

let books = featured
let updating, checkAfter = 0
async function update() {
  for (const origin of feeds) {
    try {
      const gz = await read(origin + '/cache/epub/feeds/pg_catalog.csv.gz', 12 * MiB, 90000)
      const raw = await gunzip(gz, { maxOutputLength: 48 * MiB })
      books = parseCatalog(new TextDecoder('utf-8', { fatal: true }).decode(raw))
      checkAfter = Date.now() + 24 * 3600000
      return books
    } catch { /* Another listed catalog may be available. */ }
  }
  checkAfter = Date.now() + 60000
  throw new Error('暂时无法更新在线目录，请稍后再试')
}

function refreshCatalog() {
  updating ??= update().finally(() => { updating = null })
  return updating
}

async function catalog() {
  if (Date.now() >= checkAfter && !updating) {
    // Keep the dialog responsive on a slow link. First open starts a shared refresh.
    await Promise.race([refreshCatalog().catch(() => {}), delay(1800, null, { ref: false })])
  }
  return books
}

function extractText(bytes, num) {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/\r\n?/g, '\n')
  const start = /^\*{3}\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK (.+?)\s*\*{3}$/im.exec(text)
  const end = /^\*{3}\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK .+\*{3}$/im.exec(text)
  const number = /\[eBook #(\d+)\]/i.exec(text.slice(0, 4000))?.[1] ?? start?.[1]
  if (!start || !end || number !== num || /copyrighted|with (?:the )?permission of the copyright holder|posted with permission/i.test(text.slice(0,start.index))) {
    throw new Error('电子书信息不符')
  }
  const body = text.slice(start.index + start[0].length, end.index).trim().replace(/^Language: Chinese\s*/i, '')
  if (!/\p{Script=Han}/u.test(body) || body.length < 200 || /project gutenberg|<html\b|\0/i.test(body)) {
    throw new Error('正文格式异常')
  }
  // Join hard-wrapped Chinese prose while preserving chapter headings, indents and paragraph gaps.
  return body.replace(/^(?!第.{1,12}[章回卷])([^\n]{34,48})\n(?!\s|第.{1,12}[章回卷])/gm, '$1')
}

const pending = new Map()
async function fetchBook(num) {
  const path = '/' + num.slice(0, -1).split('').join('/') + '/' + num + '/' + num + '-0.txt'
  for (const url of [mirror + '/cache/epub/' + num + '/pg' + num + '.txt', 'https://mirrors.xmission.com/gutenberg' + path]) {
    try {
      return extractText(await read(url, 16 * MiB, 50000), num)
    } catch { /* Try the alternate public text mirror. */ }
  }
  throw new Error('未能取得完整的 UTF-8 正文，请检查网络或稍后重试')
}

async function download(id) {
  if (typeof id !== 'string' || !/^pg[1-9]\d{1,6}$/.test(id) || !books.some(book => book.id === id)) {
    throw new Error('请选择目录中的书籍')
  }
  if (!pending.has(id)) {
    if (pending.size >= 2) throw new Error('请等待当前下载完成')
    pending.set(id, fetchBook(id.slice(2)).finally(() => pending.delete(id)))
  }
  return pending.get(id)
}

module.exports = { catalog, refreshCatalog, download, isFallback: items => items === featured }
