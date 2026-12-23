const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('desktop', {
  catalog: key => ipcRenderer.invoke('book-catalog',key),
  download: (key,id) => ipcRenderer.invoke('book-download',key,id),
  frame: action => ipcRenderer.send('frame', action),
  onMaximized: fn => ipcRenderer.on('maximized', (_,flag)=>fn(flag)),
  onShortcutStatus: fn => ipcRenderer.on('shortcut-status', (_,flag)=>fn(flag)),
  onConceal: fn => ipcRenderer.on('conceal', ()=>fn())
})
