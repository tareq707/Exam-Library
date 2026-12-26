
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path')
process.chdir(path.join(__dirname,'../docs'))
const server=http.createServer((req,res)=>{
 const file=req.url==='/'?'index.html':decodeURIComponent(req.url.slice(1))
 if(file==='exams/manifest.json'){res.end('["Auto.json"]');return}
 if(file==='exams/Auto.json'){res.end('{"title":"Auto","questions":[{"front":"test","back":"ok"}]}');return}
 if(file.includes('..')||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',html:'text/html',png:'image/png',webmanifest:'application/manifest+json'})[file.split('.').pop()]||'application/json')
 res.end(fs.readFileSync(file))
})
async function test(){
 const browser=await chromium.launch({channel:'msedge'})
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const base='http://127.0.0.1:'+server.address().port
  const p=await browser.newPage({viewport:{width:375,height:740}}),errors=[]
  p.setDefaultTimeout(3500)
  p.on('pageerror',e=>{console.error(e);errors.push(e)})
  p.on('dialog',d=>d.accept(d.type()==='prompt'?'2':undefined))
  const click=s=>p.locator(s).first().click(),fill=(s,v)=>p.fill(s,v),select=(s,v)=>p.selectOption(s,v)
  await p.goto(base)
  await p.getByText('Auto',{exact:true}).waitFor()
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await p.context().setOffline(true)
  await p.reload();await p.waitForSelector('#import')
  await p.context().setOffline(false)
  console.log('offline ok')
  await click('#import')
  const cases=[
   {type:'multiple',options:['A','B','C'],answer:[0,2]},
   {type:'boolean',answer:false},
   {type:'blank',answer:'4'},
   {type:'match',pairs:[['A','1'],['B','2']]},
   {type:'order',items:['1','2','3']},
   {type:'card',answer:'A'}
  ].map(row=>({question:row.type,...row}))
  await p.setInputFiles('#files',[
   {name:'types.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(cases))},
   {name:'mock.json',mimeType:'application/json',buffer:fs.readFileSync('../templates/exam-template.json')}
  ])
  await click('.start');await click('#mixAnswers');await click('#begin')
  await click('#collapse');await click('#collapse')
  await click('#settings');assert.equal(await p.locator('#note,#cut').count(),0);await click('#close')
  await click('#settings');await click('#showTimer');await click('#close');assert.equal(await p.locator('#timer').count(),0)
  await p.click('[data-choice="1"]',{button:'right'});await p.waitForSelector('.cut');await click('[data-choice="1"]')
  await click('[data-choice="0"]');await click('[data-choice="2"]')
  const submit=async()=>{await click('#go');await p.waitForSelector('.feedback .good');await click('#go')}
  await submit()
  await click('[data-choice="1"]');await submit()
  await fill('#typed','4');await submit()
  await select('[data-match="0"]','0');await select('[data-match="1"]','1');await submit()
  for(const n of ['1','2','3']){
   
   for(let k=0;k<3;k++){
    const texts=await p.locator('.order span').allTextContents()
    const idx=texts.findIndex(s=>s.endsWith('. '+n))
    if(idx===Number(n)-1)break
    await p.locator('.order').nth(idx).locator('[data-move="-1"]').click()
   }
  }
  await click('#keep');await submit()
  await p.keyboard.press('Space');await click('#yes')
  assert.equal(await p.textContent('.summary h1'),'100%')
  await click('#stats');await click('#notebook');assert.equal(await p.locator('#resetPicker').count(),0);await p.waitForSelector('#resetMistakes')
  await click('#close');await click('#home')
  console.log('types ok')
  await click('#create');await fill('#title','Edited');await fill('#editCount','2');await p.press('#editCount','Enter')
  await fill('#question','Pick 2');await click('[data-index="1"]')
  await p.waitForSelector('[data-index="1"][aria-current]')
  assert.equal(await p.locator('.editorWarning').count(),0)
  await click('[data-index="0"]')
  assert.equal(await p.inputValue('#question'),'Pick 2')
  await fill('[aria-label="Answer A"]','1');await p.locator('.choiceText').nth(1).fill('2');await p.locator('[name=correct]').nth(1).check()
  await click('#saveExam');await click('.editorWarning [value=cancel]');await p.waitForSelector('[data-index="1"][aria-current]');await select('#type','blank');await fill('#question','One plus one');await fill('#answer','2')
  await click('#saveExam');await click('.more');await click('#edit');await click('.builder summary');await fill('#topic','math');await click('#saveExam');await click('.editorWarning [value=continue]')
  await click('.more');await click('#share');const link=await p.inputValue('#shareUrl');await click('#close')
  await p.goto(link);await click('#accept')
  await click('.start');await click('[value="Exam"]');await click('#advanced summary');await fill('#limit','0.04');await click('#begin')
  await p.keyboard.press('2');await p.keyboard.press('Enter');await p.waitForSelector('#typed')
  assert.equal(await p.locator('.right').count(),0)
  await p.waitForSelector('.summary',{timeout:5500});assert.equal(await p.textContent('.summary h1'),'50%')
  await click('#home');await click('.name');await click('#advanced summary');await select('#mode','Survival');await click('#begin');await click('.choice');await click('#go');await p.waitForSelector('.summary')
  await click('#home');await click('.name');await click('#advanced summary');await select('#mode','Mistakes');await click('#begin');assert.match(await p.textContent('#collapse'),/of 1/)
  await click('#home');await click('#settings');await select('#theme','light');await click('#close')
  console.log('editor, sharing, timed exam and survival ok')
  await click('#settings') ;await click('#manage');await click('#bank0');await click('#bank1');await click('#merge')
  await click('#settings') ;await click('#manage');await click('#bank0');await click('#bank1');await click('#marathon');await click('#begin')
  await p.waitForSelector('#shuffle');await click('#home')
  await click('#settings') ;await click('#daily');await click('#begin');await click('#home')
  await click('#settings') ;await click('#manage')
  const pending=p.waitForEvent('download');await click('#backup');const download=await pending
  const buffer=fs.readFileSync(await download.path())
  await p.setInputFiles('#restoreFile',{name:'backup.json',buffer,mimeType:'application/json'})
  await p.waitForSelector('dialog',{state:'hidden'})
  assert(await p.evaluate(()=>document.body.scrollWidth<=375))
  assert.deepEqual(errors,[])
  console.log('library and backup ok')
 }finally{await browser.close();server.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})


