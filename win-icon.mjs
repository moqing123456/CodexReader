import { Data, NtExecutable, NtExecutableResource, Resource } from 'resedit'
import { PNG } from 'pngjs'
import { readFileSync, writeFileSync } from 'node:fs'

// A rounded blue terminal tile. Supersample the glyph for small taskbar sizes.
export function iconPNG(size) {
  const png=new PNG({width:size,height:size})
  const segment=(x,y,a,b,c,d)=>{
    const u=c-a,v=d-b
    const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)))
    return Math.hypot(x-a-t*u,y-b-t*v)<.045
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    let alpha=0,white=0
    for(let n=0;n<16;n++){
      const x=(i+((n%4)+.5)/4)/size, y=(j+(Math.floor(n/4)+.5)/4)/size
      if(Math.hypot(Math.max(0,Math.abs(x-.5)-.24),Math.max(0,Math.abs(y-.5)-.24))>.235)continue
      alpha++
      if(segment(x,y,.26,.32,.43,.49)||segment(x,y,.43,.49,.26,.66)||segment(x,y,.53,.66,.74,.66))white++
    }
    if(!alpha)continue
    const v=white/alpha,t=(i+j)/(2*size)
    const k=(i+j*size)*4
    png.data[k]=(45-30*t)*(1-v)+255*v
    png.data[k+1]=(184-117*t)*(1-v)+255*v
    png.data[k+2]=(255-40*t)*(1-v)+255*v
    png.data[k+3]=Math.round(255*alpha/16)
  }
  return PNG.sync.write(png)
}

export function makeLauncher(input,output){
  const exe=NtExecutable.from(readFileSync(input),{ignoreCert:true})
  const resources=NtExecutableResource.from(exe)
  const icons=[16,24,32,48,64,128,256].map(size=>new Data.RawIconItem(iconPNG(size),size,size,32))
  const group=Resource.IconGroupEntry.fromEntries(resources.entries)[0]
  Resource.IconGroupEntry.replaceIconsForResource(resources.entries,group.id,group.lang,icons)
  const version=Resource.VersionInfo.fromEntries(resources.entries)[0]
  version.setFileVersion(1,1,1,0,1033)
  version.setProductVersion(1,1,1,0,1033)
  version.setStringValues({lang:1033,codepage:1200},{
    ProductName:'CodexReader',FileDescription:'CodexReader',CompanyName:'CodexReader',
    InternalName:'CodexReader',OriginalFilename:'CodexReader.exe'
  })
  version.outputToResourceEntries(resources.entries)
  resources.outputResource(exe)
  writeFileSync(output,Buffer.from(exe.generate()))
}
