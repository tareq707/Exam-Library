function editorWarning(title,message,action='Continue',cancel='Change',draftOptions=false){
 return new Promise(resolve=>{
  const box=document.createElement('dialog')
  box.className='editorWarning'
  box.setAttribute('aria-labelledby','warningTitle')
  box.innerHTML=`<h2 id="warningTitle">${esc(title)}</h2><p>${esc(message)}</p>
   <form method="dialog" class="end flex"><button autofocus value="cancel">${esc(cancel)}</button>
   ${draftOptions?'<button value="change">Change</button><button value="draft">Save draft</button>':''}
   ${action?`<button class="primary" value="continue">${esc(action)}</button>`:''}</form>`
  document.body.append(box)
  box.onclose=()=>{box.remove();resolve(draftOptions?box.returnValue:box.returnValue==='continue')}
  box.showModal()
 })
}
async function incompleteExam(message,field=null,action=""){
 const choice=await editorWarning('Exam not ready',message,action,'Cancel',true)
 if(choice==='draft')$('#saveDraft').click()
 if(choice==='change'){
  const empty=[...modal.querySelectorAll('.choiceText')].find(input=>!input.value.trim())
  const target=field||(!$('#question').value.trim()?$('#question'):empty||$('#fields input, #fields textarea, #fields select'))
  target?.focus()
 }
 return choice==='continue'
}

const editorDrafts=new Map()
function editExam(original){
 const legacy='editorDraft:'+(original?.id||'new')
 const entries=[...editorDrafts].filter(([key,item])=>key===legacy||item.source===(original?.id??null))
  .sort((a,b)=>(b[1].savedAt||0)-(a[1].savedAt||0))
 if(!entries.length)return openEditor(original)
 popup('Saved drafts',`<div class="draftPicker">
  ${button('newDraft',icon('plus')+(original?'Start from saved exam':'Create new exam'),'primary')}
  ${entries.map(([,item],index)=>{
   const title=item.draft.title||item.draft.questions.find(q=>q.question)?.question||'Untitled exam'
   const date=item.savedAt?new Date(item.savedAt).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):''
   return `<div class="draftEntry"><button class="draftRow" data-draft="${index}"><span><strong>${esc(title)}</strong>
    <small>Question ${item.pos+1} of ${item.draft.questions.length}${date?' · '+esc(date):''}</small></span>${icon('arrow')}</button>
    <button class="draftDelete" data-remove-draft="${index}" aria-label="Delete draft ${esc(title)}" title="Delete draft">${icon('trash')}</button></div>`
  }).join('')}
 </div>`)
 on('#newDraft',()=>openEditor(original))
 modal.querySelectorAll('[data-remove-draft]').forEach(btn=>btn.onclick=async()=>{
  const [key]=entries[btn.dataset.removeDraft]
  const row=btn.closest('.draftEntry')
  if(!await editorWarning('Delete draft?',row.querySelector('strong').textContent+' will be permanently deleted.','Delete draft','Cancel'))return
  try{
   const tx=db.transaction('data','readwrite')
   tx.objectStore('data').delete(key)
   btn.disabled=true
   tx.onabort=()=>{btn.disabled=false;storageError()}
   tx.oncomplete=()=>{
    editorDrafts.delete(key)
    row.remove()
    if(modal.open&&$('.draftPicker')&&!$('.draftEntry'))$('#newDraft').insertAdjacentHTML('afterend','<small>No saved drafts.</small>')
   }
  }catch{storageError()}
 })
 modal.querySelectorAll('[data-draft]').forEach(btn=>btn.onclick=()=>openEditor(original,entries[btn.dataset.draft][0]))
}
function openEditor(original,key='editorDraft:slot:'+uid()){
 const saved=editorDrafts.get(key)
 const resume=!!saved
 const draft=resume?structuredClone(saved.draft):original?portable(original):{title:'',folder:'',questions:[{}]}
 let pos=resume?saved.pos:0,revision=0,lastSaved=0
 function changed(){revision++}
 async function leaveEditor(){
  if(revision===lastSaved||await editorWarning('Discard unsaved changes?','Choose Keep editing to return and save a draft.','Discard changes','Keep editing'))modal.close()
 }
 function showEditor(){
  const q=draft.questions[pos]
  popup(original?'Edit exam':'Create exam',`<div class="builder">
  <div class="grid"><label>Exam name<input id="title" placeholder="Name your exam" value="${esc(draft.title)}"></label><label>Folder (optional)<input list="dirs" placeholder="My exams" id="folder" value="${esc(draft.folder)}"></label>${dirs()}<label>Questions<input type="number" id="editCount" min="1" max="1000" value="${draft.questions.length}"></label></div>
  <div class="numbers editNumbers" aria-label="Jump to question"></div>
  <div class="editNav">
   <strong>Question</strong>
   <select id="type" aria-label="Question type">${optionsFor(types,q.type)}</select>
   ${button('delete','Remove','bare bad')}
  </div>
  <label class="promptLabel"><textarea aria-label="Question" id="question" rows="2" placeholder="Type your question here…" dir="auto">${esc(q.question||'')}</textarea></label>
  <div id="fields"></div>
  <details ${q.explanation||q.topic||q.ar||q.code||q.image||q.scenario?'open':''}><summary>Explanation &amp; extras</summary>
  <label>Explanation (optional)<textarea rows="2" id="explanation" placeholder="Why is this answer correct?" dir="auto">${esc(q.explanation||'')}</textarea></label>
  <label>Topic<input id="topic" value="${esc(q.topic||'')}"></label>
  <label>Arabic explanation<textarea id="ar" dir="rtl">${esc(q.ar||'')}</textarea></label>
  <label>Shared scenario (reuse the same text on related questions)<textarea id="scenario" list="scenarios">${esc(q.scenario||'')}</textarea></label>
  ${pos?button('reuse','Use previous scenario','link'):''}
  <label>Code<textarea id="code">${esc(q.code||'')}</textarea></label>
  <label>Illustration<input type="file" id="image" accept="image/png,image/jpeg,image/gif,image/webp"></label><div id="preview">${picture(q.image)}</div>${button('clear','Clear image','bare')}</details>
  <div class="editFooter">${button('cancelEditor','Cancel','bare')}${button('saveDraft','Save draft')}${button('saveExam','Save exam','primary')}</div></div>`,true)
  $('.builder').addEventListener('input',changed)
  $('.builder').addEventListener('click',ev=>{
   if(ev.target.closest('#moreChoice,.choiceLine button,#addQuestion,#reuse,#clear'))changed()
  },true)
  modal.oncancel=ev=>{ev.preventDefault();leaveEditor()}
  on('#close',leaveEditor)
  on('#cancelEditor',leaveEditor)
  on('#saveDraft',()=>{
   remember()
   const btn=$('#saveDraft'),version=revision
   try{
    const snapshot=structuredClone({draft,pos,source:original?.id??null,savedAt:Date.now()})
    const tx=db.transaction('data','readwrite')
    tx.objectStore('data').put(snapshot,key)
    btn.disabled=true
    tx.onabort=()=>{btn.disabled=false;storageError()}
    tx.oncomplete=()=>{
     editorDrafts.set(key,snapshot)
     btn.disabled=false
     lastSaved=version
     btn.textContent='Draft saved ✓'
     setTimeout(()=>btn.textContent='Save draft',1800)
    }
   }catch{storageError()}
  })
  const choiceType=t=>t==='single'||t==='multiple'
  let choices=choiceType(q.type)&&q.options.length?q.options.slice():['','']
  let correct=choiceType(q.type)&&q.options.length?[].concat(q.answer):[]
  if(q.pending){choices=q.pending.choices;correct=q.pending.correct}
  function fields(){
   const t=$('#type').value,box=$('#fields')
   if(choiceType(t)){
    if(t==='single')correct=correct.slice(0,1)
    box.innerHTML=`<div class="answerHint"><b>Answers</b> ${t==='single'?'Select one correct answer':'Check all correct answers'}</div>
     ${choices.map((text,n)=>`<div class="choiceLine">
      <input type="${t==='single'?'radio':'checkbox'}" name="correct" aria-label="Mark ${letter(n)} correct" ${correct.includes(n)?'checked':''}>
      <input class="choiceText" dir="auto" aria-label="Answer ${letter(n)}" placeholder="Answer ${letter(n)}" value="${esc(text)}">
      <button type="button" class="bare" aria-label="Remove answer ${letter(n)}" ${choices.length<=2?'disabled':''}>×</button></div>`).join('')}
     ${button('moreChoice','＋ Add answer','link')}`
    function focusAt(n){fields();box.querySelectorAll('.choiceText')[n].focus()}
    box.querySelectorAll('.choiceLine').forEach((row,n)=>{
     const [mark,input,remove]=row.children
     mark.onchange=()=>{correct=t==='single'?[n]:mark.checked?[...correct,n]:correct.filter(v=>v!==n)}
     input.oninput=()=>choices[n]=input.value
     input.onkeydown=ev=>{
      if(ev.key!=='Enter'||ev.isComposing)return
      ev.preventDefault()
      if(n===choices.length-1)choices.push('')
      focusAt(n+1)
     }
     input.onpaste=ev=>{
      const lines=ev.clipboardData.getData('text').trim().split(/\r?\n/).filter(Boolean)
      if(lines.length<2)return
      ev.preventDefault()
      lines.forEach((v,j)=>choices[n+j]=v)
      focusAt(n+lines.length-1)
     }
     remove.onclick=()=>{
      choices.splice(n,1)
      correct=correct.filter(v=>v!==n).map(v=>v>n?v-1:v)
      fields()
     }
    })
    on('#moreChoice',()=>{choices.push('');focusAt(choices.length-1)})
    return
   }
   const ans=q.type===t?q.answer:null
   if(t==='boolean')box.innerHTML=`<label>Correct answer<select id="answer">${option(0,'True',ans)}${option(1,'False',ans)}</select></label>`
   else if(t==='match'||t==='order'){
    const list=q.pending||q.type!==t||!q.options.length?[]:t==='match'?q.pairs.map(p=>p.join(' | ')):ans.map(i=>q.options[i])
    box.innerHTML=`<label>${t==='match'?'Pairs, one per line (left | right)':'Items in correct order, one per line'}<textarea rows="4" id="choices">${esc(list.join('\n'))}</textarea></label>`
   }else box.innerHTML=`<label>${t==='card'?'Back of card':'Correct answer'}<textarea id="answer" dir="auto">${esc(ans??'')}</textarea></label>`
  }
  fields();$('#type').onchange=fields
  if(q.pending){
   for(const [key,value] of Object.entries(q.pending.values))$('#'+key).value=value
   if(q.pending.details)$('.builder details').open=true
  }
  on('#reuse',()=>$('#scenario').value=draft.questions[pos-1].scenario||'')
  $('#image').onchange=ev=>{
   const file=ev.target.files[0];if(!file)return
   const reader=new FileReader()
   reader.onload=()=>{q.image=reader.result;if(q===draft.questions[pos])$('#preview').innerHTML=picture(q.image)}
   reader.readAsDataURL(file)
  }
  on('#clear',()=>{q.image='';$('#preview').innerHTML=''})
  function storeDraft(){
   
   draft.title=$('#title').value.trim();draft.folder=$('#folder').value.trim()
   if(!$('#question').value.trim())return fail('Enter a question first.')
   const type=$('#type').value,options=($('#choices')?.value||'').split('\n').map(s=>s.trim()).filter(Boolean)
   const r={type,options,image:q.image}
   if(choiceType(type)){
    const filled=choices.map((text,n)=>({text:text.trim(),n})).filter(v=>v.text)
    if(filled.length<2)return fail('Enter at least two answers.')
    if(!correct.length||correct.some(n=>!choices[n].trim()))return fail('Select a filled answer as correct.')
    options.push(...filled.map(v=>v.text))
    r.answer=filled.flatMap((v,n)=>correct.includes(v.n)?[n]:[])
   }
   if(q.optionExplanations&&type===q.type){
    r.optionExplanations=(type==='boolean'?q.options:options).map(text=>q.optionExplanations[q.options.indexOf(text)])
   }
   for(const name of ['question','scenario','topic','code','explanation','ar'])r[name]=$('#'+name).value.trim()
   const value=$('#answer')?.value.trim()
   if(type==='match')r.pairs=options.map(s=>s.split('|').map(x=>x.trim()))
   else if(type==='boolean')r.answer=+value
   else if(type!=='order'&&!choiceType(type))r.answer=value
   if(!r.question)return fail('Enter a question first.')
   try{draft.questions[pos]=portable(parseExam([r])).questions[0];return true}
   catch{return fail(({match:'Use a separate line for each pair, with a | between the two parts. Each answer must be unique.',order:'Enter at least two different items, one per line.',blank:'Enter the correct answer.',card:'Enter the back of the flashcard.'})[type]||'Use distinct answer choices and mark the correct answer.')}
  }
  let issue=''
  function fail(message){
   issue=message
   return false
  }
  function remember(){
   if(storeDraft())return
   const values={}
   for(const field of modal.querySelectorAll('textarea,#topic,select#answer'))values[field.id]=field.value
   Object.assign(q,{type:$('#type').value,options:q.options||[],question:values.question,scenario:values.scenario,
    pending:{values,choices,correct,details:$('.builder details').open}})
   return issue
  }
  function move(index){
   remember()
   if(index===draft.questions.length)draft.questions.push({type:$('#type').value,options:[]})
   pos=index
   showEditor()
   $('#question').focus({preventScroll:true})
  }
  const count=$('#editCount'),bar=$('.editNumbers')
  function drawNumbers(){
   const total=draft.questions.length
   count.value=total
   $('.editNav strong').textContent=total===1?'Question':'Question '+(pos+1)
   bar.hidden=false
   $('#delete').hidden=total===1
   bar.innerHTML=draft.questions.map((item,i)=>{
    const ready=item.question&&!item.pending
    return `<span class="editNumber"><button type="button" class="num ${ready?'correct':''}" data-index="${i}" aria-label="Question ${i+1}" ${i===pos?'aria-current="step"':''}>${i+1}</button><button type="button" class="trashQuestion" data-remove="${i}" aria-label="${total===1?'Reset':'Delete'} question ${i+1}" title="${total===1?'Reset':'Delete'} question ${i+1}">${icon('trash')}</button></span>`
   }).join('')
   bar.insertAdjacentHTML('beforeend','<button type="button" id="addQuestion" class="num" aria-label="Add question" title="Add question">+</button>')
   const selected=bar.children[pos]
   bar.scrollLeft=selected.offsetLeft-bar.offsetLeft-(bar.clientWidth-selected.offsetWidth)/2
  }
  bar.onclick=ev=>{
   if(ev.target.closest("#addQuestion"))return move(draft.questions.length)
   const trash=ev.target.closest('[data-remove]')
   if(trash)return removeQuestion(+trash.dataset.remove)
   const index=ev.target.dataset.index
   if(index!=null&&+index!==pos)move(+index)
  }
  count.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();count.blur()}}
  count.onchange=async()=>{
   const total=count.valueAsNumber
   if(!count.value||!count.checkValidity()){
    count.value=draft.questions.length
    return editorWarning('Invalid question count','Choose a whole number from 1 to 1,000. The previous count has been kept.','Keep previous count').then(keep=>{if(!keep)count.select()})
   }
   if(total<draft.questions.length){
    if(!await editorWarning('Reduce question count?','Questions after number '+total+' will be removed, including any answers you entered.','Remove questions','Cancel'))return drawNumbers()
    draft.questions.length=total
    if(pos>=total){
     draft.title=$('#title').value;draft.folder=$('#folder').value
     pos=total-1
     return showEditor()
    }
   }
   while(draft.questions.length<total)draft.questions.push({type:$('#type').value,options:[]})
   drawNumbers()
  }
  drawNumbers()
  $('#delete').hidden=draft.questions.length===1
  on('#delete',()=>removeQuestion(pos))
  async function removeQuestion(index){
   const item=draft.questions[index]
   const filled=index===pos?$('#question').value.trim()||choices.some(Boolean)||$('#answer')?.value||$('#choices')?.value||$('#explanation').value||item.image:item.question||item.pending||item.image
   if(filled&&!await editorWarning('Remove question '+(index+1)+'?','This also removes its answers and explanation.','Remove','Keep question'))return
   changed()
   if(draft.questions.length===1){
    draft.title=$('#title').value
    draft.folder=$('#folder').value
    draft.questions[0]={}
    showEditor()
    $('#question').focus()
    return
   }
   remember()
   draft.questions.splice(index,1)
   if(index<pos)pos--
   pos=Math.min(pos,draft.questions.length-1)
   showEditor()
  }
  on('#saveExam',async()=>{
   const problem=remember()
   const complete=draft.questions.filter(item=>item.question&&!item.pending)
   const partial=complete.length!==draft.questions.length
   if(partial||!draft.title){
    let message=''
    if(partial){
     if(!problem){
      pos=draft.questions.findIndex(item=>item.pending||!item.question)
      showEditor()
     }
     message='Question '+(pos+1)+'. '+(problem||'Check the question and answers.')+' '
     message+=complete.length?'Only '+complete.length+' of '+draft.questions.length+' questions will be included. The full draft will be saved. ':'Complete at least one question to create an exam. '
    }
    if(!draft.title)message+='The exam will be named “Untitled exam”.'
    const action=complete.length?(original?'Save anyway':'Create exam anyway'):''
    if(!await incompleteExam(message,partial?null:$('#title'),action))return
   }
   const next=parseExam({...draft,title:draft.title||'Untitled exam',questions:complete});next.format='Custom'
   if(original&&!await editorWarning('Save changes?','Saved attempts for this exam will reset. Unchanged questions keep notes and mastery.','Save changes'))return
   if(partial){
    const snapshot=structuredClone({draft,pos,source:original?.id??null,savedAt:Date.now()})
    try{
     await new Promise((resolve,reject)=>{
      const tx=db.transaction('data','readwrite')
      tx.objectStore('data').put(snapshot,key)
      tx.oncomplete=resolve
      tx.onabort=reject
     })
     editorDrafts.set(key,snapshot)
    }catch{storageError();return}
   }
   const clearKey=partial?undefined:key
   if(original){
    const kept=new Map()
    for(const q of next.questions){
     const old=original.questions.find(o=>signature(o)===signature(q)&&!kept.has(o.id)&&answerText(o)===answerText(q))
     if(old){q.id=old.id;kept.set(q.id,stats(old.id))}
    }
    invalidate(original);for(const [id,s] of kept)progress[id]=s
    Object.assign(original,{...next,id:original.id});delete original.path;saveLibrary(clearKey);home()
   }else addExams([next],clearKey)
   if(!partial)editorDrafts.delete(key)
  })
 }
 showEditor()
}

