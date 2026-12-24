import { _electron as electron } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync,mkdtempSync } from 'node:fs'
import { resolve } from 'node:path'
mkdirSync('work',{recursive:true})
const dir=mkdtempSync(resolve('work/prefs-'))
const packaged=process.argv.includes('--pack')
const launch=()=>electron.launch({
  args:packaged?[]:['.'],
  ...(packaged?{executablePath:resolve('release/CodexReader/CodexReader.exe')}:{}),
  env:{...process.env,CODEXREADER_TEST_DIR:dir},
  timeout:30000
})
const variants=[
  ['codex','GPT Pro 500','gpt-6.2-soul','gpt-'],
  ['zcode','GLM Coding Plan','glm-5.3-flash','glm-'],
  ['kimi','Kimi','kimi-k3.2-flash','kimi-'],
  ['opencode','OpenCode Go','gemini-4-carbon',null],
  ['claude','Claude Max','claude-sonnet-5.6','claude-'],
  ['workbuddy','WorkBuddy','hy4-flash',null],
  ['doubao','豆包','doubao-seed-2.1','doubao-'],
  ['harness','DeepSeek','deepseek-v4-pro','deepseek-'],
  ['qoder','Qoder','qoder-efficient',null],
  ['trae','TRAE','seed-code',null]
]
const shortcut=i=>i===9?'Control+Alt+0':'Control+'+(i+1)
const unlimitedLabel=skin=>skin==='workbuddy'?'极致':'无限模式'
let app=await launch()
try{
  const errors=[]
  async function firstWindow(){
    const page=await app.firstWindow()
    page.on('pageerror',e=>{errors.push(e.message); console.log(e.message)})
    page.setDefaultTimeout(9000)
    await page.locator('.cr-response p').first().waitFor()
    return page
  }
  let page=await firstWindow()
  const $=q=>page.locator(q)
  const key=k=>page.keyboard.press(k)
  const text=q=>$(q).textContent()
  const profile=()=>page.evaluate(()=>JSON.parse(localStorage.readerDemoProfile))
  async function checkClosed(){
    assert(await $('#modelPicker').isHidden())
    assert.equal(await $('.mp-plan:visible,.demo-plan:visible').count(),0)
    assert.doesNotMatch(await $('body').innerText(),/GPT Pro 500|GLM Coding Plan|OpenCode Go|Claude Max/)
  }
  async function openPicker([skin,plan,,prefix]){
    assert.equal(await $('html').getAttribute('data-skin'),skin)
    await checkClosed()
    await $('#model').click()
    await $('#modelPicker:popover-open').waitFor()
    const footer=$('#modelPicker footer .mp-plan')
    assert(await footer.isVisible())
    assert((await footer.innerText()).includes(plan),skin+' plan')
    assert.equal(await $('.mp-plan:visible').count(),1)
    if(skin!=='codex')assert(!(await $('body').innerText()).includes('GPT Pro 500'))
    const ids=await $('#modelPicker [data-model]').evaluateAll(nodes=>nodes.map(n=>n.dataset.model))
    assert(ids.length>0,skin+' empty list')
    if(prefix)assert(ids.every(id=>id.startsWith(prefix)),skin+' unexpected models: '+ids)
    else {
      const providers=await $('#modelPicker [data-model] small').allTextContents()
      assert(new Set(providers.filter(name=>name && name!=='模拟')).size>=2,skin+' expected multiple providers')
      if(skin==='opencode')for(const family of ['gpt-','glm-','kimi-','claude-','gemini-']){
        assert(ids.some(id=>id.startsWith(family)),'OpenCode missing '+family)
      }
    }
  }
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
  // An earlier release allowed cross-family choices. Never show that stale model.
  await page.evaluate(()=>{
    localStorage.skin='claude'
    localStorage['previewModel:claude']='gpt-6.2-soul'
  })
  await page.reload()
  await $('.cr-response p').first().waitFor()
  assert.equal(await $('html').getAttribute('data-skin'),'claude')
  assert.match(await $('#model').getAttribute('data-preview'),/^claude-/)
  for(const [i,variant] of variants.entries()){
    const [skin,,model]=variant
    await key(shortcut(i))
    await openPicker(variant)
    for(const mode of ['fast','ultra','unlimited']){
      const b=$('#modelPicker [data-mode="'+mode+'"]')
      await b.click()
      assert.equal(await b.getAttribute('aria-pressed'),'true')
      if(mode==='unlimited')assert((await b.innerText()).includes(unlimitedLabel(skin)),skin+' mode label')
    }
    await page.screenshot({path:'work/models-'+skin+'.png'})
    if(skin==='codex')await page.screenshot({path:'work/models.png'})
    await $('#modelPicker [data-model="'+model+'"]').click()
    await checkClosed()
    assert.equal(await $('#model').getAttribute('data-preview'),model)
    assert((await text('#model')).includes(unlimitedLabel(skin)),skin+' selected mode')
    await $('#model').click()
    await key('F8')
    await checkClosed()
    await key('F8')
    assert.equal(await $('#scrollProgress').inputValue(),position)
  }
  const stored=await profile()
  await app.close()
  app=await launch()
  page=await firstWindow()
  assert.deepEqual(stored,await profile())
  assert.equal(await $('html').getAttribute('data-skin'),variants.at(-1)[0])
  for(const [i,variant] of variants.entries()){
    await key(shortcut(i))
    assert.equal(await $('#model').getAttribute('data-preview'),variant[2])
    assert((await text('#model')).includes(unlimitedLabel(variant[0])),variant[0]+' restored mode')
    await openPicker(variant)
    assert.equal(await $('#modelPicker [data-model][aria-pressed=true]').getAttribute('data-model'),variant[2])
    assert.equal(await $('#modelPicker [data-mode][aria-pressed=true]').getAttribute('data-mode'),'unlimited')
    await key('Escape')
    await checkClosed()
    assert.equal(await $('#scrollProgress').inputValue(),position)
  }
  assert.deepEqual(errors,[])
  console.log('PASS 24 examples, ten plan footers, model families, legacy fallback, modes, independent restart and reading position')
}finally{await app.close()}
