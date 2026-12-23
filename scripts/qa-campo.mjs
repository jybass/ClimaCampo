import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:360,height:850}})
 p.setDefaultTimeout(16000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(process.argv[2]||'http://127.0.0.1:5173/')
 await p.getByText('Minha produção').click()
 await p.locator('input[type=search]').fill('tomate')
 assert.equal(await p.locator('article').count(),3)
 for(const i of [1,2,3,4]){
 await p.locator('.agTabs button').nth(i).click()
 if(i===1){
 await p.locator('select').last().selectOption('0')
 assert.equal(await p.locator('.agMonths small').count(),36)
 await p.screenshot({path:'qa-plantio.png'})
 }
 if(i===2)await p.getByText('Abrir avisos',{exact:false}).waitFor()
 if(i===3){await p.locator('select').selectOption('Milho');assert.equal(await p.locator('article').count(),1)}
 if(i===4){await p.locator('table').waitFor();console.log(await p.locator('.agGrid').innerText());assert.equal(await p.locator('tbody tr').count(),7);assert(!(await p.locator('.agGrid').innerText()).includes('Sem dados'))}
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 assert.deepEqual(errors,[])
 console.log('OK')
}finally{await b.close()}
