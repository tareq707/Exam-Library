
let db, exams=[], progress={}, attempts=[], runs={}, prefs={theme:'violet',font:18,lang:'both'}, active=null, bank=new Map()
const uid=()=>crypto.randomUUID(), day=86400000, pct=(a,b)=>b?Math.round(100*a/b):0
const seq=n=>Array.from({length:n},(_,i)=>i)
function shuffle(list){
 const out=list.slice()
 for(let i=out.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[out[i],out[j]]=[out[j],out[i]]
 }
 if(out.length>1&&out.every((v,i)=>v===list[i]))out.push(out.shift())
 return out
}
const types={single:'Single choice',multiple:'Multiple answers',boolean:'True / false',blank:'Fill in the blank',match:'Matching',order:'Ordering',card:'Flashcard'}
function parseExam(data,title){
 const rows=Array.isArray(data)?data:data.questions
 if(!Array.isArray(rows)||!rows.length)throw Error('Expected a non-empty questions array.')
 const questions=rows.map((r,i)=>{
  const question=String(r.question??r.prompt??r.front??r.text??'').trim()
  const raw=Object.values(r.options??r.choices??r.answers??[])
  let options=raw.map(v=>String(v?.text??v?.answer??v?.value??v??'').trim())
  let a=r.answerIndex??r.correctIndex??r.correctAnswer??r.correct_answer??r.answer??r.correct??r.back
  const answerObject=a&&typeof a==='object'&&!Array.isArray(a)?a:null
  if(answerObject)a=answerObject.index??answerObject.value??answerObject.text??answerObject.answer
  if(a==null&&raw.length){
   const ids=seq(raw.length).filter(i=>raw[i]?.correct||raw[i]?.isCorrect)
   if(ids.length)a=ids.length===1?ids[0]:ids
  }
  const type=r.type||(options.length?(Array.isArray(a)?'multiple':'single'):r.pairs?'match':'card')
  const fail=()=>{throw Error(`Question ${i+1} needs a valid prompt, type and answer. Check the template for ${types[type]||'supported formats'}.`)}
  if(!question||!Object.hasOwn(types,type))fail()
  if(type==='boolean'){options=['True','False'];if(typeof a==='boolean')a=a?0:1}
  const index=v=>{
   if(Number.isInteger(v))return v
   const value=String(v).trim(),exact=options.indexOf(value)
   if(exact>=0)return exact
   if(/^[a-z]$/i.test(value))return value.toUpperCase().charCodeAt(0)-65
   return -1
  }
  let answer
  if(type==='match'){
   if(!Array.isArray(r.pairs)||r.pairs.some(p=>!Array.isArray(p)||p.length!==2))fail()
   options=r.pairs.map(p=>String(p[0]).trim())
   answer=r.pairs.map(p=>String(p[1]).trim())
   if(!answer.every(Boolean)||new Set(answer).size!==answer.length)fail()
  }else if(type==='order'){
   if(Array.isArray(r.items))options=r.items.map(v=>String(v).trim())
   answer=a==null?seq(options.length):[].concat(a).map(index)
  }else if(type==='card'||type==='blank'){
   options=[]
   answer=String(a??'').trim()
   if(!answer)fail()
  }else{
   const ids=[...new Set([].concat(a).map(index))].sort((x,y)=>x-y)
   if(!ids.length||(type!=='multiple'&&ids.length!==1))fail()
   answer=type==='multiple'?ids:ids[0]
  }
  if(!['card','blank'].includes(type)){
   if(options.length<2||options.some(v=>!v))fail()
   if(type!=='match'&&[].concat(answer).some(n=>n<0||n>=options.length))fail()
   if(type==='order'&&(answer.length!==options.length||new Set(answer).size!==answer.length))fail()
  }
  const exp=r.explanation??r.explanation_en??r.explanationEn??answerObject?.explanation??''
  const notes=options.map((text,n)=>{
   const note=raw[n]?.explanation??r.optionExplanations?.[n]??r.explanations?.[n]??r.explanations?.[letter(n)]
   return {en:String(note?.en??(typeof note==='string'?note:'')),ar:String(note?.ar??raw[n]?.ar??'')}
  })
  const optionExplanations=notes.some(v=>v.en||v.ar)?notes:undefined
  return {id:uid(),question,type,options,answer,optionExplanations,topic:String(r.topic||r.category||''),scenario:String(r.scenario||r.context||''),image:String(r.image||''),code:String(r.code||''),explanation:String(exp.en??(typeof exp==='string'?exp:'')),ar:String(r.ar??r.explanation_ar??r.explanationAr??exp.ar??'')}
 })
 return {id:uid(),title:String(data.title||data.name||data.examName||title||'Untitled'),questions,folder:String(data.folder||''),media:data.media||{},format:'JSON'}
}
function portable(e){
 return {title:e.title,folder:e.folder,media:e.media,questions:e.questions.map(({id,...q})=>q.type==='match'?{...q,pairs:q.options.map((v,i)=>[v,q.answer[i]])}:q)}
}
const stats=id=>progress[id]||{}
const record=id=>progress[id]??={}
const answerText=q=>q.type==='match'?q.options.map((v,i)=>`${v} → ${q.answer[i]}`).join('\n'):q.options.length?[].concat(q.answer).map(i=>q.options[i]).join(q.type==='order'?' → ':', '):q.answer
const signature=q=>[q.scenario,q.question,q.code,q.image,...q.options.slice().sort()].join('|').toLowerCase().replace(/\s+/g,' ').trim()
function reindex(){
 bank.clear()
 for(const e of exams)for(const q of e.questions)bank.set(q.id,{q,e})
}
function saveLibrary(clearDraft){
 reindex()
 try{
  const tx=db.transaction('data','readwrite')
  tx.onabort=storageError
  const store=tx.objectStore('data')
  if(typeof clearDraft==='string')store.delete(clearDraft)
  store.put(exams,'library-v2')
  store.put({runs,progress,attempts,prefs},'study-v2')
 }catch{storageError()}
}
function saveStudy(){
 write('study-v2',{runs,progress,attempts,prefs})
}
function updateSamples(){
 if(prefs.generalITInstalled)return false
 const oldTitles={security:'Cybersecurity Fundamentals',net:'Networking Fundamentals',cards:'Computer Basics'}
 const retired=exams.filter(e=>e.format==='Sample'&&oldTitles[e.id]===e.title)
 if(retired.length){
  prefs.folders=folderNames()
  const removed=new Set(retired.flatMap(e=>e.questions.map(q=>q.id)))
  exams=exams.filter(e=>!retired.includes(e))
  for(const id of removed)delete progress[id]
  for(const [key,run] of Object.entries(runs)){
   const current=run.items[run.pos]
   run.items=run.items.filter(item=>!removed.has(item.id))
   if(!run.items.length)delete runs[key]
   else run.pos=Math.max(0,run.items.indexOf(current))
  }
  attempts=attempts.filter(a=>!retired.some(e=>e.id===a.key))
 }
 if(!exams.some(e=>e.id==='general-it'))exams.push({...parseExam(mockExam),id:'general-it',format:'Sample'})
 prefs.generalITInstalled=true
 return true
}
function load(data){
 for(const [key,value] of Object.entries(data))if(key.startsWith('editorDraft:'))editorDrafts.set(key,value)
 exams=data['library-v2']??[...Object.values(data).filter(x=>x?.questions).reverse(),...samples].map(old=>{
  const e=parseExam(old,old.title)
  e.id=old.id;e.format=old.format||'Sample'
  const prev=data['state'+e.id]??(e.id==='security'?data.stateceh:null)
  if(prev){
   const items=(prev.order||seq(e.questions.length)).map((j,i)=>{
    const q=e.questions[j],a=prev.answers[i]||{}
    if(prev.flags[i])record(q.id).flag=true
    return {id:q.id,choices:seq(q.options.length),value:a.pick,correct:a.correct,reveal:a.reveal,cut:[],ms:0}
   })
   runs[e.id]={key:e.id,title:e.title,items,pos:Math.min(prev.pos,items.length-1),mode:'Practice',pass:70,elapsed:0,done:prev.pos===items.length}
  }
  return e
 })
 const saved=data['study-v2']
 if(saved)({runs,progress,attempts,prefs}=saved)
 if(updateSamples()||!data['library-v2'])saveLibrary()
 else reindex()
 applyPrefs();home();loadManifest();readLink()
}
function applyPrefs(){
 document.body.classList.toggle('compactLibrary',!!prefs.compact)
 document.body.classList.toggle('reduceMotion',!!prefs.reduceMotion)
 document.body.dataset.theme=prefs.theme
 document.body.style.setProperty('--size',prefs.font+'px')
 const color=/^#[a-f0-9]{6}$/i.test(prefs.color)?prefs.color:'#91cabc'
 document.body.style.setProperty('--custom',color)
 const channels=color.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 const light=channels[0]*.2126+channels[1]*.7152+channels[2]*.0722
 document.body.style.setProperty('--contrast',light>.2?'#10111c':'#fff')
}
function rich(text,e){
 return String(text??'').split(/(\[\[image:[^\]]+\]\])/g).map(s=>{
  if(!s.startsWith('[[image:'))return esc(s)
  return picture(e.media?.[s.slice(8,-2)])
 }).join('')
}
function picture(src){
 return /^data:image\/(png|webp|gif|jpeg|jpg);base64,[a-z0-9+/=]+$/i.test(src)?`<img src="${src}" tabindex="0" alt="Question illustration. Click to enlarge">`:''
}
const on=(selector,fn)=>{const el=$(selector);if(el)el.onclick=fn}
const button=(id,title,cls='')=>`<button type="button" class="${cls}" id="${id}">${title}</button>`
const option=(value,label,selected)=>`<option value="${esc(value)}" ${String(value)===String(selected)?'selected':''}>${esc(label)}</option>`
const optionsFor=(map,selected)=>Object.entries(map).map(([k,v])=>option(k,v,selected)).join('')
const check=(id,label,checked=false)=>`<label class="check"><input id="${id}" type="checkbox" ${checked?'checked':''}> ${label}</label>`
function popup(title,body,wide=false){
 modal.oncancel=null
 modal.setAttribute('aria-labelledby','dialogHeading')
 modal.className=wide?'large':''
 modal.innerHTML=`<header class="flex"><h2 class="grow" id="dialogHeading" tabindex="-1">${esc(title)}</h2><button class="bare" aria-label="Close" id="close">✕</button></header>${body}<div id="error" role="alert"></div>`
 on('#close',()=>modal.close())
 if(!modal.open)modal.showModal()
 $('#dialogHeading').focus({preventScroll:true})
 modal.scrollTop=0
}
function download(name,data){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 a.download=name.replace(/[\\/:*?"<>|]/g,'-')+'.json'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function notice(message){
 $('#toast')?.remove()
 const t=document.createElement('div');t.id='toast';t.role='status';t.textContent=message;(modal.open?modal:document.body).append(t)
 setTimeout(()=>t.remove(),4200)
}

