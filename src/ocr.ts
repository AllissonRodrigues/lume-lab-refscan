import {createWorker, PSM, type Worker} from 'tesseract.js'
export type Metrics={preprocessMs:number;initMs:number;recognizeMs:number;totalMs:number;confidence:number;width:number;height:number;warm:boolean}
export type OCRProgress={status:string;progress:number}
export class OcrEngine {
 private worker:Worker|null=null
 private pending:Promise<Worker>|null=null
 private listener:(p:OCRProgress)=>void=()=>{}
 private epoch=0
 async close(){this.epoch++;const w=this.worker;this.worker=null;this.pending=null;if(w)await w.terminate()}
 private async getWorker(onProgress:(p:OCRProgress)=>void){
  this.listener=onProgress
  if(this.worker)return this.worker
  if(!this.pending){
   const epoch=this.epoch
   const asset=(p:string)=>new URL(p,document.baseURI).href
   this.pending=createWorker('por',1,{
    workerPath:asset('ocr/worker.min.js'),
    corePath:asset('ocr/core').replace(/\/$/,''),
    langPath:asset('ocr/lang').replace(/\/$/,''),
    workerBlobURL:false,
    logger:m=>{if(epoch===this.epoch)this.listener({status:m.status,progress:m.progress})},
   }).then(async w=>{
    if(epoch!==this.epoch){await w.terminate();throw new Error('Leitura cancelada.')}
    this.worker=w
    await w.setParameters({tessedit_pageseg_mode:PSM.AUTO,preserve_interword_spaces:'1'})
    return w
   }).catch(e=>{if(epoch===this.epoch){this.pending=null;this.worker=null}throw e})
  }
  return this.pending
 }
 async recognize(blob:Blob,onProgress:(p:OCRProgress)=>void,enhance:boolean){
  const t=performance.now(),epoch=this.epoch
  const canvas=await imageCanvas(blob,enhance)
  if(epoch!==this.epoch)throw new Error('Leitura cancelada.')
  const p=performance.now(),warm=!!this.worker
  onProgress({status:'initializing',progress:0})
  const worker=await this.getWorker(onProgress)
  const i=performance.now()
  const out=await worker.recognize(canvas)
  const end=performance.now()
  const metrics:Metrics={preprocessMs:p-t,initMs:i-p,recognizeMs:end-i,totalMs:end-t,confidence:out.data.confidence,width:canvas.width,height:canvas.height,warm}
  canvas.width=canvas.height=1
  return {text:out.data.text,metrics}
 }
}
async function imageCanvas(blob:Blob,enhance:boolean){
 const url=URL.createObjectURL(blob)
 try{
  const img=new Image();img.src=url;await img.decode()
  const scale=Math.min(1,2200/Math.max(img.naturalWidth,img.naturalHeight))
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('Canvas indisponível.')
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height)
  if(enhance)ctx.filter='grayscale(1) contrast(1.18)'
  ctx.drawImage(img,0,0,canvas.width,canvas.height)
  return canvas
 }finally{URL.revokeObjectURL(url)}
}
