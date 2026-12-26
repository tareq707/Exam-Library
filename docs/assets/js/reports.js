function misses(id){
 const s=stats(id)
 return s.misses??((s.seen||0)-(s.wins||0))
}
function learn(i){
 const s=record(i.id)
 s.misses=misses(i.id)+Number(!i.correct)
 s.seen=(s.seen||0)+1;s.wins=(s.wins||0)+Number(i.correct);s.streak=i.correct?(s.streak||0)+1:0
 s.last=i.correct;s.time=(s.time||0)+i.ms
 const days=i.correct?[1,3,7,14,30][Math.min(4,s.streak-1)]:0
 s.due=Date.now()+day*days
 const today=new Date().toDateString()
 if(!prefs.days?.includes(today))(prefs.days??=[]).push(today)
}
function dueIds(ids){
 return ids.filter(id=>!stats(id).due||stats(id).due<=Date.now()).sort((a,b)=>(stats(a).due??Infinity)-(stats(b).due??Infinity))
}
function dailyReview(){
 const ids=dueIds([...bank.keys()]).slice(0,20)
 if(!ids.length)return notice('All caught up. No questions are due today.')
 setup(null,ids,'Daily review')
}
function streak(){
 const days=new Set(prefs.days),d=new Date()
 if(!days.has(d.toDateString()))d.setDate(d.getDate()-1)
 let n=0
 while(days.has(d.toDateString())){n++;d.setDate(d.getDate()-1)}
 return n
}
const metrics=rows=>`<div class="metrics">${rows.map(([k,v])=>`<div><strong>${esc(v)}</strong><small>${esc(k)}</small></div>`).join('')}</div>`
let reviewFilter='All',reviewScroll=0
function results(){
 reviewing=false;scrollTo(0,0);mast('','')
 $('#actions').innerHTML=button('settings',icon('cog')+'<span>Settings</span>','bare')
 $('#settings').ariaLabel='Settings'
 on('#settings',()=>settings())
 const r=active,items=r.items,n=items.length,correct=items.filter(i=>i.correct).length,wrong=items.filter(i=>i.correct===false),flags=items.filter(i=>stats(i.id).flag)
 const score=pct(correct,n),passed=correct*100>=r.pass*n,history=attempts.filter(a=>a.key===r.key)
 const prev=history.at(-2),diff=prev?score-prev.score:null
 main.innerHTML=`<div class="summary"><small>${esc(r.title)} · ${esc(r.reason||'Exam complete')}</small><h1 class="${passed?'good':'bad'}">${score}%</h1><b>${passed?'Passed':'Below target'} · Target ${esc(r.pass)}%</b>
 <div class="scoreBar" aria-hidden="true"><progress max="${n}" value="${correct}"></progress></div>
 ${metrics([['Correct',correct],['Incorrect',wrong.length],['Skipped',n-correct-wrong.length],['Flagged',flags.length]])}
 <details class="scoreDetails"><summary>Timing and past scores</summary>${metrics([['Duration',clock(r.elapsed)],['Average',clock(r.elapsed/n)],['Best score',Math.max(score,...history.map(a=>a.score))+'%'],['vs. previous',diff===null?'—':(diff>0?'+':'')+diff+' pts']])}</details>
 <div class="shelf">${wrong.length?button('retryErrors','Practice mistakes','primary'):''}${button('restart','Retry',wrong.length?'restart':'restart primary')}${flags.length?button('retryFlags','Practice flagged'):''}${button('stats','Statistics')}${button('libraryReturn','My exams','home')}</div></div>
 <div class="flex heading"><h2>Review answers</h2><select id="filter" aria-label="Review filter">${['All','Incorrect','Flagged','Skipped','Correct'].map(x=>option(x,x)).join('')}</select></div><section></section>`
 on('#libraryReturn',home);on('#restart',restart);on('#stats',()=>report(exams.find(e=>e.id===r.key)))
 on('#retryErrors',()=>setup(exams.find(e=>e.id===r.key),wrong.map(i=>i.id),'Mistakes'))
 on('#retryFlags',()=>setup(exams.find(e=>e.id===r.key),flags.map(i=>i.id),'Flagged'))
 $('#filter').value=reviewFilter
 const refresh=()=>{
  reviewFilter=$('#filter').value
  $('section').innerHTML=items.map((i,j)=>{
   const label=i.correct?'Correct':i.correct===false?'Incorrect':'Skipped',flag=stats(i.id).flag,f=$('#filter').value
   if(f!=='All'&&(f==='Flagged'?!flag:f!==label))return ''
   return `<button class="review" data-review="${j}">${flag?'⚑ ':''}${j+1}. ${esc(bank.get(i.id).q.question)}<br><b class="${i.correct?'good':'bad'}">${label}</b> <small> · ${clock(i.ms)}</small></button>`
  }).join('')||'<p>No questions in this group.</p>'
  $('section').onclick=ev=>{const b=ev.target.closest('button');if(b){reviewScroll=scrollY;reviewing=true;jump(+b.dataset.review)}}
 }
 $('#filter').onchange=refresh;refresh()
 if(reviewScroll)scrollTo(0,reviewScroll)
}
function report(e){
 const ids=e?e.questions.map(q=>q.id):[...bank.keys()]
 const history=attempts.filter(a=>!e||a.key===e.id)
 const mastered=ids.filter(id=>stats(id).streak>=3).length,coverage=pct(ids.filter(id=>stats(id).seen).length,ids.length)
 const recent=history.slice(-5),avg=recent.reduce((a,b)=>a+b.score,0)/(recent.length||1)
 const readiness=Math.round(.6*avg+.25*pct(mastered,ids.length)+.15*coverage)
 const groups=new Map()
 let duration=0,count=0
 for(const id of ids){
  const item=bank.get(id),topic=item.q.topic||item.e.title,s=stats(id)
  const g=groups.get(topic)||{topic,wins:0,total:0}
  g.wins+=s.wins||0;g.total+=s.seen||0;groups.set(topic,g)
  duration+=s.time||0;count+=s.seen||0
 }
 const sorted=[...groups.values()].filter(x=>x.total).sort((a,b)=>a.wins/a.total-b.wins/b.total)
 const missed=ids.filter(id=>misses(id)>0).sort((a,b)=>misses(b)-misses(a))
 popup(e?.title||'Study statistics',`${metrics([['Readiness',history.length?readiness+'%':'—'],['Mastered',pct(mastered,ids.length)+'%'],['Coverage',coverage+'%'],['Study streak',streak()+' days'],['Average time',clock(duration/(count||1))],['Attempts',history.length]])}
 <details><summary>How this works</summary><p>Readiness combines your last five scores (60%), mastery (25%) and coverage (15%). It’s a study estimate. Three correct answers in a row mark a question mastered. Daily review schedules correct answers after 1, 3, 7, 14 and 30 days. Misses are due immediately.</p></details>
 <h3>Score history</h3>${history.length?`<div class="chart">${history.slice(-20).map(a=>`<div><small>${esc(a.score)}%</small><meter min="0" max="100" value="${Number(a.score)}"></meter></div>`).join('')}</div>
 <div class="scroll">${history.slice().reverse().map(a=>`<p class="line"><span>${esc(a.title)} · ${esc(a.mode)}<br><small>${new Date(a.date).toLocaleString()} · ${clock(a.elapsed)}</small></span><b>${esc(a.score)}%</b></p>`).join('')}</div>`:'<p class="sub">Finish an attempt to see your scores.</p>'}
 <h3>Topics · weakest first</h3>${sorted.map(g=>`<div class="line"><span>${esc(g.topic)} · ${g.wins}/${g.total}</span><strong class="${g.wins/g.total<.7?'bad':'good'}">${pct(g.wins,g.total)}%</strong></div>`).join('')||'<small>No graded answers yet.</small>'}
 <h3>Most missed</h3>${missed.slice(0,5).map(id=>`<p>${misses(id)}× · ${esc(bank.get(id).q.question)}</p>`).join('')||'<small>No mistakes recorded.</small>'}
 <div>${button('notebook','Mistake notebook & notes','link')}</div>
 <div class="end">${button('resetStats','Reset all statistics','bare bad')}</div>`,true)
 on('#resetStats',()=>{
  if(!confirm('Reset statistics for all exams? This clears scores, mastery, study time, review schedules and your study streak. Mistakes, notes and saved sessions stay. This cannot be undone.'))return
  for(const id of bank.keys()){
   const s=stats(id)
   progress[id]={note:s.note,flag:s.flag,misses:misses(id)}
  }
  attempts=[]
  prefs.days=[]
  saveStudy()
  report(e)
 })
 on('#notebook',()=>notebook(ids,e))
}
function notebook(ids=[...bank.keys()],current){
 const rows=ids.filter(id=>stats(id).note||misses(id)>0)
 popup('Mistakes & notes',(rows.map(id=>{
  const {q,e}=bank.get(id),s=stats(id)
  return `<details><summary>${esc(q.question)}</summary><small>${esc(e.title)} · ${misses(id)} misses</small><p>${rich(answerText(q),e)}</p><p>${rich(q.explanation,e)}</p><p dir="rtl">${esc(q.ar)}</p><textarea aria-label="Notes" data-notes="${id}" dir="auto">${esc(s.note||'')}</textarea></details>`
 }).join('')||'<p>Your missed questions and personal notes will appear here.</p>')+`<div class="end">${button('resetMistakes','Reset all mistakes','bare bad')}</div>`,true)
 on('#resetMistakes',()=>{
  if(!confirm('Reset mistakes for all exams? Your notes and scores stay. This cannot be undone.'))return
  for(const id of bank.keys())if(misses(id))record(id).misses=0
  saveStudy()
  notebook(ids,current)
 })
 modal.querySelectorAll('[data-notes]').forEach(el=>el.oninput=()=>{record(el.dataset.notes).note=el.value;saveStudy()})
}
function settings(examTools=""){
 const library=!!$('.libraryActions')
 popup('Settings',`<div class="preferences">
 ${typeof examTools==='string'?examTools:''}
 <small>Changes apply immediately. Cancel to undo them.</small>
 <h3>Exam display</h3>
 ${check('showTimer','Show timer',!prefs.hideTimer)}
 <small>Time limits still apply when hidden.</small>
 ${check('showNumbers','Show question numbers bar',!prefs.fold)}
 ${check('showExplanation','Show practice explanations',!prefs.hideExplanation)}
 <h3>Appearance</h3>
 <label>Theme<select id="theme">${optionsFor({violet:'Sea glass',ocean:'Deep ocean',forest:'Forest',light:'Daylight',custom:'Custom accent'},prefs.theme)}</select></label>
 <label>Accent color<input type="color" id="color" value="${esc(prefs.color||'#91cabc')}"></label>
 <label>Question text size <output id="fontSize" for="size">${Number(prefs.font)} px</output><input type="range" min="15" max="28" id="size" value="${Number(prefs.font)}"></label>
 ${check('compact','Compact exam list',!!prefs.compact)}
 ${check('reduceMotion','Reduce motion',!!prefs.reduceMotion)}
 <h3>Study</h3>
 <label>Explanations<select id="lang">${optionsFor({both:'English + Arabic',en:'English',ar:'العربية'},prefs.lang)}</select></label>
 ${library?`<h3>Library</h3><div class="prefLinks">${button('daily','Practice due questions')}${button('reviewNotes','Missed questions &amp; notes')}${button('reports','Scores &amp; history')}${button('manage','Library tools')}</div>`:''}
 <h3>App</h3>
 ${button('full',document.fullscreenElement?'Exit fullscreen':'Fullscreen')}${installPrompt?button('install','Install app'):''}
 <details><summary>Keyboard shortcuts</summary><p>1–9 · Select an answer<br>Enter · Submit or advance<br>← / → · Previous / next<br>F · Flag<br>Space · Reveal card<br>Esc · My exams</p></details>
 <div class="settingsFooter">${button('cancelSettings','Cancel','bare')}${library?button('restoreDefaults','Restore defaults'):''}${button('saveSettings','Done','primary')}</div></div>`)
 on('#saveSettings',()=>modal.close())
 const before={...prefs}
 if(library)on('#restoreDefaults',()=>{
  $('#theme').value='violet'
  $('#color').value='#91cabc'
  $('#size').value=18
  $('#lang').value='both'
  for(const id of ['compact','reduceMotion'])$('#'+id).checked=false
  for(const id of ['showTimer','showNumbers','showExplanation'])$('#'+id).checked=true
  $('#theme').dispatchEvent(new Event('input'))
  $('#restoreDefaults').textContent='Defaults restored'
 })
 on('#cancelSettings',()=>{
  for(const key of ['hideTimer','fold','hideExplanation','compact','reduceMotion','theme','font','color','lang']){
   if(Object.hasOwn(before,key))prefs[key]=before[key]
   else delete prefs[key]
  }
  modal.close()
  applyPrefs()
  saveStudy()
  if(active&&$('article'))render()
 })
 if(library){
  on('#reviewNotes',()=>notebook())
  on('#daily',()=>{modal.close();dailyReview()})
  on('#reports',()=>{modal.close();report()})
  on('#manage',()=>toolsMenu())
 }
 for(const id of ['theme','color','size','lang','compact','reduceMotion','showTimer','showNumbers','showExplanation'])$('#'+id).oninput=()=>{
  if(library)$('#restoreDefaults').textContent='Restore defaults'
  $('#fontSize').textContent=$('#size').value+' px'
  if(id==='color')$('#theme').value='custom'
  Object.assign(prefs,{hideTimer:!$('#showTimer').checked,fold:!$('#showNumbers').checked,hideExplanation:!$('#showExplanation').checked,compact:$('#compact').checked,reduceMotion:$('#reduceMotion').checked,theme:$('#theme').value,font:+$('#size').value,color:$('#color').value,lang:$('#lang').value})
  applyPrefs();saveStudy();if(active&&$('article'))render()
 }
 on('#full',async()=>{modal.close();try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notice('Fullscreen is unavailable in this browser.')}})
 on('#install',()=>{installPrompt.prompt();installPrompt=null;modal.close()})
}

