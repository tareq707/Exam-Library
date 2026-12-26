
const modes=['Practice','Exam','Mistakes','Flagged','Random','Marathon','Survival','Daily review']
const current=()=>active?.items[active.pos]
const answered=i=>i.correct!==undefined||hasValue(i)
function hasValue(i){
 const v=i.value
 if(Array.isArray(v))return v.length>0&&v.every(n=>Number.isInteger(n)&&n>=0)
 return v!=null&&String(v).trim()!==''
}
function setup(e,subset,mode='Practice'){
 const ids=subset||e.questions.map(q=>q.id),key=e?.id||'combined',prev=runs[key]
 const best=attempts.filter(a=>a.key===key).map(a=>a.score)
 popup(e?.title||mode,`<p class="sub">${ids.length} question${ids.length===1?'':'s'} ${best.length?' · Best '+Math.max(...best)+'%':''}</p>
 <form id="config">
 ${prev&&!prev.done?'<p class="savedRun">Saved session · '+esc(sessionStatus(prev))+'</p>':''}
 <div class="grid modeCards" role="radiogroup" aria-label="Exam mode">
 <label>${icon('book')}<input type="radio" name="kind" value="Practice" ${mode!=='Exam'?'checked':''}><strong>Practice mode</strong><small>Feedback after each answer</small></label>
 <label>${icon('clock')}<input type="radio" name="kind" value="Exam" ${mode==='Exam'?'checked':''}><strong>Exam mode</strong><small>Results at the end</small></label>
 </div>
 <small id="timeHint" role="status"></small>
 <div class="grid shuffleCards">${check('randomize','Shuffle questions',mode==='Random')}${check('mixAnswers','Shuffle answers')}</div>
 <details id="advanced"><summary>${icon('sliders')}Advanced<small id="setupHint"></small></summary>
 <div class="grid setupFields">
 <label id="practiceType">Practice set<select id="mode" aria-describedby="tip">${modes.filter(m=>m!=='Exam').map(m=>option(m,m==='Practice'?'All questions':m,mode)).join('')}</select></label>
 <label>Questions<input type="number" id="count" min="1" max="${ids.length}" value="${mode==='Random'?Math.min(10,ids.length):ids.length}"></label>
 <div id="tip" role="status" aria-live="polite"></div>
 <label>Time limit (minutes)<input id="limit" type="number" min="0" max="1440" step="any" placeholder="Unlimited"></label>
 <label>Passing score (%)<input type="number" min="0" max="100" id="pass" value="70" required></label></div>
 <div class="grid filters">${check('misses','Previously incorrect only')}${check('unseen','Unanswered only')}
 </div>${e?button('deleteExam','Delete exam','danger'):''}</details>
 <div class="flex end">${prev?`<div class="resumePair">${button('resume',prev.done?'Results':'Resume')}<button type="button" id="pickAttempt" aria-label="Choose attempt" aria-expanded="false" aria-controls="attemptList">${icon('arrow')}</button></div>`:''}<button class="primary" id="begin">${prev?'Start new':'Start'}${icon('forward')}</button></div><div id="attemptList" hidden></div></form>`)
 $('#advanced').addEventListener('invalid',()=>$('#advanced').open=true,true)
 const selectedMode=()=>$('#config input[name=kind]:checked').value==='Exam'?'Exam':$('#mode').value
 const showHint=()=>{
  const mode=selectedMode(),minutes=Number($('#limit').value)
  $('#timeHint').textContent=minutes>0?minutes+' min · The timer keeps running if you leave.':mode==='Exam'?'No time limit. Set a timer in Advanced.':''
  $('#setupHint').textContent=[!['Practice','Exam'].includes(mode)?mode:'',$('#count').value&&Number($('#count').value)<ids.length?$('#count').value+' selected':''].filter(Boolean).join(' · ')
 }
 $('#advanced').addEventListener('input',()=>{showHint();$('#error').textContent=''})
 const update=()=>{
  const m=selectedMode()
  $('#misses').disabled=m==='Mistakes'||$('#unseen').checked
  $('#unseen').disabled=m==='Mistakes'||$('#misses').checked
  if(m==='Mistakes')$('#unseen').checked=false
  $('#error').textContent=''
  $('#practiceType').hidden=m==='Exam'
  $('#randomize').disabled=m==='Random'
  $('#tip').textContent=({Practice:'Practice the full set, or lower the question count for a shorter session.',Exam:'Leave the time limit blank for an untimed exam.',Mistakes:'Only questions whose latest grade was incorrect.',Flagged:'Practice only the questions you flagged for review.',Random:'Pick the number of questions to draw at random without repeats.',Survival:'The first wrong answer ends the run.',Marathon:'Work through the full selection. Select multiple exams in Library tools.', 'Daily review':'Due reviews first, followed by new questions.'})[m]||''
  if(m==='Random')$('#randomize').checked=true
  if(m==='Exam'&&!$('#limit').value&&!$('#limit').dataset.modified)$('#limit').value=60
  if(m!=='Exam'&&$('#limit').value==='60'&&!$('#limit').dataset.modified)$('#limit').value=''
  showHint()
 }
 document.querySelectorAll('#config input[name=kind]').forEach(el=>el.onchange=update)
 update();$('#mode').onchange=$('#misses').onchange=$('#unseen').onchange=update;$('#limit').oninput=()=>$('#limit').dataset.modified='1'
 on('#resume',()=>resume(prev))
 if(prev){
  const picker=$('#pickAttempt'),list=$('#attemptList')
  const saved=Object.entries(runs).filter(([slot,r])=>slot===key||slot.startsWith('archive:')&&r.key===key)
   .sort((a,b)=>(b[1].started||0)-(a[1].started||0))
  picker.onclick=()=>{
   list.hidden=!list.hidden
   picker.setAttribute('aria-expanded',String(!list.hidden))
   if(list.hidden)return
   list.innerHTML=saved.map(([slot,r],index)=>{
    const date=r.started?new Date(r.started).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'Earlier session'
    const status=r.done?'View results':r.deadline&&Date.now()>=r.deadline?'Time expired':'Question '+(r.pos+1)+' of '+r.items.length
    return `<button type="button" data-attempt="${index}"><span><b>Attempt ${saved.length-index} · ${esc(r.mode)}</b><small>${esc(date)}</small></span><span>${status}</span></button>`
   }).join('')
   list.scrollIntoView({block:'nearest'})
  }
  list.onclick=ev=>{
   const btn=ev.target.closest('[data-attempt]')
   if(!btn)return
   const [slot,r]=saved[btn.dataset.attempt]
   if(slot!==key){
    runs[slot]=prev
    runs[key]=r
    saveStudy()
   }
   resume(r)
  }
 }
 if(e)on('#deleteExam',()=>deleteExam(e))
 $('#config').onsubmit=ev=>{
  ev.preventDefault()
  const mode=selectedMode()
  let pool=ids.filter(id=>{
   const s=stats(id)
   return (!(mode==='Mistakes'||$('#misses').checked)||s.last===false)&&(mode!=='Flagged'||s.flag)&&(!$('#unseen').checked||!s.seen)
  })
  if(mode==='Daily review')pool=dueIds(pool)
  if(!pool.length){
   $('#advanced').open=true
   $('#error').textContent='No questions match. Try All questions or clear the filters.'
   $('#error').scrollIntoView({block:'nearest'})
   return
  }
  const random=$('#randomize').checked||mode==='Random'
  if(random)pool=shuffle(pool)
  begin({key,title:e?.title||mode,mode,random,mix:$('#mixAnswers').checked,limit:Math.round(Number($('#limit').value)*60000),pass:+$('#pass').value},pool.slice(0,+$('#count').value||pool.length))
 }
}
function begin(cfg,ids,restarting=false){
 const items=ids.map(id=>{
  const {q}=bank.get(id)
  const choices=seq(q.options.length)
  const order=q.type==='order'?shuffle(q.answer):cfg.mix||q.type==='match'?shuffle(choices):choices
  return {id,choices:order,ms:0,cut:[]}
 })
 const r={...cfg,started:Date.now(),items,pos:0,elapsed:0,done:false,deadline:cfg.limit?Date.now()+cfg.limit:0}
 if(!restarting&&runs[r.key])runs['archive:'+uid()]=runs[r.key]
 runs[r.key]=r;resume(r)
}
function restart(){
 if(!active.done&&!confirm('Restart and clear this attempt?'))return
 const {key,title,mode,pass,limit,random,mix,items}=active
 const ids=items.map(i=>i.id)
 begin({key,title,mode,pass,limit,random,mix},random?shuffle(ids):ids,true)
}
let lastTick=0,reviewing=false
window.addEventListener('popstate',event=>{
 const key=event.state?.examRun
 if(key&&Object.hasOwn(runs,key))resume(runs[key])
 else if(active)home()
})
function resume(r){
 const state={examRun:r.key}
 reviewFilter='All';reviewScroll=0
 if(!active)libraryScroll=scrollY
 if(history.state?.examRun)history.replaceState(state,'')
 else history.pushState(state,'')
 modal.close();document.getElementById('toast')?.remove();active=r;lastTick=Date.now();reviewing=false
 main.className='session';document.title=r.title
 if(r.done)return results()
 if(expired())return finish('Time expired')
 saveStudy();render();scrollTo(0,0)
}
function account(){
 if(!active||active.done)return
 const now=Date.now(),delta=Math.max(0,now-lastTick)
 current().ms+=delta;active.elapsed+=delta;lastTick=now
}
function pauseRun(){account();saveStudy()}
const expired=()=>active?.deadline&&Date.now()>=active.deadline&&!active.done
const clock=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')
function tick(){
 if(!active||active.done)return
 if(expired())return finish('Time expired')
 const timer=$('#timer')
 if(timer){
  const remaining=active.deadline-Date.now()
  timer.textContent=clock(active.deadline?Math.max(0,remaining):active.elapsed+Date.now()-lastTick)
  timer.classList.toggle('lowTime',!!active.deadline&&remaining<=60000)
  timer.title=active.deadline?'Time remaining':'Time spent'
 }
}
setInterval(tick,500)
window.addEventListener('pagehide',pauseRun)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseRun();else tick()})
function jump(j){
 if(j<0||j>=active.items.length)return
 account();active.pos=j;saveStudy();render();scrollTo(0,0);$('.prompt')?.focus({preventScroll:true})
}
function navigate(){
 const {items,pos}=active
 const count=completedCount(active)
 return `<nav><div class="flex tools">
 <button class="bare" id="collapse" aria-expanded="${!prefs.fold}">Question ${pos+1} of ${items.length} ${prefs.fold?'▸':'▾'}</button>
 <small class="grow">${pct(count,items.length)}%</small>
 ${!active.done&&!prefs.hideTimer?'<strong id="timer"></strong>':''}
 ${!active.done&&items.length>1?button('shuffle',icon('shuffle')+'<span> Shuffle</span>'):''}
 ${button('questionNote',icon('notes'),stats(current().id).note?'bare hasNote':'bare')}
 ${button('flag',icon('flag'),stats(current().id).flag?'flag marked':'flag')}</div>
 <progress aria-label="Completed questions" value="${count}" max="${items.length}"></progress>
 ${prefs.fold?'':`<div class="numbers">${items.map((i,j)=>{
  const state=i.correct!==undefined?(i.correct?'correct':'incorrect'):answered(i)?'selected':'unanswered'
  const flag=stats(i.id).flag,label=`Question ${j+1}, ${state}${flag?', flagged':''}`
  return `<button title="${label}" aria-label="${label}" data-pos="${j}" class="num ${state}" ${j===pos?'aria-current="step"':''}>${j+1}${flag?'<span>⚑</span>':''}</button>`
 }).join('')}</div>`}</nav>`
}
function highlight(code){
 return esc(code).replace(/(&quot;.*?&quot;|&#39;.*?&#39;|\/\/[^\n]*|#[^\n]*|\b(?:if|else|const|let|var|print|for|while|class|function|return|def|import|from|true|false|null|SELECT|WHERE|FROM|AND|OR|\d+)\b)/g,'<b>$1</b>')
}
function inputs(q,e,i,locked){
 const disabled=locked?'disabled':'',v=i.value
 if(q.type==='card'&&active.mode!=='Exam')return i.reveal||locked?`<div class="feedback revealed" dir="auto">${rich(q.answer,e)}</div>`:''
 if(q.type==='blank'||q.type==='card')return `<input id="typed" placeholder="Type your answer" dir="auto" aria-label="Your answer" value="${esc(v??'')}" ${disabled}>`
 if(q.type==='match')return q.options.map((left,k)=>`<label class="pair">${rich(left,e)}<select data-match="${k}" ${disabled}><option value="">Choose…</option>${i.choices.map(n=>option(n,q.answer[n],v?.[k])).join('')}</select></label>`).join('')
 if(q.type==='order')return `<p class="sub">Drag items or use the arrows to put them in order.</p>${(v||i.choices).map((n,k)=>`<div class="pair order" data-order="${k}" draggable="${!locked}"><span class="grow">${k+1}. ${rich(q.options[n],e)}</span><button ${disabled} aria-label="Move up" data-move="-1">↑</button><button ${disabled} aria-label="Move down" data-move="1">↓</button></div>`).join('')}${locked?'':button('keep',v?'Order selected ✓':'Use this order')}`
 const multi=q.type==='multiple'
 return (multi?'<p class="sub">Select all that apply.</p>':'')+i.choices.map((n,j)=>{
  const picked=[].concat(v).includes(n),right=[].concat(q.answer).includes(n)
  const cls=locked?(right?'right':picked?'wrong':''):picked?'picked':i.cut.includes(n)?'cut':''
  return `<button class="wide choice ${cls}" data-choice="${n}" aria-pressed="${picked}" ${disabled}><span class="letter">${j<26?letter(j):j+1}</span><span dir="auto">${rich(q.options[n],e)}</span>${locked&&right?' ✓':locked&&picked?' ✕':''}</button>`
 }).join('')
}
function explanation(en,ar,e){
 const lang=prefs.lang
 return (en&&(lang!=='ar'||!ar)?`<p dir="auto">${rich(en,e)}</p>`:'')+
  (ar&&(lang!=='en'||!en)?`<p dir="rtl" lang="ar">${rich(ar,e)}</p>`:'')
}
function feedback(q,e,i){
 const chosen=q.optionExplanations&&['single','boolean','multiple'].includes(q.type)?[].concat(i.value).filter(Number.isInteger):[]
 const specific=chosen.map(n=>{
  const note=q.optionExplanations[n]
  if(!note?.en&&!note?.ar)return ''
  if(prefs.lang==='ar'&&q.ar&&!note.ar)return ''
  return `<div class="choice-note"><b>${rich(q.options[n],e)}</b>${explanation(note.en,note.ar,e)}</div>`
 }).join('')
 return `<div class="feedback verdict"><strong class="${i.correct?'good':'bad'}">${i.correct?'Correct!':i.correct===false?'Incorrect':'Skipped'}</strong>
 ${!i.correct?`<p>Answer · ${rich(answerText(q),e)}</p>`:''}
 ${prefs.hideExplanation&&!active.done?'':specific+explanation(q.explanation,q.ar,e)}</div>`
}
function fitQuestion(){
 const body=$('article:not(.flashcard) .question-body')
 if(!body)return
 const stem=body.querySelector('.stem'),top=stem.scrollTop
 body.classList.remove('tight','fitted','splitAnswers','longStem')
 body.style.removeProperty('--fit')
 const fits=()=>body.scrollHeight<=body.clientHeight && body.scrollWidth<=body.clientWidth
 if(fits())return
 body.classList.add('tight')
 // Respect an explicit larger text setting, even when it requires scrolling.
 if(fits()||prefs.font>18)return
 // Keep the largest readable half-pixel size that fits the actual wrapped text.
 body.classList.add('fitted')
 const size=n=>body.style.setProperty('--fit',n/2+'px')
 function tryFit(){
  let low=body.clientHeight<200?24:26,high=Math.round(prefs.font*2)
  size(low)
  if(!fits())return false
  while(low<high){
   const mid=Math.ceil((low+high)/2)
   size(mid)
   if(fits())low=mid
   else high=mid-1
  }
  size(low)
  return true
 }
 if(tryFit())return
 const answers=body.querySelector('#answers')
 if(body.clientWidth>=560&&answers.querySelectorAll('.choice').length>=4){
  const height=answers.offsetHeight
  body.classList.add('splitAnswers')
  if(tryFit())return
  if(answers.offsetHeight>=height)body.classList.remove('splitAnswers')
 }
 // Keep choices in view even for passages longer than the screen.
 body.classList.add('longStem')
 stem.scrollTop=top
}
window.addEventListener('resize',fitQuestion)
function render(){
 const r=active,i=current(),{q,e}=bank.get(i.id),s=stats(i.id)
 const locked=r.done||i.correct!==undefined,exam=r.mode==='Exam',card=q.type==='card'&&!exam
 const all=r.items.every(item=>item.correct!==undefined)
 const label=r.done?'Back to Results':locked?all?'View Results':'Next Question':exam?r.pos===r.items.length-1?'Review & finish':hasValue(i)?'Save & Next':'Skip question':card?'Show Answer':'Submit Answer'
 const rating=card&&i.reveal&&!locked
 mast(r.title,'')
 $('#actions').innerHTML=(r.done?'':button('finishSession','Finish','bare'))+button('settings',icon('cog')+'<span>Settings</span>','bare')
 $('#settings').ariaLabel='Settings'
 on('#finishSession',confirmFinish)
 main.innerHTML=`
 ${navigate()}<article class="${card?'flashcard':''}"><div class="question-body" tabindex="0" role="region" aria-label="Question and answers">
 ${card?'':'<div class="stem">'}
 ${q.scenario?`<div class="feedback" dir="auto">${rich(q.scenario,e)}</div>`:''}
 <h2 tabindex="-1" class="prompt" dir="auto"><span class="accent">${r.pos+1}.</span> ${rich(q.question,e)}</h2>
 ${picture(q.image)}${q.code?`<pre><code>${highlight(q.code)}</code></pre>`:''}
 ${card?'':'</div>'}
 <div id="answers">${inputs(q,e,i,locked)}</div>
 </div>
 <div class="controls">
 ${button('prev','‹ <span>Previous</span>','bare')}
 ${rating?button('yes','Got it','action next'):button('go',label,'action '+(locked?'next':''))}
 ${rating?button('no','Missed it','wrong'):''}
 <button id="next" class="bare" ${rating?'hidden':''}><span>${r.done?'Next':'Skip'}</span> ›</button>
 </div>
 ${locked?feedback(q,e,i):rating&&!prefs.hideExplanation&& (q.explanation||q.ar)?`<div class="feedback verdict">${explanation(q.explanation,q.ar,e)}</div>`:''}
 </article>`
 if(!r.done&&(locked||exam))$('#next').hidden=true
 
 if(!r.done&&!locked&&!exam)$('#next').title='Skip this question'
 const feedbackBox=$('.verdict')
 if(feedbackBox){
  feedbackBox.tabIndex=0
  feedbackBox.setAttribute('role','region')
  feedbackBox.setAttribute('aria-label','Answer feedback')
  if(feedbackBox.querySelector('p')){
   const explanationHtml=feedbackBox.innerHTML
   feedbackBox.insertAdjacentHTML('afterbegin',button('expand','Expand','bare'))
   on('#expand',()=>popup('Answer explanation',explanationHtml,true))
  }
 }
 if(!card){
  const body=$('.question-body')
  body.addEventListener('load',fitQuestion,true)
  fitQuestion()
 }
 if(card&&(i.reveal||locked)){
  const body=$('.question-body'),answer=$('#answers')
  const reveal=()=>{body.scrollTop=Math.min(answer.getBoundingClientRect().top-body.getBoundingClientRect().top+body.scrollTop,body.scrollHeight-body.clientHeight)}
  reveal()
  body.querySelectorAll('img').forEach(img=>img.addEventListener('load',reveal,{once:true}))
 }
 $('#questionNote').ariaLabel=$('#questionNote').title=s.note?'Edit note':'Add note'
 on('#questionNote',()=>{
  popup('Question note','<label>Saved automatically on this device<textarea rows="6" id="noteText" dir="auto" placeholder="What do you want to remember?">'+esc(stats(i.id).note||'')+'</textarea></label><div class="end">'+button('doneNote','Done','primary')+'</div>')
  const field=$('#noteText')
  field.focus()
  field.oninput=()=>{record(i.id).note=field.value;saveStudy();$('#questionNote').classList.toggle('hasNote',!!field.value);$('#questionNote').ariaLabel=$('#questionNote').title=field.value?'Edit note':'Add note'}
  on('#doneNote',()=>modal.close())
 })
 $('#flag').title=s.flag?'Remove flag':'Flag for review'
 $('#flag').setAttribute('aria-label',$('#flag').title)
 $('#flag').setAttribute('aria-pressed',!!s.flag)
 $('#prev').ariaLabel='Previous question';$('#next').ariaLabel=r.done?'Next question':'Skip question'
 if($('#shuffle'))$('#shuffle').ariaLabel='Shuffle questions'
 tick()
 if(active.done&&!reviewing)return
 const strip=$('main nav .numbers')
 if(strip){
  const step=strip.querySelector('[aria-current]')
  strip.scrollLeft=step.offsetLeft-(strip.clientWidth-step.offsetWidth)/2
  strip.onclick=ev=>{const b=ev.target.closest('button');if(b)jump(+b.dataset.pos)}
 }
 on('#collapse',()=>{prefs.fold=!prefs.fold;update()})
 on('#shuffle',()=>{
  account()
  const original=r.items
  r.items=shuffle(r.items)
  jump(Math.max(0,r.items.findIndex(v=>!answered(v))))
  notice('Questions shuffled')
  const toast=$('#toast')
  toast.insertAdjacentHTML('beforeend',button('undoShuffle','Undo','link'))
  on('#undoShuffle',()=>{
   if(active===r&&!r.done&&$('article')){
    r.items=original
    jump(original.indexOf(i))
   }
   toast.remove()
  })
 })
 on('#settings',()=>{
  settings(`<h3>Current exam</h3><div class="prefLinks">
  ${button('restart','Restart exam','restart')}${button('end',r.done?'Results':'Finish exam')}</div>`)
  on('#restart',()=>{modal.close();restart()})
  on('#end',()=>{modal.close();r.done?results():confirmFinish()})
 })
 on('#prev',()=>jump(r.pos-1));on('#next',()=>{
  if(r.pos<r.items.length-1)return jump(r.pos+1)
  const pending=r.items.findIndex((entry,j)=>j!==r.pos&&entry.correct===undefined)
  if(pending>=0&&!r.done)jump(pending)
 })
 $('#prev').disabled=!r.pos;$('#next').disabled=r.pos===r.items.length-1&&(r.done||!r.items.some((entry,j)=>j!==r.pos&&entry.correct===undefined))

 on('#flag',()=>{record(i.id).flag=!s.flag;update()})
 function canSubmit(){
  const go=$('#go')
  if(!go)return
  go.disabled=!locked&&!card&&!exam&&!hasValue(i)
  if(exam&&!locked&&r.pos<r.items.length-1)go.textContent=hasValue(i)?'Save & Next':'Skip question'
 }
 canSubmit()
 if(!locked){
  bindAnswers(i,q,canSubmit)
  on('#yes',()=>grade(true));on('#no',()=>grade(false))
 }
 on('#go',()=>{
  if(r.done)return results()
  if(exam)return r.pos===r.items.length-1?confirmFinish():jump(r.pos+1)
  if(locked)return advanceAfterGrade()
  if(card){i.reveal=true;update()}
  else grade(isCorrect(i,q))
 })
}
function update(){
 const top=$('.question-body .stem')?.scrollTop,scroll=$('.question-body').scrollTop
 const focus=document.activeElement,keyboardChoice=focus.matches(':focus-visible')
 const target=focus.matches('[data-choice]')?'[data-choice="'+focus.dataset.choice+'"]':focus.id?'#'+focus.id:null
 account();saveStudy();render()
 if(scroll&&!$('article.flashcard'))$('.question-body').scrollTop=scroll
 if(target&&!modal.open&&focus.matches('button')&&(!focus.matches('.choice')||keyboardChoice)){
  const next=$(target)
  if(next&&!next.disabled)next.focus({preventScroll:true})
  else $('#go')?.focus({preventScroll:true})
 }
 if(top&&$('.question-body .stem'))$('.question-body .stem').scrollTop=top
}
function bindAnswers(i,q,canSubmit){
 if($('#typed'))$('#typed').oninput=ev=>{i.value=ev.target.value;canSubmit();saveStudy()}
 document.querySelectorAll('[data-match]').forEach(el=>el.onchange=()=>{
  i.value=Array.from(document.querySelectorAll('[data-match]'),v=>v.value===''?-1:+v.value);canSubmit();saveStudy()
 })
 function move(from,to){
  if(to<0||to>=i.choices.length)return
  const a=i.value??=i.choices.slice()
  a.splice(to,0,a.splice(from,1)[0]);update()
 }
 on('#keep',()=>{i.value??=i.choices.slice();update()})
 let from
 document.querySelectorAll('[data-order]').forEach((el,k)=>{
  el.ondragstart=()=>{from=k}
  el.ondragover=ev=>ev.preventDefault()
  el.ondrop=ev=>{ev.preventDefault();if(from!=null)move(from,k)}
  el.querySelectorAll('button').forEach(b=>b.onclick=()=>move(k,k+Number(b.dataset.move)))
 })
 document.querySelectorAll('[data-choice]').forEach(b=>{
  const n=+b.dataset.choice
  const cut=()=>{
   if([].concat(i.value).includes(n))return
   i.cut=i.cut.includes(n)?i.cut.filter(x=>x!==n):[...i.cut,n];update()
  }
  b.oncontextmenu=ev=>{ev.preventDefault();cut()}
  b.onclick=()=>{
   if(i.cut.includes(n))return cut()
   if(q.type==='multiple'){
    const a=i.value||[]
    i.value=a.includes(n)?a.filter(x=>x!==n):[...a,n].sort((a,b)=>a-b)
   }else i.value=n
   update()
  }
 })
}
function isCorrect(i,q){
 if(q.type==='card'||q.type==='blank'){
  const norm=s=>String(s).trim().toLowerCase().replace(/\s+/g,' ')
  return norm(i.value)===norm(q.answer)
 }
 return JSON.stringify(i.value)===JSON.stringify(q.type==='match'?seq(q.options.length):q.answer)
}
function advanceAfterGrade(){
 const {pos,items}=active
 for(let offset=1;offset<items.length;offset++){
  const next=(pos+offset)%items.length
  if(items[next].correct===undefined)return jump(next)
 }
 return finish()
}
function grade(correct){
 account();const i=current();i.correct=correct
 learn(i)
 if(active.mode==='Survival'&&!correct)return finish('Survival ended')
 if(bank.get(i.id).q.type==='card')return advanceAfterGrade()
 update()
}
function confirmFinish(){
 const {items,mode}=active
 const pending=i=>mode==='Exam'?!answered(i):i.correct===undefined
 const flagged=i=>stats(i.id).flag
 const group=(title,test)=>{
  const buttons=items.map((i,j)=>test(i)?'<button data-jump="'+j+'" aria-label="Question '+(j+1)+'">'+(j+1)+'</button>':'').join('')
  return buttons?'<h3>'+title+'</h3><div class="jumpGrid">'+buttons+'</div>':''
 }
 const left=items.filter(pending).length
 popup('Finish this attempt?',`<p>${items.length-left} of ${items.length} answered. ${left?'Unanswered questions count as skipped.':'All questions answered.'}</p>
 ${active.deadline?'<p class="sub">The timer is still running.</p>':''}
 ${group('Unanswered',pending)}${group('Flagged for review',flagged)}
 <div class="end finishActions">${button('backRun','Go back')}${button('confirmEnd','Finish & score','primary')}</div>`)
 on('#backRun',()=>modal.close())
 on('#confirmEnd',()=>finish())
 modal.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{modal.close();jump(+b.dataset.jump)})
 
}
function finish(reason=''){
 if(active.done)return
 account();modal.close();$('#undoShuffle')?.parentElement.remove()
 const r=active
 if(r.mode==='Exam')for(const i of r.items)if(hasValue(i)){
  i.correct=isCorrect(i,bank.get(i.id).q);learn(i)
 }
 r.done=true;r.reason=reason
 if(r.deadline)r.elapsed=Math.min(r.limit,Math.max(0,Date.now()-(r.deadline-r.limit)))
 const score=pct(r.items.filter(i=>i.correct).length,r.items.length)
 attempts.push({key:r.key,title:r.title,mode:r.mode,date:Date.now(),score,count:r.items.length,elapsed:r.elapsed})
 saveStudy();results()
}
document.addEventListener('keydown',ev=>{
 if(ev.isComposing)return
 if(ev.repeat&&active&&!modal.open&&['Enter',' ','Escape','f'].includes(ev.key)&&!ev.target.matches('textarea,select,input')){ev.preventDefault();return}
 if(!modal.open&&active&&ev.target.id==='typed'&&ev.key==='Enter'){ev.preventDefault();if(!ev.repeat)$('#go')?.click();return}
 if(modal.open||!active||!$('article')||ev.ctrlKey||ev.metaKey||ev.altKey||ev.target.matches('textarea,select,input'))return
 const key=ev.key.toLowerCase()
 if(key==='enter'&&ev.target.matches('button,img'))return
 const selector=({'arrowleft':'#prev','arrowright':'#next',enter:'#go',f:'#flag',escape:'#home'})[key]
 if(selector){ev.preventDefault();$(selector)?.click()}
 else if(/^[1-9]$/.test(key)){
  const choice=document.querySelectorAll('.choice')[+key-1]
  if(choice){choice.click();$('.prompt')?.focus({preventScroll:true})}
 }
 else if(key===' '&&$('#go')?.textContent==='Show Answer'){ev.preventDefault();$('#go').click()}
})





