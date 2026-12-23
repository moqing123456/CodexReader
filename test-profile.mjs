import { _electron as electron } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync,mkdtempSync } from 'node:fs'
import { resolve } from 'node:path'
mkdirSync('work',{recursive:true})
const dir=mkdtempSync(resolve('work/prefs-'))
const packaged=process.argv.includes('--pack')
const app=await electron.launch({
  args:packaged?[]:['.'],
  ...(packaged?{executablePath:resolve('release/CodexReader/CodexReader.exe')}:{}),
  env:{...process.env,CODEXREADER_TEST_DIR:dir},
  timeout:30000
})
try{
  const page=await app.firstWindow()
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message); console.log(e.message)})
  page.setDefaultTimeout(9000)
  const $=q=>page.locator(q)
  const key=k=>page.keyboard.press(k)
  const text=q=>$(q).textContent()
  const profile=()=>page.evaluate(()=>JSON.parse(localStorage.readerDemoProfile))
  await $('.cr-response p').first().waitFor()
  await key('ArrowRight')
  const position=await $('#scrollProgress').inputValue()
  const before=await profile()
  await key('Control+Shift+r')
  const changed=await profile()
  assert.notEqual(changed.name,before.name)
  assert.notEqual(changed.pack,before.pack)
  assert.equal(await $('#scrollProgress').inputValue(),position)
  const seen=new Set()
  for(let i=0;i<3;i++){
    await $('#switchStyle').click()
    await $('#menu').getByText('会话示例',{exact:true}).click()
    await $('[data-pack="'+i+'"]').click()
    const pack=await profile()
    assert.equal(pack.pack,i)
    await key('F8')
    for(let n=0;n<8;n++){
      const pin=$('#pins button').nth(n)
      await pin.click()
      seen.add(await text('#title'))
      assert.equal(await text('#title'),await text('#pins .active span:first-child'))
      assert((await text('.cr-work-source pre')).length>20)
    }
    if(i===1)await page.screenshot({path:'work/code-demo.png'})
    await key('F8')
  }
  assert.equal(seen.size,24)
  assert.equal(await $('#scrollProgress').inputValue(),position)
  for(let i=1;i<=5;i++){
    await key('Control+'+i)
    await $('#model').click()
    await $('#modelPicker:popover-open').waitFor()
    for(const mode of ['fast','ultra','unlimited']){
      const b=$('#modelPicker [data-mode="'+mode+'"]')
      await b.click()
      assert.equal(await b.getAttribute('aria-pressed'),'true')
    }
    if(i===1)await page.screenshot({path:'work/models.png'})
    const model=i%2?'gpt-6.2-soul':'gpt-6.3-ultra'
    await $('#modelPicker [data-model="'+model+'"]').click()
    assert.equal(await $('#model').getAttribute('data-preview'),model)
    await $('#model').click()
    await key('F8')
    assert(await $('#modelPicker').isHidden())
    await key('F8')
    assert.equal(await $('#scrollProgress').inputValue(),position)
  }
  const stored=await profile()
  await page.reload()
  await $('.cr-response p').first().waitFor()
  assert.deepEqual(stored,await profile())
  assert.equal(await $('#model').getAttribute('data-preview'),'gpt-6.2-soul')
  assert.match(await text('#model'),/无限模式/)
  await key('Control+2')
  assert.equal(await $('#model').getAttribute('data-preview'),'gpt-6.3-ultra')
  await key('Control+1')
  assert.equal(await $('#model').getAttribute('data-preview'),'gpt-6.2-soul')
  assert.deepEqual(errors,[])
  console.log('PASS 24 examples, five menus, mode switching, storage and reading position')
}finally{await app.close()}
