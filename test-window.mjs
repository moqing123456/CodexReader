import { _electron as electron } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const packaged = process.argv.includes('--pack')
mkdirSync('work', { recursive: true })
const skins = ['codex', 'zcode', 'kimi', 'opencode', 'claude', 'workbuddy', 'doubao', 'harness', 'qoder', 'trae']

async function geometry(page, label) {
  const result = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('#switchStyle,.win')].filter(el => el.getClientRects().length)
    const zones = []
    const name = el => el.id || el.className?.baseVal || el.className || el.tagName
    function isDrag(style) {
      return [style.getPropertyValue('app-region'), style.getPropertyValue('-webkit-app-region')].includes('drag')
    }
    for (const el of document.querySelectorAll('*')) {
      if (!el.getClientRects().length) continue
      const style = getComputedStyle(el)
      if (style.visibility === 'hidden') continue
      const bounds = el.getBoundingClientRect()
      if (isDrag(style)) zones.push([name(el), bounds])
      for (const pseudo of ['::before', '::after']) {
        const part = getComputedStyle(el, pseudo)
        if (!isDrag(part) || part.content === 'none' || part.display === 'none') continue
        const parent = part.position === 'fixed' ? { left: 0, top: 0 } : bounds
        const left = parent.left + (parseFloat(part.left) || 0)
        const top = parent.top + (parseFloat(part.top) || 0)
        zones.push([name(el) + pseudo, { left, top, right: left + parseFloat(part.width), bottom: top + parseFloat(part.height) }])
      }
    }
    const overlap = []
    for (const button of buttons) {
      const b = button.getBoundingClientRect()
      for (const [zone, r] of zones) {
        if (b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top)
          overlap.push([button.id || button.dataset.action, zone])
      }
    }
    return { count: buttons.length, overlap }
  })
  assert.equal(result.count, 4, label + ' missing frame controls')
  assert.deepEqual(result.overlap, [], label + ' drag overlap: ' + JSON.stringify(result.overlap))
}

for (const [index, skin] of skins.entries()) {
  const dir = mkdtempSync(resolve('work/window-' + skin + '-'))
  const app = await electron.launch({
    args: packaged ? [] : ['.'],
    ...(packaged ? { executablePath: resolve('release/CodexReader/CodexReader.exe') } : {}),
    env: { ...process.env, CODEXREADER_TEST_DIR: dir }, timeout: 20000,
  })
  const proc = app.process()
  try {
    assert.equal(await app.evaluate(({ app }) => app.getPath('userData')), dir)
    const page = await app.firstWindow()
    page.setDefaultTimeout(6000)
    const loc = selector => page.locator(selector)
    const win = action => loc('.win[data-action=' + action + ']:visible')
    const menu = async () => {
      await loc('#switchStyle').click()
      await loc('#menu:popover-open').waitFor()
      assert((await loc('#menu button').count()) >= skins.length)
    }
    async function waitState(expected) {
      for (let i = 0; i < 100; i++) {
        const state = await app.evaluate(({ BrowserWindow }) => {
          const w = BrowserWindow.getAllWindows()[0]
          return w.isMinimized() ? 'minimized' : w.isMaximized() ? 'maximized' : 'normal'
        })
        if (state === expected) return
        await delay(50)
      }
      assert.fail(skin + ': failed to enter ' + expected)
    }
    async function minimize() {
      await win('minimize').click()
      await waitState('minimized')
      await app.evaluate(({ BrowserWindow }) => {const w=BrowserWindow.getAllWindows()[0];w.restore();w.focus()})
      await waitState('normal')
      await delay(350)
    }
    await loc('.cr-response p').first().waitFor()
    await menu()
    await loc('#menu button').nth(index).click()
    await loc('html[data-skin=' + skin + ']').waitFor()
    await geometry(page, skin)
    await page.keyboard.press('F1')
    assert.match(await loc('#modal').innerText(),/切回 Codex\s*Ctrl\+1/)
    assert.match(await loc('#modal').innerText(),/切换到 TRAE\s*Ctrl\+Alt\+0/)
    await page.keyboard.press('Escape')
    await menu()
    await page.keyboard.press('Escape')
    await page.keyboard.press('F8')
    await loc('body.covered').waitFor()
    await geometry(page, skin + ' F8')
    if (skin !== 'opencode') {
      await page.keyboard.press('Control+b')
      await geometry(page, skin + ' compact')
      await menu()
      await page.keyboard.press('Escape')
      await page.keyboard.press('Control+b')
    }
    await menu()
    await page.keyboard.press('Escape')
    await page.keyboard.press('F8')
    await loc('body:not(.covered)').waitFor()
    await minimize()
    await win('maximize').click()
    await waitState('maximized')
    await geometry(page, skin + ' maximized')
    await win('maximize').click()
    await waitState('normal')
    await page.keyboard.press('Control+d')
    await loc('#modal .typo').waitFor()
    await geometry(page, skin + ' typography')
    await minimize()
    assert(await loc('#modal .typo').isVisible())
    proc.stderr.on('data',d=>{if(String(d).includes('Waiting for the debugger'))console.log('Debugger detaching')})
    await win('close').click({ noWaitAfter: true }).catch(error => {
      if (!/Target page, context or browser has been closed/.test(error.message)) throw error
    })
    for (let i = 0; i < 400 && proc.exitCode === null; i++) await delay(50)
    if(proc.exitCode===null)console.log('Window closed?',page.isClosed())
    assert.equal(proc.exitCode, 0, skin + ': close did not exit cleanly')
    console.log('PASS', packaged ? 'packaged' : 'source', skin, 'style menu, F8, drag bounds, minimize, maximize, restore, dialog and close')
  } finally {
    if (proc.exitCode === null) await app.close().catch(() => {})
  }
}
