import { _electron as electron } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { resolve } from 'node:path'
mkdirSync('work',{recursive:true})
const dir=mkdtempSync(resolve('work/skins-'))
const packaged=process.argv.includes('--pack')
const app=await electron.launch({
  args: packaged?[]:['.'],
  ...(packaged?{executablePath:resolve('release/CodexReader/CodexReader.exe')}:{}),
  env:{...process.env,CODEXREADER_TEST_DIR:dir},timeout:25000
})
const variants=['codex','zcode','kimi','opencode','claude','workbuddy','doubao','harness','qoder','trae']
try{
  const p=await app.firstWindow()
  const errors=[]
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  p.setDefaultTimeout(6000)
  const $=q=>p.locator(q), key=k=>p.keyboard.press(k)
  const offset=()=>$('#scrollProgress').inputValue()
  await $('.cr-response p').first().waitFor()
  const title=await $('#title').textContent()
  for(const [w,h] of [[1280,748],[746,535]]){
    await app.evaluate(({BrowserWindow},size)=>BrowserWindow.getAllWindows()[0].setSize(...size),[w,h])
    await p.waitForTimeout(220)
    await key('ArrowRight')
    const anchor=await offset()
    for(const i of [5,6,7,8,9,1,2,3,4,0]){
      const name=variants[i]
      await $('#switchStyle').click()
      await $('#menu button').nth(i).click()
      await $('html[data-skin='+name+']').waitFor()
      await p.waitForTimeout(240)
      console.log(name,w,await p.evaluate(()=>['#center','#composer','#thread','#bar','#reader'].map(id=>{
        const n=document.querySelector(id)
        return [id,n.clientWidth,n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight]
      })))
      assert.equal(await offset(),anchor)
      assert(await $('.cr-response p').first().isVisible())
      await p.screenshot({path:'work/'+name+'-'+w+'.png'})
      assert.equal(await $('#composer').evaluate(n=>n.scrollWidth-n.clientWidth),0)
      assert.equal(await $('#reader').evaluate(n=>n.scrollWidth-n.clientWidth),0)
      const panels={
        doubao:['.db-result','.db-doc',false],
        qoder:['.qd-show','.qd-rail',true],
        trae:['.tr-active','.tr-changes',true],
      }
      if(w===1280 && panels[name]){
        const [button,pane,initial]=panels[name]
        assert.equal(await $(pane).isVisible(),initial)
        for(const visible of [!initial,initial]){
          await $(button).click()
          await $(pane).waitFor({state:visible?'visible':'hidden'})
          await p.waitForTimeout(150)
          assert.equal(await offset(),anchor)
        }
      }
      await key('ArrowRight')
      assert.notEqual(await offset(),anchor)
      await key('ArrowLeft')
      assert.equal(await offset(),anchor)
      await key('Control+d')
      await $('.typo-preview').waitFor()
      await key('F8')
      await $('#reader').waitFor({state:'hidden',timeout:1500})
      assert(!(await $('body').innerText()).includes(title))
      await key('F8')
      await p.waitForTimeout(150)
      assert.equal(await offset(),anchor)
      await $('.cr-commands summary').first().click()
      assert(await $('.cr-commands code').first().isVisible())
      await $('.cr-commands summary').first().click()
    }
    assert.deepEqual(errors,[])
    assert.equal(await $('.z-steps,#kimiStats,.oc-tabs,.ds-folder,.qd-dock,.qd-rail,.db-doc,.cl-panes,.tr-active,.wb-nav').count(),0)
    console.log('PASS: all skins',w,h)
  }
}finally{await app.close()}
