import {createWorker,PSM} from 'tesseract.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {scan,type BibleData} from '../src/refscan.ts'
import {performance} from 'node:perf_hooks'
const bible=JSON.parse(readFileSync('public/data/blivre.json','utf8')) as BibleData
const path=process.argv[2]||'tests/fixtures/pagina.png'
const t=performance.now()
const worker=await createWorker('por',1,{langPath:resolve('public/ocr/lang'),cacheMethod:'none'})
await worker.setParameters({tessedit_pageseg_mode:PSM.AUTO,preserve_interword_spaces:'1'})
const initMs=performance.now()-t
const runs=[]
try{
 for(let i=0;i<2;i++){
  const start=performance.now()
  const {data}=await worker.recognize(path)
  const recognizeMs=performance.now()-start
  const s=performance.now()
  const refs=scan(data.text,bible)
  runs.push({run:i+1,initMs:i===0?initMs:0,recognizeMs,parserMs:performance.now()-s,totalMs:recognizeMs+(i===0?initMs:0),confidence:data.confidence,text:data.text,valid:refs.references.filter(r=>r.valid).map(r=>r.label),invalid:refs.references.filter(r=>!r.valid).map(r=>r.label),suggestions:refs.suggestions,afterConfirmedCorrections:scan([...refs.suggestions].reverse().reduce((text,s)=>text.slice(0,s.index)+s.replacement+text.slice(s.index+s.original.length),data.text),bible).references.filter(r=>r.valid).map(r=>r.label)})
 }
}finally{await worker.terminate()}
const report={environment:'Node '+process.version+' / Tesseract.js 6 (WASM), não navegador/mobile',fixture:path,runs}
writeFileSync('benchmark-result.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report,null,2))
if(path==='tests/fixtures/pagina.png'){
 const expected=['Colossenses 1:21','Romanos 8:7','Efésios 2:3','Filipenses 3:19','Colossenses 2:18','Romanos 8:5','Romanos 1:19','Romanos 2:14','Romanos 2:15']
 for(const run of runs)if(JSON.stringify(run.afterConfirmedCorrections)!==JSON.stringify(expected)||run.valid.some(r=>!expected.includes(r)))process.exitCode=1
}
