const { app, BrowserWindow, ipcMain, globalShortcut, Menu, screen } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
const testing = process.env.CODEXREADER_TEST_DIR
if(testing) app.setPath('userData', testing)
const statePath = path.join(app.getPath('userData'),'window.json')
let win
if(!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance',()=>{ if(win){win.restore();win.focus()} })
  app.whenReady().then(createWindow)
  app.on('window-all-closed',()=>app.quit())
  app.on('will-quit',()=>globalShortcut.unregisterAll())
}

function createWindow(){
  let state = {}
  try { state = JSON.parse(fs.readFileSync(statePath,'utf8')) } catch {}
  Menu.setApplicationMenu(null)
  const area=screen.getPrimaryDisplay().workAreaSize
  win = new BrowserWindow({
    frame:false, show:false, title:'Codex', backgroundColor:'#1d1d1d',icon:path.join(__dirname,'../dist/icon.png'),
    width:Math.min(state.width || 1280,area.width),height:Math.min(state.height || 830,area.height),
    minWidth:710,minHeight:510,
    webPreferences: { preload:path.join(__dirname,'preload.cjs'), nodeIntegration:false, contextIsolation:true, sandbox:true, spellcheck:false }
  })
  const wc=win.webContents
  const sources=new Map([
    ['classics',require('./classics.cjs')],
    ['gutenberg',require('./sources.cjs')]
  ])
  ipcMain.handle('book-catalog',async(e,key)=>{
    const provider=sources.get(key)
    if(e.sender!==wc||!provider)return {}
    try{
      const items=await provider.catalog()
      if(items.length)return {items,fallback:provider.isFallback?.(items)??false}
    }catch{}
    return {items:provider.names||[],fallback:true}
  })
  ipcMain.handle('book-download',async(e,key,id)=>{
    const provider=sources.get(key)
    if(e.sender!==wc||!provider||typeof id!=='string'||!/^[a-z0-9]{1,18}$/i.test(id))return {}
    try{return {text:await provider.download(id)}}catch{return {}}
  })
  wc.setWindowOpenHandler(()=>({action:'deny'}))
  wc.on('will-navigate',e=>e.preventDefault())
  wc.session.setPermissionRequestHandler((wc,permission,callback)=>callback(false))
  function update(){ wc.send('maximized',win.isMaximized()) }
  win.on('maximize',update)
  win.on('unmaximize',update)
  win.once('ready-to-show',()=>{
    if(state.maximized ?? !testing) win.maximize()
    win.show()
    update()
  })
  win.on('close',()=>{
    const {width,height} = win.getNormalBounds()
    try {fs.writeFileSync(statePath, JSON.stringify({width,height,maximized:win.isMaximized()}))} catch {}
  })
  win.on('closed',()=>{win=null})
  ipcMain.on('frame',(e,action)=>{
    if(e.sender!==wc)return
    if(action==='minimize') win.minimize()
    if(action==='maximize') win.isMaximized()?win.unmaximize():win.maximize()
    if(action==='close') win.close()
  })
  const registered = globalShortcut.register('Control+Shift+F8',()=>wc.send('conceal'))
  wc.on('did-finish-load',()=>wc.send('shortcut-status',registered))
  win.loadFile(path.join(__dirname,'../dist/index.html'))
}
