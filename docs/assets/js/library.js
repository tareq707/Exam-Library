const completedCount=run=>run.items.filter(i=>run.mode==='Exam'?answered(i):i.correct!==undefined).length
function sessionStatus(run){
 if(!run)return ''
 if(run.done)return pct(run.items.filter(i=>i.correct).length,run.items.length)+'% · Completed'
 if(run.deadline && run.deadline<=Date.now())return 'Time expired'
 return run.mode+' · '+completedCount(run)+' of '+run.items.length+' answered'
}
const expandedFolders=new Set()

let query='',folder='',favoritesOnly=false,libraryScroll=0
function home(){
 if(active&&history.state?.examRun)return history.back()
 const returning=!!active
 if(active)pauseRun()
 active=null;modal.close();$('#undoShuffle')?.parentElement.remove()
 document.title='Exam Library';main.className=''
 if(!folderNames().includes(folder))folder=''
 mast('','')
 $('#actions').innerHTML=button('guide',icon('book')+'<span>Quick guide</span>','bare')+button('settings',icon('cog')+'<span>Settings</span>','bare')
 $('#guide').setAttribute('aria-label','Quick guide')
 $('#settings').setAttribute('aria-label','Settings')
 const tally=(n,unit)=>n+' '+unit+(n===1?'':'s')
 main.innerHTML=`<div class="libraryActions library-heading heading">
 <h1>My exams</h1><p>${tally(exams.length,'exam')} &nbsp;·&nbsp; ${tally(bank.size,'question')} &nbsp;·&nbsp; ${tally(folderNames().length,'folder')}</p>
 <div class="flex">${button('create',icon('plus')+'Create exam','primary')}${button('import',icon('upload')+'Import')}</div></div>
 <div class="toolbar"><div class="search">${icon('search')}<input type="search" value="${esc(query)}" aria-label="Search exams, questions and answers" placeholder="Search exams and questions"><button id="filters" aria-label="Filter exams" title="Filter exams" class="bare ${folder||favoritesOnly?'accent':''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 7h5m4 0h9M3 17h10m4 0h4"/><circle cx="10" cy="7" r="2"/><circle cx="15" cy="17" r="2"/></svg></button></div>${button('createFolder',icon('folderPlus')+'<span>Create folder</span>')}</div>
 <div id="matches" aria-live="polite"></div>
 ${folder||favoritesOnly?button('resetFilters',esc([folder,favoritesOnly?'Favorites':''].filter(Boolean).join(' · '))+' ×','link'):''}
 <div id="folderTray" aria-label="Folders"></div><div id="combined"></div><section></section>
 <div class="studyLinks"><h2>Study tools</h2>
 ${button('today',icon('calendar')+'Daily review'+icon('arrow'))}
 ${button('notesLink',icon('notes')+'Mistakes &amp; notes'+icon('arrow'))}
 ${button('historyLink',icon('chart')+'Scores &amp; history'+icon('arrow'))}
 ${button('extract',icon('extract')+'Convert to JSON'+icon('arrow'))}</div>`
 $('#createFolder').setAttribute('aria-label','Create folder')
 on('#createFolder',createFolder)
 on('#resetFilters',()=>{folder='';favoritesOnly=false;home()})
 on('#filters',()=>{
  popup('Filter exams',`<label>Folder<select id="folders">${option('','All folders','')}${folderNames().map(v=>option(v,v,folder)).join('')}</select></label>
  ${check('favorites','Favorites only',favoritesOnly)}<div class="end">${button('clearFilters','Clear','bare')}${button('apply','Apply','primary')}</div>`)
  on('#clearFilters',()=>{folder='';favoritesOnly=false;home()})
  on('#apply',()=>{folder=$('#folders').value;favoritesOnly=$('#favorites').checked;home()})
 })
 $('input[type=search]').oninput=ev=>{query=ev.target.value;searchLibrary()}
 on('#create',()=>editExam())
 on('#settings',()=>settings())
 on('#import',()=>importDialog())
 on('#extract',()=>importDialog(true))
 on('#today',dailyReview)
 on('#notesLink',()=>notebook())
 on('#historyLink',()=>report())
 on('#guide',()=>{popup('Quick guide',libraryGuide());on('#guideTemplate',templatePicker)})
 list();scrollTo(0,returning?libraryScroll:0)
}
function visibleExams(){
 return exams.filter(e=>(!folder||folder===e.folder)&&(!favoritesOnly||e.star)).sort((a,b)=>Number(!!b.star)-Number(!!a.star))
}
function searchLibrary(){
 const term=query.trim().toLowerCase()
 const results=$("#matches")
 results.scrollTop=0
 if(!term){results.innerHTML="";return}
 results.innerHTML=visibleExams().map(e=>{
  const hits=term?e.questions.filter(q=>[q.question,q.topic,q.scenario,q.code,q.explanation,q.ar,...q.options,answerText(q)].join(' ').toLowerCase().includes(term)):[]
  if(term&&!e.title.toLowerCase().includes(term)&&!hits.length)return ''
  return examRow(e,hits)
 }).join('')||'<p class="empty">No matches. Try another search or clear the filters.</p>'
}
function examRow(e,hits){
  const run=runs[e.id],n=e.questions.length
  const status=sessionStatus(run)
  const action=!run?'Study':run.done||run.deadline&&run.deadline<=Date.now()?'Results':'Resume'
  const count=run&&completedCount(run)
  return `<div class="row"  draggable="true" data-id="${e.id}">
  <span class="fileMark">${icon('paper')}</span><div class="grow"><button class="name start" data-do="setup">${esc(e.title)}</button><small>${e.star?'★ &nbsp;':''}${run&&!run.done?'':n+' question'+(n===1?'':'s')}${run&&!run.done?esc(status):status?' &nbsp;·&nbsp; '+esc(status):''}</small>
  ${run&&!run.done?`<progress aria-label="Session progress" value="${count}" max="${run.items.length}"></progress>`:''}
  ${hits.length?`<details><summary>${hits.length} matching questions</summary>${hits.map(q=>`<button class="review" data-hit="${q.id}">${esc(q.question)}<br><small>${esc(answerText(q))}</small></button>`).join('')}</details>`:''}</div>
  <button class="openExam" aria-label="${action} · ${esc(e.title)}" data-do="${run?'resume':'setup'}"><span>${action}</span>${icon('forward')}</button><button class="bare more" aria-label="Exam options" data-do="more">•••</button></div>`
 }
function list(){
 const mixed=!folder&&!favoritesOnly&&runs.combined
 $('#combined').innerHTML=mixed?`<div class="flex mix"><strong class="grow">${esc(mixed.title)}</strong>${button('continue',(mixed.done?'Results':'Resume')+icon('arrow'),'start')}</div>`:''
 on('#continue',()=>resume(mixed))
 searchLibrary()
 const shown=visibleExams()
 const rows=shown.map(e=>examRow(e,[]))
 const inline=new Map(),root=[]
 shown.forEach((e,i)=>{
  if(!rows[i])return
  if(e.folder){
   if(!inline.has(e.folder))inline.set(e.folder,[])
   inline.get(e.folder).push(rows[i])
  }else root.push(rows[i])
 })
 drawFolders(inline)
 $('section').innerHTML=root.join('')||(!exams.length?'<p class="empty">Create an exam or import a file to start studying.</p>':!shown.length&&favoritesOnly?'<p class="empty">No favorites here yet. Open exam options to add a favorite.</p>':'')
 $('#matches').onclick=$('#folderTray').onclick=$('section').onclick=ev=>{
  const b=ev.target.closest('button'),e=exams.find(e=>e.id===b?.closest('.row')?.dataset.id)
  if(!e)return
  if(b.dataset.hit)return setup(e,[b.dataset.hit])
  if(b.dataset.do==='resume')return resume(runs[e.id])
  if(b.dataset.do==='more')examMenu(e)
  if(b.dataset.do==='setup')setup(e)
 }
}
function addExams(rows,clearDraft){
 exams.unshift(...rows);saveLibrary(clearDraft)
 query=folder='';favoritesOnly=false;home()
}
function examMenu(e){
 popup('Exam settings',`<div class="examOptions">
 <form id="metadata">
 <div class="examFields"><label>Exam name<input required id="name" value="${esc(e.title)}"></label>
 <label>Folder<select id="folder">${option('','My exams',e.folder)}${folderNames().map(v=>option(v,v,e.folder)).join('')}</select></label></div>
 <div class="examActions">${button('newrun','Start exam','primary')}${button('edit',icon('book')+'Edit questions')}${button('analytics',icon('chart')+'Statistics')}</div>
 <div class="examLinks">${button('favorite',e.star?'★ Favorited':'☆ Favorite','bare')}${button('share','Share link','bare')}${button('export','Export JSON','bare')}</div>
 <details><summary>More tools</summary><div class="examTools">${button('copy','Duplicate exam')}${button('split','Split exam')}${button('dedup','Find duplicates')}</div></details>
 <div class="examBottom">${button('cancelExamSettings','Cancel','bare')}${button('remove',icon('trash')+'Delete exam','bare bad')}<button type="submit" class="primary">Save changes</button></div>
 </form></div>`,true)
 modal.querySelectorAll('#metadata button[id]').forEach(btn=>btn.type='button')
 const originalStar=e.star
 on('#cancelExamSettings',()=>{
  modal.close()
  if(e.star!==originalStar){
   e.star=originalStar
   saveLibrary()
   list()
  }
 })
 $('#metadata').onsubmit=ev=>{ev.preventDefault();e.title=$('#name').value.trim()||e.title;prefs.folders=folderNames();e.folder=$('#folder').value;if(runs[e.id])runs[e.id].title=e.title;saveLibrary();folder=e.folder;home()}
 on('#newrun',()=>setup(e))
 on('#analytics',()=>report(e))
 on('#export',()=>download(e.title,portable(e)))
 on('#share',()=>share(e))
 on('#edit',()=>editExam(e))
 on('#copy',()=>addExams([{...parseExam(portable(e)),title:e.title+' (copy)',format:'Copy'}]))
 on('#favorite',()=>{e.star=!e.star;saveLibrary();$('#favorite').textContent=e.star?'★ Favorited':'☆ Favorite';list()})
 on('#remove',()=>deleteExam(e))
 on('#split',()=>{
  const size=Number(prompt('Questions per new exam? The original is kept.',Math.ceil(e.questions.length/2)))
  if(!Number.isInteger(size)||size<1||size>=e.questions.length)return $('#error').textContent='Choose a size between 1 and '+(e.questions.length-1)+'.'
  addExams(seq(Math.ceil(e.questions.length/size)).map(i=>parseExam({...portable(e),title:`${e.title} · ${i+1}`,questions:portable(e).questions.slice(i*size,(i+1)*size)})))
 })
 on('#dedup',()=>{
  const seen=new Set(),unique=e.questions.filter(q=>{const k=signature(q);if(seen.has(k))return false;seen.add(k);return true})
  if(unique.length===e.questions.length)return $('#error').textContent='No duplicate prompts with matching options.'
  if(confirm(`Create a new copy without ${e.questions.length-unique.length} duplicates? The first answer is kept.`))addExams([parseExam(portable({...e,title:e.title+' · Unique',questions:unique}))])
 })
}
function dirs(){return `<datalist id="dirs">${folderNames().map(v=>option(v,v)).join('')}</datalist>`}
function invalidate(e){
 const ids=new Set(e.questions.map(q=>q.id))
 for(const [key,r] of Object.entries(runs))if(r.items.some(i=>ids.has(i.id)))delete runs[key]
 for(const id of ids)delete progress[id]
}
function toolsMenu(){
 popup('Library tools',`<p class="sub">Select exams to study together or merge into a new question bank.</p><div class="scroll">${exams.map((e,i)=>check('bank'+i,esc(e.title))).join('')}</div>
 ${check('unique','Skip duplicate questions when merging',true)}
 <div class="grid">${button('marathon','Marathon','primary')}${button('random','Random exam')}${button('merge','Merge exams')}${button('notes','Mistake notebook')}</div>
 <hr><div class="grid">${button('backup','Save backup')}${button('restore','Restore backup')}</div><input hidden type="file" id="restoreFile" accept=".json">`)
 const pick=fn=>()=>{
  const rows=exams.filter((e,i)=>$('#bank'+i).checked)
  if(!rows.length)return $('#error').textContent='Select at least one exam.'
  fn(rows)
 }
 for(const mode of ['Marathon','Random'])on('#'+mode.toLowerCase(),pick(rows=>setup(null,rows.flatMap(e=>e.questions.map(q=>q.id)),mode)))
 on('#merge',pick(rows=>{
  const title=prompt('New exam name','Merged exam')
  if(!title?.trim())return
  const media={},questions=[],seen=new Set()
  rows.forEach((e,i)=>{
   for(const [name,src] of Object.entries(e.media))media[i+'-'+name]=src
   for(const q of portable(e).questions){
    if($('#unique').checked&&seen.has(signature(q)))continue
    seen.add(signature(q))
    questions.push(JSON.parse(JSON.stringify(q).replaceAll('[[image:','[[image:'+i+'-')))
   }
  })
  addExams([parseExam({title,media,questions})])
 }))
 on('#notes',()=>notebook())
 on('#backup',()=>download('exam-backup',{version:2,exams,progress,runs,prefs,attempts}))
 on('#restore',()=>$('#restoreFile').click())
 $('#restoreFile').onchange=async ev=>{
  try{
   const b=JSON.parse(await ev.target.files[0].text())
   validateBackup(b)
   if(confirm('Replace your current library and study history with this backup?')){
    ;({exams,progress,runs,prefs,attempts}=b);updateSamples();saveLibrary();applyPrefs();home()
   }
  }catch{$('#error').textContent='Invalid backup. Choose a file made with Save backup.'}
 }
}
function validateBackup(b){
 const ids=new Set(),questions=new Map()
 if(b.version!==2||!Array.isArray(b.exams)||!Array.isArray(b.attempts)||!b.progress||!b.runs||!b.prefs)throw Error()
 for(const e of b.exams){
  if(typeof e.title!=='string'||typeof e.folder!=='string'||!e.media)throw Error()
  const parsed=parseExam(portable(e))
  for(const [j,q] of e.questions.entries()){
   const normalized=parsed.questions[j]
   normalized.id=q.id
   questions.set(q.id,normalized)
   e.questions[j]=normalized
  }
  for(const item of [e,...e.questions]){
   if(!/^[\w-]+$/.test(item.id)||ids.has(item.id)||Object.hasOwn(Object.prototype,item.id))throw Error()
   ids.add(item.id)
  }
 }
 for(const r of Object.values(b.runs)){
  if(!Number.isInteger(r.pos)||!r.items[r.pos]||!modes.includes(r.mode))throw Error()
  for(const i of r.items){
   const q=questions.get(i.id)
   if(!q||!Array.isArray(i.choices)||!Array.isArray(i.cut)||i.choices.length!==q.options.length)throw Error()
   const valid=n=>Number.isInteger(n)&&n>=0&&n<q.options.length
   if(!i.choices.every(valid)||!i.cut.every(valid))throw Error()
   if(q.type==='order'&&i.value&&(!Array.isArray(i.value)||!i.value.every(valid)))throw Error()
  }
 }
}
function readTable(source,title,ext){
 const lines=source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/^(?:#(?:separator|html|tags|columns| AI):[^\n]*\n)+/i,'')
 const first=lines.split('\n')[0]
 const sep=ext==='tsv'||first.includes('\t')?'\t':ext==='txt'?'|':first.includes(';')&&!first.includes(',')?';':','
 const rows=[]
 let row=[],field='',quoted=false
 for(let i=0;i<=lines.length;i++){
  const ch=lines[i]??'\n'
  if(ch==='"'&&(quoted||!field)){
   if(quoted&&lines[i+1]==='"'){field+='"';i++}
   else quoted=!quoted
  }else if(!quoted&&(ch===sep||ch==='\n')){
   row.push(field.trim());field=''
   if(ch==='\n'){if(row.some(Boolean))rows.push(row);row=[]}
  }else field+=ch
 }
 if(quoted)throw Error('Unclosed quotation mark in '+title)
 const keys=(rows[0]||[]).map(v=>v.toLowerCase().trim())
 const header=keys.some(k=>['question','front'].includes(k))&&keys.some(k=>['answer','back','correct'].includes(k))
 if(header)rows.shift()
 return parseExam(rows.map((r,i)=>{
  if(r.length<2)throw Error('Expected two or more columns on row '+(i+1))
  if(!header)return {front:r[0],back:r[1],explanation:r[2]||''}
  const get=(...names)=>r[keys.findIndex(k=>names.includes(k))]
  const options=keys.flatMap((key,j)=>{
   const match=key.match(/^(?:option[ _]?)?([a-h1-8])$/)
   if(!match||!r[j])return []
   const id=match[1]
   return [{text:r[j],explanation:get(id+'_explanation','explanation_'+id),ar:get(id+'_ar')}]
  })
  const key=get('answer','back','correct')
  const answer=options.length&&key?.includes(';')?key.split(';').map(v=>v.trim()):key
  return {question:get('question','front'),options,answer,explanation:get('explanation'),topic:get('topic'),ar:get('ar'),scenario:get('scenario'),code:get('code')}
 }),title)
}
async function readFile(file){
 const title=file.name.replace(/\.[^.]+$/,'')
 if(/\.apkg$/i.test(file.name)){
  const deck=await readAnki(file,title)
  return {...parseExam(deck),format:'Anki',skipped:deck.skipped}
 }
 const ext=file.name.split('.').pop().toLowerCase()
 if(['csv','tsv','txt'].includes(ext))return {...readTable(await file.text(),title,ext),format:ext.toUpperCase()}
 return parseExam(JSON.parse((await file.text()).replace(/^\uFEFF/,'')),title)
}
async function fetchDeck(url){
 const u=new URL(url,location.href)
 if(u.protocol!=='https:'&&!(u.origin===location.origin&&u.protocol==='http:'))throw Error('Use an HTTPS address.')
 const res=await fetch(u,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)})
 if(!res.ok)throw Error(`Could not load file (${res.status}).`)
 return readFile(new File([await res.blob()],u.pathname.split('/').pop()))
}
function tableTemplate(ext){
 const header=['question','A','B','C','D','answer','explanation','A_explanation','B_explanation','C_explanation','D_explanation','ar','topic']
 const rows=mockExam.questions.map(q=>[q.question,...q.options.map(o=>o.text),letter(q.answer),q.explanation,...q.options.map(o=>o.explanation),q.ar,q.topic])
 const sep=ext==='csv'?',':ext==='txt'?'|':'\t'
 const instructions=[
  'Create an exam from the topic or study material the user provides. Ask for missing topic and question count.',
  'Replace the example rows with new questions. Return only the header and data rows without comments or Markdown.',
  'Keep the exact 13 columns below. Use UTF-8 and separate fields with '+({csv:'a comma',tsv:'a literal tab',txt:'a vertical bar (|)'})[ext]+'.',
  'Use one row per question. Quote fields containing the separator or double quotes. Escape a double quote by doubling it.',
  'Write four distinct options in A through D. Put the correct letter in answer. For multiple correct choices use A;C for example.',
  'In explanation teach the reasoning in English. In A_explanation through D_explanation explain why each option is right or wrong.',
  'Use ar for the Arabic explanation and topic for a short category. Keep unused fields empty without removing their separators.',
  'Verify that the answer key agrees with all explanations before returning the file.'
 ].map(line=>'# AI: '+line).join('\r\n')
 return instructions+'\r\n'+[header,...rows].map(row=>row.map(s=>s.includes(sep)||/["\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s).join(sep)).join('\r\n')
}
async function readBatch(files,extract){
  const rows=[],errors=[]
  for(const f of files){
   try{const e=await readFile(f);rows.push(extract?{...e,fileName:f.name}:e);if(!extract&&e.skipped)errors.push(`${e.title}: ${e.skipped} notes skipped`)}
   catch(err){errors.push((f.name||'URL')+' — '+err.message)}
  }
  return {rows,errors}
}
function importDialog(extract=false){
 popup(extract?'Convert to JSON':'Import exams',`<div class="importPanel">
 ${extract?'<p class="sub">Turn one or more files into a single JSON exam. Your library stays unchanged.</p>':''}
 <input hidden id="files" type="file" multiple accept=".apkg,.json,.csv,.tsv,.txt">
 <button class="drop">${icon('upload')}<strong>Choose files</strong><span>or drag and drop them here</span>
 <small>Anki (.apkg) · JSON · CSV · TSV · TXT</small></button>
 <div class="templateBar"><select aria-label="Template format" id="templateFormat">
 ${['json','csv','tsv','txt'].map(ext=>`<option value="${ext}">${ext.toUpperCase()}</option>`).join('')}
 </select>${button('getTemplate','Download template','bare')}</div></div>`,true)
 const drop=$('.drop')
 if(extract)modal.querySelector('.templateBar').hidden=true
 async function read(files){
  if(drop.disabled)return
  drop.disabled=true;drop.textContent='Reading…'
  const {rows,errors}=await readBatch(files,extract)
  if(!drop.isConnected||!modal.open)return
  if(extract&&rows.length)return extractionResult(rows,errors)
  if(rows.length){
   addExams(rows)
   const summary='Imported '+rows.length+(rows.length===1?' exam':' exams')
   if(errors.length)popup(summary,'<p>These files could not be imported.</p><p class="fileErrors">'+esc(errors.join('\n'))+'</p>')
   else notice(summary)
  }
  else{importDialog(extract);$('#error').textContent=errors.join('\n')}
 }
 drop.onclick=()=>$('#files').click()
 $('#files').onchange=ev=>read([...ev.target.files])
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')}
 drop.ondragleave=()=>drop.classList.remove('over')
 drop.ondrop=e=>{e.preventDefault();read([...e.dataTransfer.files])}
 on('#getTemplate',()=>downloadTemplate($('#templateFormat').value))
}
function examTemplate(exam){
 const questions=exam.questions.map(q=>{
  const options=q.options.map((text,i)=>{
   const note=q.optionExplanations?.[i]
   return {text,explanation:note?.en||'',...(note?.ar?{ar:note.ar}:{})}
  })
  const item={topic:q.topic,question:q.question,options,answer:q.answer,explanation:q.explanation,ar:q.ar}
  if(q.type!=='single')item.type=q.type
  for(const key of ['pairs','scenario','image','code'])if(q[key])item[key]=q[key]
  return item
 })
 const output={title:exam.title,questions}
 if(Object.keys(exam.media||{}).length)output.media=exam.media
 return output
}
function extractionResult(rows,errors,title){
 const exam=rows.length===1?portable(rows[0]):{title:'Combined exam',folder:'',questions:[],media:{}}
 if(rows.length>1)rows.forEach((row,i)=>{
  for(const [name,data] of Object.entries(row.media))exam.media[i+'-'+name]=data
  for(const q of portable(row).questions){
   const mapped=JSON.stringify(q,(_,v)=>typeof v==='string'?v.replaceAll('[[image:','[[image:'+i+'-'):v)
   exam.questions.push(JSON.parse(mapped))
  }
 })
 const count=exam.questions.length
 popup('Import & extract',`<p>${count} question${count===1?'':'s'} extracted from ${rows.length} file${rows.length===1?'':'s'}.</p>
 <div class="extractFiles">${rows.map((row,i)=>`<div class="extractFile">
 <div><strong>${esc(row.fileName)}</strong><small>${row.questions.length} question${row.questions.length===1?'':'s'}${row.skipped?' · '+row.skipped+' notes skipped':''}</small></div>
 <button class="bare" data-remove-file="${i}" aria-label="Remove ${esc(row.fileName)}" title="Remove from extraction">${icon('trash')}</button></div>`).join('')}</div>
 <label>Exam name<input id="extractTitle" value="${esc(title??exam.title)}"></label>
 <details class="extractPreview"><summary>Preview questions</summary>
 <ol>${exam.questions.map(q=>`<li dir="auto">${esc(q.question)}<small dir="auto">${esc(answerText(q))}</small></li>`).join('')}</ol></details>
 ${errors.length?`<p class="bad">${errors.map(esc).join('<br>')}</p>`:''}
 <div class="flex end"><input hidden id="files" type="file" multiple accept=".apkg,.json,.csv,.tsv,.txt">${button('extractAgain','＋ Add files','bare')}${button('extractJSON','Download JSON','primary')}</div>`,true)
 modal.querySelectorAll('[data-remove-file]').forEach(btn=>btn.onclick=()=>{
  const name=$('#extractTitle').value
  rows.splice(Number(btn.dataset.removeFile),1)
  if(!rows.length)return importDialog(true)
  extractionResult(rows,errors,name===exam.title?undefined:name)
 })
 const input=$('#files')
 on('#extractAgain',()=>input.click())
 async function append(files){
  if(!files.length||input.disabled)return
  input.disabled=true
  $('#extractAgain').textContent='Reading…'
  modal.querySelectorAll('button:not(#close)').forEach(btn=>btn.disabled=true)
  const batch=await readBatch(files,true)
  if(!input.isConnected||!modal.open)return
  const name=$('#extractTitle').value
  extractionResult(rows.concat(batch.rows),batch.errors,name===exam.title?undefined:name)
 }
 input.onchange=()=>append([...input.files])
 const area=modal.querySelector('.extractFiles')
 area.ondragover=ev=>ev.preventDefault()
 area.ondrop=ev=>{ev.preventDefault();append([...ev.dataTransfer.files])}
 on('#extractJSON',()=>{
  exam.title=$('#extractTitle').value.trim()||exam.title
  download(exam.title,examTemplate(exam))
 })
}
function templatePicker(){
 popup('Download template',`<div class="grid">${['json','csv','tsv','txt'].map(ext=>button('download-'+ext,ext.toUpperCase())).join('')}</div>`)
 for(const ext of ['json','csv','tsv','txt'])on('#download-'+ext,()=>downloadTemplate(ext))
}
function downloadTemplate(ext){
  if(ext==='json')return download('exam-template',mockExam)
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([tableTemplate(ext)],{type:'text/plain;charset=utf-8'}))
  a.download='exam-template.'+ext
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function share(e){
 const base=location.href.split('#')[0]
 const data=fflate.zipSync({exam:fflate.strToU8(JSON.stringify(portable(e)))})
 const url=e.path?base+'#bank='+encodeURIComponent(e.path):data.length<48000?base+'#exam='+btoa(String.fromCharCode(...data)):''
 popup('Share exam',`<p>Links include questions and answers only. Anyone with the link can read them.</p>
 ${location.protocol==='file:'?'<p class="sub">This local link works at the same file path. Export JSON for other devices until the site is hosted.</p>':''}
 ${url?`<textarea readonly id="shareUrl">${esc(url)}</textarea>${button('copyLink','Copy link','primary')}`:'<p>This exam is too large for a link. Share the exported JSON file.</p>'}${button('json','Export JSON','link')}`)
 on('#json',()=>download(e.title,portable(e)))
 on('#copyLink',async()=>{$('#shareUrl').select();try{await navigator.clipboard.writeText(url);$('#copyLink').textContent='Copied'}catch{$('#error').textContent='Use Ctrl+C to copy the selected link.'}})
}
function readLink(){
 const hash=location.hash
 if(!hash.startsWith('#exam=')||modal.open)return
 try{
  const data=Uint8Array.from(atob(hash.slice(6)),c=>c.charCodeAt(0))
  const raw=fflate.unzipSync(data,{filter:f=>f.name==='exam'&&f.originalSize<5000000}).exam
  const e=parseExam(JSON.parse(fflate.strFromU8(raw)))
  popup('Shared exam',`<p>${esc(e.title)} · ${e.questions.length} questions</p>${button('accept','Add to library','primary')}`)
  on('#accept',()=>{history.replaceState(null,'',location.href.split('#')[0]);addExams([e])})
 }catch{notice('This exam link is invalid or too large.')}
}
async function loadManifest(){
 if(location.protocol==='file:')return
 try{
  const paths=await (await fetch('exams/manifest.json')).json()
  for(const path of paths){
   if(typeof path!=='string'||!/^[^/\\?#]+\.(json|apkg)$/i.test(path))continue
   if(!prefs.hiddenFiles?.includes(path)&&!exams.some(e=>e.path===path)){
    try{const e=await fetchDeck('exams/'+encodeURIComponent(path));e.path=path;exams.push(e);saveLibrary();if(!active)list()}catch{notice('Could not read '+path)}
   }
   const found=exams.find(e=>e.path===path)
   if(found&&location.hash==='#bank='+encodeURIComponent(path)&&!active)setup(found)
  }
 }catch{notice('Hosted exam list unavailable. Saved exams are still accessible.')}
}



function folderNames(){
 const saved=Array.isArray(prefs.folders)?prefs.folders:[]
 return [...new Set([...saved,...exams.map(e=>e.folder)].filter(v=>typeof v==='string'&&v.trim()))].sort((a,b)=>a.localeCompare(b))
}
function createFolder(){
 popup('Create folder',`<form id="newFolder"><label>Folder name<input id="folderName" required maxlength="100" autocomplete="off" placeholder="e.g. Networking"></label><div class="end">${button('cancelFolder','Cancel','bare')}<button class="primary">Create folder</button></div></form>`)
 $('#folderName').focus()
 on('#cancelFolder',()=>modal.close())
 $('#newFolder').onsubmit=event=>{
  event.preventDefault()
  const name=$('#folderName').value.trim()
  if(!name)return $('#error').textContent='Enter a folder name.'
  const names=folderNames()
  if(names.some(v=>v.toLowerCase()===name.toLowerCase()))return $('#error').textContent='That folder already exists.'
  prefs.folders=[...names,name]
  saveStudy();home()
 }
}
function folderSettings(name){
 const members=exams.filter(e=>e.folder===name)
 const count=members.length+' '+(members.length===1?'exam':'exams')
 popup('Folder settings',`<form id="renameFolder">
  <label>Folder name<input id="folderName" maxlength="100" required value="${esc(name)}"></label>
  <div class="end"><button class="primary">Rename</button></div></form>
  <hr><div class="folderActions">
  ${button('keepExams',members.length?'Delete folder only':'Delete folder')}
  ${members.length?`<small>Move ${count} back to My exams and keep all progress.</small>
  ${button('deleteContents','Delete folder and exams','danger')}
  <small>Delete ${count} and their saved progress.</small>`:''}</div>`)
 $('#renameFolder').onsubmit=ev=>{
  ev.preventDefault()
  const next=$('#folderName').value.trim()
  if(!next)return $('#error').textContent='Enter a folder name.'
  const names=folderNames()
  if(names.some(v=>v!==name&&v.toLowerCase()===next.toLowerCase()))return $('#error').textContent='That folder already exists.'
  prefs.folders=names.map(v=>v===name?next:v)
  for(const e of members)e.folder=next
  if(expandedFolders.delete(name))expandedFolders.add(next)
  if(folder===name)folder=next
  saveLibrary();home()
 }
 function remove(withContents){
  const warning=withContents
   ?`Delete “${name}” and ${count}? This permanently removes their progress and any combined session using them.`
   :`Delete “${name}”?${members.length?' All exams and progress will stay in My exams.':''}`
  if(!confirm(warning))return
  prefs.folders=folderNames().filter(v=>v!==name)
  if(withContents)removeExams(members)
  else for(const e of members)e.folder=''
  expandedFolders.delete(name)
  if(folder===name)folder=''
  saveLibrary();home()
 }
 on('#keepExams',()=>remove(false))
 on('#deleteContents',()=>remove(true))
}
function moveExam(e,name){
 if(e.folder===name)return
 const previous=e.folder
 prefs.folders=folderNames()
 e.folder=name
 saveLibrary();list()
 notice(name?`Moved to ${name}`:`Moved out of ${previous}`)
}
function drawFolders(inline){
 const tray=$('#folderTray'),names=folderNames()
 tray.hidden=!names.length
 if(!names.length){tray.innerHTML='';return}
 const targets=names.filter(name=>(!folder||folder===name)&&(!favoritesOnly||inline.has(name)))
 tray.innerHTML=targets.map((name,i)=>{
  const total=exams.filter(e=>e.folder===name).length
  const matches=inline.get(name)||[]
  const open=expandedFolders.has(name)||name===folder||!!(favoritesOnly&&matches.length)
  return `<div class="folderRow"><button class="folderTarget" data-folder="${i}" aria-expanded="${open}" aria-label="Folder: ${esc(name)}, ${total} ${total===1?'exam':'exams'}">
   <svg class="folderIcon" aria-hidden="true" viewBox="0 0 32 28" fill="currentColor">
    <path opacity=".62" d="M2 6a3 3 0 0 1 3-3h7l4 4h11a3 3 0 0 1 3 3v12H2Z"/>
    <path d="${open?'M2 23l3-10a2 2 0 0 1 2-1.5h23l-3 11a3 3 0 0 1-3 2H4Z':'M2 11h28v11a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3Z'}"/>
   </svg>
   <span>${esc(name)}</span><small>${total} ${total===1?'exam':'exams'}</small>${icon('arrow')}
  </button><button class="folderSettings" data-settings="${i}" title="Folder settings" aria-label="Folder settings for ${esc(name)}">${icon('cog')}</button></div>
  <div class="folderContents" ${open?'':'hidden'}>${matches.join('')||'<small>'+(total?'No matching exams.':'This folder is empty.')+'</small>'}</div>`
 }).join('')
 const section=main
 let dragged
 const reset=()=>{
  dragged=null
  $('.library-heading h1').classList.remove('over','dropHome')
  section.querySelector('.dragging')?.classList.remove('dragging')
  tray.querySelectorAll('.over').forEach(b=>b.classList.remove('over'))
 }
 section.ondragstart=ev=>{
  const row=ev.target.closest('.row')
  dragged=exams.find(e=>e.id===row?.dataset.id)
  if(!dragged)return
  if(dragged.folder) $('.library-heading h1').classList.add('dropHome')
  ev.dataTransfer.effectAllowed='move'
  ev.dataTransfer.setData('application/x-exam-id',dragged.id)
  row.classList.add('dragging')
 }
 section.ondragend=reset
 tray.querySelectorAll('.folderSettings').forEach(b=>{
  b.onclick=()=>folderSettings(targets[b.dataset.settings])
 })
 ;[$('.library-heading h1'),...tray.querySelectorAll('[data-folder]')].forEach(b=>{
  const target=targets[b.dataset.folder]||''
  b.onclick=()=>{
   if(!target)return
   const content=b.closest('.folderRow').nextElementSibling
   content.hidden=!content.hidden
   b.setAttribute('aria-expanded',!content.hidden)
   if(content.hidden)expandedFolders.delete(target)
   else expandedFolders.add(target)
  }
  b.ondragover=ev=>{
   if(!dragged||dragged.folder===target)return
   ev.preventDefault();ev.dataTransfer.dropEffect='move';b.classList.add('over')
  }
  b.ondragleave=ev=>{if(!b.contains(ev.relatedTarget))b.classList.remove('over')}
  b.ondrop=ev=>{
   if(!dragged)return
   ev.preventDefault()
   const e=dragged;reset();moveExam(e,target)
  }
 })
}
function removeExams(rows){
 const ids=new Set(rows.map(e=>e.id))
 for(const e of rows){
  if(e.path)prefs.hiddenFiles=[...(prefs.hiddenFiles||[]),e.path]
  invalidate(e)
 }
 exams=exams.filter(e=>!ids.has(e.id))
 attempts=attempts.filter(a=>!ids.has(a.key))
}
function deleteExam(e){
 if(!confirm(`Delete “${e.title}” and its progress? This also clears any combined session using it.`))return
 prefs.folders=folderNames()
 removeExams([e])
 saveLibrary();home()
}


function libraryGuide(){
 const topics=[
  ['Importing','Click <b>Import</b> and choose your files.','Anki · JSON · CSV · TSV · TXT','Use a template to format questions and explanations before importing.',button('guideTemplate','↓ Download template','link')],
  ['Start','Click an exam and choose a mode.','<b>Practice</b> gives instant feedback.<br><b>Exam</b> shows results at the end.','Choose <b>Resume</b> to continue immediately or select the exam title to start a new attempt.'],
  ['Creating an exam','Click <b>Create exam</b>. Set a name and question count.','Add questions and mark the correct answers.','<b>Save draft</b> to finish later.<br><b>Save exam</b> when ready.'],
  ['Exam settings','<b>In the library</b> · Click <b>•••</b> to edit or share.','<b>Before starting</b> · Set a timer or shuffle questions and answers.','<b>During an exam</b> · Choose <b>Finish</b> to review unanswered and flagged questions before scoring.'],
  ['Navigation & flags','Click a number to jump to a question. Press <b>F</b> to flag it.','Use the note icon to save a reminder. Find it in <b>Mistakes &amp; notes</b>.<br>Choose <b>Advanced → Practice set → Flagged</b> to revisit flagged questions.'],
  ['Flashcards','Try to recall the answer, then press <b>Space</b> to reveal it.','Choose <b>Got it</b> or <b>Missed it</b> to move to the next card.'],
  ['Search & folders','Search for an exam, question or answer. Matches appear below the search bar.','Click <b>Create folder</b>, then drag exams into it.'],
  ['Review & progress','Open <b>Settings → Library</b>.','Choose <b>Practice due questions</b> for a study session, <b>Missed questions &amp; notes</b> to review answers, or <b>Scores &amp; history</b> for past results.'],
  ['Backups','Open <b>Settings → Library tools</b> on the home screen.','Choose <b>Save backup</b> to download your exams and progress. Use <b>Restore backup</b> to load that file.']
 ]
 return `<div class="libraryGuide"><div>${topics.map(([title,...steps],i)=>`<details name="guideTopic" ${i===0?'open':''}><summary>${title}</summary>${steps.map(step=>`<p>${step}</p>`).join('')}</details>`).join('')}</div></div>`
}




