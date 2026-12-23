import { build } from 'esbuild'
import { cpSync, mkdirSync, copyFileSync, writeFileSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import electron from 'electron'
import { makeLauncher, iconPNG } from './win-icon.mjs'

mkdirSync('dist', { recursive: true })
await build({ entryPoints: ['src/app.js'], bundle: true, charset: 'utf8', outdir: 'dist', target: 'chrome125' })
copyFileSync('src/index.html','dist/index.html')
writeFileSync('dist/icon.png',iconPNG(128))
if (process.argv.includes('--pack')||process.argv.includes('--update')) {
  const {name,productName,version,main} = JSON.parse(readFileSync('package.json','utf8'))
  const out = process.argv.includes('--staging')?join('work','package-'+version,'CodexReader'):'release/CodexReader'
  const app = join(out, 'resources/app')
  const runtime = dirname(electron)
  if(readFileSync(join(runtime, 'version'), 'utf8').trim() !== '44.5.1') throw Error('Electron runtime mismatch')
  mkdirSync(app,{recursive:true})
  if(process.argv.includes('--pack')){
    cpSync(runtime, out, {recursive:true, filter: p=> !p.endsWith('electron.exe') && !p.endsWith('default_app.asar') })
    makeLauncher(electron,join(out,'CodexReader.exe'))
  }else if(readFileSync(join(out,'version'),'utf8').trim()!=='44.5.1'){
    throw Error('Please rebuild the desktop package')
  }
  copyFileSync('node_modules/fflate/LICENSE',join(out,'LICENSE.fflate.txt'))
  copyFileSync('LICENSE',join(out,'LICENSE.CodexReader.txt'))
  for (const [dir,files] of Object.entries({
    dist: ['app.css', 'app.js', 'icon.png', 'index.html'],
    desktop: ['main.cjs', 'preload.cjs', 'classics.cjs', 'sources.cjs']
  })) {
    mkdirSync(join(app,dir),{recursive:true})
    for (const file of files) copyFileSync(join(dir,file),join(app,dir,file))
  }
  writeFileSync(join(app,'package.json'),JSON.stringify({name,productName,version,main,license:'SEE LICENSE IN LICENSE'}))
  copyFileSync('LICENSE',join(app,'LICENSE'))
  console.log('Ready:', join(out,'CodexReader.exe'))
}
