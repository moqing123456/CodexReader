// Limit retrieval to the plain-text editions in this four-novel collection.
const root='Jiasheng-Shi/Dream-of-the-Red-Chamber'
const names=[
  ['sgyy','三国演义','罗贯中'],['xyj','西游记','吴承恩'],
  ['hlm','红楼梦','曹雪芹'],['shz','水浒传','施耐庵']
].map(([id,title,author])=>({id,title,author,source:'四大名著'}))

async function request(url,limit,timeout) {
  const res=await fetch(url,{signal:AbortSignal.timeout(timeout),redirect:'error',credentials:'omit'})
  if(!res.ok || Number(res.headers.get('content-length'))>limit) throw Error('源站暂时不可用')
  const parts=[]
  let count=0
  for await (const part of res.body){
    count+=part.length
    if(count>limit) throw Error('文件过大')
    parts.push(part)
  }
  return new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts))
}
async function catalog(){
  const text=await request('https://data.jsdelivr.com/v1/package/gh/'+root+'@master/flat',50000,9000)
  const files=JSON.parse(text).files
  const available=names.filter(b=>files.some(x=>x.name==='/'+b.title+'.txt'))
  if(!available.length)throw Error('书目暂时不可用')
  return available
}
async function download(id){
  const item=names.find(b=>b.id===id)
  if(!item) throw Error('未知作品')
  for(const prefix of ['https://raw.githubusercontent.com/'+root+'/master/','https://cdn.jsdelivr.net/gh/'+root+'@master/']){
    try{
      const text=await request(prefix+encodeURIComponent(item.title)+'.txt',6000000,20000)
      if(text.length>100000 && !/^\s*</.test(text) && /第.{1,8}回/.test(text))return text
    }catch{}
  }
  throw Error('书源连接失败，请稍后重试')
}
module.exports={catalog,download,names}
