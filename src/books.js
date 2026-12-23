import { unzipSync } from 'fflate'
import { sample } from './sample.js'

const maxBytes = 64 * 1024 * 1024
const cnNumber = '[零〇○一二两兩三四五六七八九十百千萬万亿億廿卅壹贰貳叁參肆伍陆陸柒捌玖拾佰仟0-9]'
const cnChapter = new RegExp('^(?:正文\\s*)?(?:第\\s*' + cnNumber + '(?:\\s*' + cnNumber +
  ')*\\s*(?:章[节節]|[章回节節部卷篇集话話幕])|卷(?:之)?\\s*' + cnNumber + '+|[上中下][卷篇部](?=$|[\\s:、—-]))')
const cnExtra = /^(?:序章|序言|序幕|序曲|自序|前言|前传|前傳|楔子|引子|开篇|開篇|尾[声聲]|后记|後記|后序|後序|终章|終章|终曲|終曲|[结結]局|[终終]幕|大[结結]局|完[结結]感言|番外(?:篇)?|序|跋)(?:[一二三四五六七八九十\d]+)?(?:$|[\s:、.()—-])/
const english = /^(?:(?:chap(?:ter)?\.?|part|book|vol(?:ume)?\.?)\s*(?:\d+|[ivxlcdm]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty(?:[- ]\w+)?)|prologue|epilogue|preface|foreword|afterword|introduction)(?:$|[\s.:—-])/i
const numbered = new RegExp('^(\\d{1,5}|[IVXLCDM]{1,10}|' + cnNumber + '{1,6})(\\s*[.、:—-]\\s*|\\s+)(.+)$')
let connection

function isHeading(line) {
  // Compare normalized punctuation/numerals without changing saved UTF-16 offsets.
  const title = line.normalize('NFKC').replace(/^[【\[(]\s*|[】\])]\s*$/g, '').replace(/[】\])]/g, ' ')
  if (/^[IVXLCDM]{1,10}\.?$/.test(title) || /^(?:chapter|part|book) (?:[ivxlcdm]+|\d+)\.$/i.test(title)) return true
  if (/[。；;]|\.[”’"]?$/.test(title)) return false
  const chapter = cnChapter.exec(title)
  if (chapter) {
    const rest = title.slice(chapter[0].length)
    return !/^(?:[的了在是到来來有就里裡中,]|讲述|讲的|电影|電影|小说|小說|文章|分为|分為|合|课|課|分)/.test(rest)
  }
  if (cnExtra.test(title) || english.test(title)) return true
  const match = numbered.exec(title)
  if (!match || /^\d/.test(match[3])) return false
  if (!match[2].trim() && (/^[年月日时時分秒点點个個]|^公里/.test(match[3]) || /^I\s+[a-z]/.test(title))) return false
  if (/^\d{4}\s/.test(title) && Number(match[1]) >= 1900) return false
  return true
}

function normalize(text) {
  return text.replace(/\r\n?|\u2028|\u2029/g, '\n')
    .replace(/^[ \t　]+|[ \t　]+$/gm, '').replace(/\n+/g, '\n').trim()
}

function findChapters(text, firstLabel = '开头') {
  const chapters = []
  for (const match of text.matchAll(/^.{1,100}$/gm)) {
    if (isHeading(match[0])) chapters.push({ title: match[0], offset: match.index })
  }
  if (!chapters.length || chapters[0].offset > 0) chapters.unshift({ title: firstLabel, offset: 0 })
  return chapters
}

function makeBook(id, title, text, chapters = findChapters(text)) {
  if (!text) throw new Error('未找到可以阅读的正文')
  return { id, title, text, chapters, offset: 0, total: text.length, updatedAt: Date.now() }
}

// Separate progress from the large text so a page turn only writes a small record.
function putBook(tx, { text, chapters, ...meta }) {
  tx.objectStore('shelf').put(meta)
  tx.objectStore('body').put({ text, chapters, indexed: true }, meta.id)
}

// The original database stored no file type. Preserve every existing spine entry
// and add newly recognized headings without rewriting text or reading progress.
function upgradeIndex(body) {
  const entries = new Map(body.chapters.map(chapter => [chapter.offset, chapter]))
  for (const chapter of findChapters(body.text)) {
    if (!entries.has(chapter.offset) || entries.get(chapter.offset).title === '开头') {
      entries.set(chapter.offset, chapter)
    }
  }
  return { text: body.text, chapters: [...entries.values()].sort((a, b) => a.offset - b.offset), indexed: true }
}

function openDB() {
  if (connection) return connection
  connection = new Promise((resolve, reject) => {
    const request = indexedDB.open('CodexReader', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('shelf', { keyPath: 'id' })
      request.result.createObjectStore('body')
      putBook(request.transaction, makeBook('sample', sample.title, normalize(sample.text)))
    }
    request.onerror = () => { connection = null; reject(request.error) }
    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => { db.close(); connection = null }
      resolve(db)
    }
  })
  return connection
}

async function transact(stores, mode, run) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode)
    tx.onabort = () => reject(tx.error || new Error('书架更新失败'))
    const result = run(tx)
    tx.oncomplete = () => resolve(result?.())
  })
}

export async function listBooks() {
  return transact('shelf', 'readonly', tx => {
    const req = tx.objectStore('shelf').getAll()
    return () => req.result.sort((a, b) => b.updatedAt - a.updatedAt)
  })
}

export async function getBook(id) {
  return transact(['shelf', 'body'], 'readwrite', tx => {
    const meta = tx.objectStore('shelf').get(id)
    const store = tx.objectStore('body')
    const request = store.get(id)
    let body
    request.onsuccess = () => {
      body = request.result
      if (body && !body.indexed) {
        body = upgradeIndex(body)
        store.put(body, id)
      }
    }
    return () => meta.result && body && { ...meta.result, text: body.text, chapters: body.chapters }
  })
}

export async function saveProgress(id, offset) {
  return transact('shelf', 'readwrite', tx => {
    const store = tx.objectStore('shelf')
    const req = store.get(id)
    req.onsuccess = () => {
      const meta = req.result
      if (!meta || !Number.isFinite(offset)) return
      meta.offset = Math.max(0, Math.min(meta.total, Math.trunc(offset)))
      meta.updatedAt = Date.now()
      store.put(meta)
    }
  })
}

export async function removeBook(id) {
  return transact(['shelf', 'body'], 'readwrite', tx => {
    tx.objectStore('shelf').delete(id)
    tx.objectStore('body').delete(id)
  })
}

function decodeText(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes)
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes)
  if (bytes.includes(0)) throw new Error('请选择纯文本格式的 TXT 文件')
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('gb18030').decode(bytes)
  }
}

function xml(bytes) {
  if (!bytes) throw new Error('EPUB 缺少必要文件')
  const text = decodeText(bytes).replaceAll('&nbsp;', '&#160;')
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (doc.querySelector('parsererror')) throw new Error('EPUB 内容损坏或已加密')
  return doc
}

const elements = (doc, name) => Array.from(doc.getElementsByTagNameNS('*', name))

function extractSections(body) {
  // Traverse detached XML. No book markup, links or resources enter the application DOM.
  const chunks = []
  const sections = []
  function flush() {
    const text = normalize(chunks.join(''))
    if (text) sections.push(text)
    chunks.length = 0
  }
  const blocks = /^(p|div|li|tr|br|hr|pre|blockquote|section|article|h[1-6])$/i
  function visit(node) {
    if (node.nodeType === 3 || node.nodeType === 4) {
      chunks.push(node.nodeValue.replace(/\s+/g, ' '))
      return
    }
    if (node.nodeType !== 1 || /^(script|style|svg|iframe|object|noscript|template)$/i.test(node.localName) || node.hasAttribute('hidden')) return
    if (/^h[1-6]$/i.test(node.localName)) flush()
    const block = blocks.test(node.localName)
    if (block) chunks.push('\n')
    for (const child of node.childNodes) visit(child)
    if (block) chunks.push('\n')
  }
  visit(body)
  flush()
  return sections
}

function readEpub(bytes) {
  let size = 0
  const files = unzipSync(bytes, {
    filter(entry) {
      if (!/\.(xml|opf|xhtml|html?|xht)$/i.test(entry.name)) return false
      size += entry.originalSize
      if (size > maxBytes) throw new Error('EPUB 正文解压后超过 64 MB')
      return true
    },
  })
  const container = xml(files['META-INF/container.xml'])
  const opf = elements(container, 'rootfile')[0]?.getAttribute('full-path')
  const pkg = xml(files[opf])
  const title = elements(pkg, 'title')[0]?.textContent.trim()
  const manifest = new Map(elements(pkg, 'item').map(item => [item.getAttribute('id'), item]))
  const sections = []
  const chapters = []
  let offset = 0
  for (const ref of elements(pkg, 'itemref')) {
    const item = manifest.get(ref.getAttribute('idref'))
    const href = item?.getAttribute('href')
    if (!href || item.getAttribute('properties')?.split(/\s+/).includes('nav')) continue
    if (!/html/i.test(item.getAttribute('media-type') || href)) continue
    const path = new URL(href, 'https://epub.invalid/' + opf).pathname.slice(1)
    const doc = xml(files[decodeURIComponent(path)] || files[path])
    const body = elements(doc, 'body')[0]
    if (!body) continue
    for (const text of extractSections(body)) {
      const label = text.split('\n', 1)[0].slice(0, 60)
      for (const chapter of findChapters(text, label)) {
        chapters.push({ title: chapter.title, offset: offset + chapter.offset })
      }
      sections.push(text)
      offset += text.length + 1
    }
  }
  return { title, text: sections.join('\n'), chapters }
}

export async function importBook(file, options = {}) {
  const sourceId = options.sourceId?.trim()
  if (sourceId) {
    const existing = await getBook(sourceId)
    if (existing) return existing
  }
  if (!/\.(txt|epub)$/i.test(file.name)) throw new Error('支持 TXT 和 EPUB 格式')
  if (file.size > maxBytes) throw new Error('请导入 64 MB 以内的文件')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const fallback = file.name.replace(/\.[^.]+$/, '').trim() || '未命名'
  let data
  if (/\.epub$/i.test(file.name)) {
    try {
      data = readEpub(bytes)
    } catch (error) {
      if (error.message.startsWith('EPUB')) throw error
      throw new Error('无法解析 EPUB，请检查文件是否完整且未加密')
    }
  } else {
    data = { text: normalize(decodeText(bytes)) }
  }
  const book = makeBook(sourceId || crypto.randomUUID(), options.title?.trim() || data.title || fallback, data.text, data.chapters)
  const inserted = await transact(['shelf', 'body'], 'readwrite', tx => {
    if (!sourceId) {
      putBook(tx, book)
      return () => true
    }
    // Another import may have finished while we were parsing.
    const check = tx.objectStore('shelf').getKey(sourceId)
    check.onsuccess = () => { if (check.result === undefined) putBook(tx, book) }
    return () => check.result === undefined
  })
  return inserted ? book : getBook(sourceId)
}
