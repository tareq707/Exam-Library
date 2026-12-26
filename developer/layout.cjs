require('node:fs').mkdirSync(__dirname+'/screenshots',{recursive:true})
process.chdir(__dirname)
const {chromium}=require('playwright-core'),assert=require('node:assert')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
 const p=await browser.newPage()
 p.setDefaultTimeout(3000)
 await p.goto(require('url').pathToFileURL(__dirname+'/../OPEN EXAM LIBRARY.html').href)
 await p.waitForSelector('.name')
 for(const width of [1320,768,375,320]){
  await p.setViewportSize({width,height:780})
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  if([1320,375].includes(width))await p.screenshot({path:'screenshots/library-'+width+'.png'})
 }
 await p.click('#guide');await p.click('#guideTemplate');await p.click('#close')
 await p.fill('.search input','DNS');await p.click('#matches summary')
 assert.equal(await p.locator('section .row:visible').count(),0)
 await p.fill('.search input','')
 for(const id of ['today','historyLink','notesLink']){
  await p.click('#'+id)
  if(await p.isVisible('#close'))await p.click('#close')
  else await p.click('#home')
 }
 await p.click('.name');await p.click('#begin')
 for(const [width,height] of [[1920,1080],[1320,745],[375,740],[740,375]]){
  await p.setViewportSize({width,height})
  const position=async()=>p.locator('#go').evaluate(el=>el.getBoundingClientRect().top)
  const y=await position()
  if(height===1080){
   await p.evaluate(()=>{
    document.querySelector('.prompt').textContent='1. Host A sends an Ethernet frame containing a 32-byte payload to Host B. Excluding the Preamble and SFD, what happens before the frame is transmitted onto the medium?'
    const choices=['18 bytes of padding are added to the payload, producing a 68-byte frame.','The NIC drops the frame because the payload is smaller than 64 bytes.','14 bytes of padding are added to the payload, producing a 64-byte frame.','The frame is transmitted as-is, with no modification.']
    document.querySelectorAll('.choice span[dir]').forEach((el,i)=>el.textContent=choices[i])
   })
   assert.equal(await position(),y)
   const last=await p.locator('.choice').last().boundingBox()
   const gap=y-last.y-last.height
   assert(gap>=12&&gap<=32,'Answer to button gap: '+gap)
   await p.screenshot({path:'screenshots/exam-tall.png',clip:{x:480,y:60,width:960,height:650}})
   await p.evaluate(()=>{
    document.querySelector('.prompt').textContent='17. Refer to the Cisco IOS CLI session:\n\nR1> enable\nR1# configure terminal\nR1(config)#\n\nWhich description correctly matches the three modes shown from top to bottom?'
    fitQuestion()
   })
   assert.equal(await position(),y)
   assert(await p.locator('.question-body').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
  }
  const answersVisible=async()=>assert(await p.evaluate(()=>{
   const body=document.querySelector('.question-body'),a=document.querySelector('#answers').getBoundingClientRect()
   return !body.scrollTop&&a.top>=body.getBoundingClientRect().top-1&&a.bottom<=document.querySelector('.controls').getBoundingClientRect().top+1
  }),width+'px: answers outside question pane')
  await p.evaluate(()=>{
   document.querySelector('.prompt').textContent='17. Refer to the Cisco IOS CLI session:\n\nR1> enable\nR1# configure terminal\nR1(config)#\n\nWhich description correctly matches the three modes shown from top to bottom?'
   const options=['User EXEC mode, privileged EXEC mode, global configuration mode','Privileged EXEC mode, user EXEC mode, global configuration mode','User EXEC mode, global configuration mode, privileged EXEC mode','Global configuration mode, privileged EXEC mode, user EXEC mode']
   document.querySelectorAll('.choice span[dir]').forEach((el,i)=>el.textContent=options[i])
   fitQuestion()
  })
  await p.screenshot({path:'screenshots/fit-'+width+'.png'})
  await answersVisible()
  assert.equal(await position(),y)
  await p.evaluate(()=>{
   const q=bank.get(current().id).q
   q.question+='\n'+('Extra long question '.repeat(250))
   render()
  })
  assert.equal(await position(),y)
  await answersVisible()
  await p.locator('.choice').last().click()
  assert.equal(await position(),y)
  await answersVisible()
  await p.click('#go')
  await answersVisible()
  assert.equal(await position(),y)
  assert(await p.evaluate(()=>document.querySelector('.verdict').getBoundingClientRect().top>=document.querySelector('#go').getBoundingClientRect().bottom))
  assert(await p.evaluate(()=>{
   for(const el of document.querySelectorAll('.stem,.verdict')){
    el.append('Long content '.repeat(500));el.scrollTop=500
    if(!el.scrollTop||el.getBoundingClientRect().bottom>innerHeight+1)return false
   }
   return document.documentElement.scrollHeight<=innerHeight
  }))
  assert.equal(await position(),y)
  await p.click('#go')
  assert.equal(await position(),y)
 }
 await p.click('#home');await p.click('.name')
 await p.locator('dialog h2').evaluate(el=>el.textContent='CCNA Practice Exam - Fundamentals, Switching, CLI & Physical Layer')
 for(const width of [1120,375]){
  await p.setViewportSize({width,height:810})
  await p.locator('dialog').screenshot({path:'screenshots/dialog-'+width+'.png'})
  assert(await p.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth))
 }
 }finally{await browser.close()}
})()

