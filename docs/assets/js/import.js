const letter=i=>String.fromCharCode(65+i)
const clean=s=>String(s??'').replace(/<br\s*\/?>|<\/(?:div|p|li|tr)>/gi,'\n').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').trim()
const decode=bytes=>new TextDecoder().decode(bytes)
function unpack(bytes){
 if(bytes[0]!==40||bytes[1]!==181||bytes[2]!==47||bytes[3]!==253)return bytes
 return fzstd.decompress(bytes)
}
function mediaNames(bytes){
 if(!bytes)return {}
 const data=unpack(bytes)
 if(data[0]===123)return JSON.parse(decode(data))
 let p=0,names=[]
 function num(){let v=0,k=1;while(p<data.length&&k<2**64){let c=data[p++];v+=(c&127)*k;if(c<128)return v;k*=128}throw Error('Invalid Anki media index.')}
 function block(){let len=num(),end=p+len;if(end>data.length)throw Error('Truncated media index.');return end}
 while(p<data.length){
  if(num()!==10)throw Error('Unknown Anki media format.')
  let end=block()
  if(num()!==10)throw Error('Missing media name.')
  const stop=block();names.push(decode(data.slice(p,stop)));p=end
 }
 return names
}
async function readAnki(file,title){
 const bytes=new Uint8Array(await file.arrayBuffer())
 const archive=fflate.unzipSync(bytes,{filter:f=>/^(collection\.anki(21b?|2)|media|\d+)$/.test(f.name)})
 const raw=archive['collection.anki21b']||archive['collection.anki21']||archive['collection.anki2']
 if(!raw)throw Error('No Anki collection found in this package.')
 const SQL=await initSqlJs()
 const db=new SQL.Database(unpack(raw))
 let rows
 try{rows=db.exec('SELECT flds FROM notes ORDER BY id')[0]?.values}finally{db.close()}
 if(!rows?.length)throw Error('No notes in this deck.')
 const media=Object.create(null),names=mediaNames(archive.media)
 for(const [id,name] of Object.entries(names)){
  const ext=name.split('.').pop().toLowerCase()
  if(!archive[id]||!/^(png|jpg|jpeg|gif|webp)$/.test(ext))continue
  const blob=new Blob([unpack(archive[id])],{type:'image/'+(ext==='jpg'?'jpeg':ext)})
  media[name]=await new Promise((ok,no)=>{let r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(blob)})
 }
 const questions=[]
 for(const [fields] of rows){
  let parts=fields.split('\x1f').map(s=>clean(s.replace(/<img\b[^>]*?\bsrc=["']([^"']+)["'][^>]*>/gi,(_,name)=>'[[image:'+name+']]')))
  let [front,back,...extra]=parts
  if(!front)continue
  if(/\{\{c\d+::/i.test(front)){
   for(const id of new Set([...front.matchAll(/\{\{c(\d+)::/gi)].map(m=>m[1]))){
    const fill=hide=>front.replace(/\{\{c(\d+)::(.*?)(?:::(.*?))?\}\}/gis,(_,n,value,hint)=>hide&&n===id?'['+(hint||'...')+']':value)
    questions.push({question:fill(true),answer:fill(false),options:[],explanation:parts.slice(1).join('\n')})
   }
   continue
  }
  if(!back)continue
  let lines=front.split(/\n(?=[A-Z][.)]\s*)/i)
  let choices=lines.slice(1).map(s=>s.slice(2).trim())
  let key=back.match(/^(?:(?:correct )?answer\s*[:\-]?\s*)?([A-Z])(?:[.)\s:]|$)/i)
  if(choices.length<2&&parts.length>=4&&/^[A-Z]$/i.test(parts.at(-1))){
   choices=parts.slice(1,-1);key=parts.at(-1).match(/^([A-Z])$/i);extra=[]
  }
  const idx=key?key[1].toUpperCase().charCodeAt(0)-65:choices.indexOf(back)
  if(choices.length>=2&&idx>=0&&idx<choices.length&&choices.every(Boolean)){
   questions.push({question:lines[0],options:choices,answer:idx,explanation:[...(lines.length>1&&back.length>2?[back]:[]),...extra].join('\n')})
  }else questions.push({question:front,answer:back,options:[],explanation:extra.join('\n')})
 }
 if(!questions.length)throw Error('No readable front/back or cloze notes found.')
 return {title,questions,media,skipped:rows.filter(([f])=>!f.split('\x1f')[0]||(!f.split('\x1f')[1]&&!f.includes('{{c'))).length}
}
