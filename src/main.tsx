import React,{useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {scan,passage,type BibleData,type Reference} from './refscan.ts'
import {OcrEngine,type Metrics} from './ocr.ts'
import './style.css'

const EXAMPLE='A condição humana é examinada à luz das Escrituras (Cl 1.21; Rm 8.7). Veja também Ef 2.3; Fp 3.19; Cl 2.18; Rm 8.5. Compare Rm 1.19; 2.14, 15.'
const labels:Record<string,string>={'loading tesseract core':'Carregando motor OCR','initializing tesseract':'Inicializando OCR','loading language traineddata':'Carregando português','initializing api':'Preparando reconhecimento','recognizing text':'Reconhecendo texto','initializing':'Preparando OCR'}
function App(){
 const [offlineReady,setOfflineReady]=useState(false)
 const [bible,setBible]=useState<BibleData|null>(null),[dbError,setDbError]=useState('')
 const [text,setText]=useState(''),[mode,setMode]=useState<'camera'|'text'>('camera')
 const [image,setImage]=useState<string|null>(null),[file,setFile]=useState<Blob|null>(null)
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(''),[progress,setProgress]=useState(0),[error,setError]=useState('')
 const [enhance,setEnhance]=useState(true),[metrics,setMetrics]=useState<Metrics|null>(null),[history,setHistory]=useState<Metrics[]>([])
 const [selected,setSelected]=useState<Reference|null>(null),[camera,setCamera]=useState(false),[cameraError,setCameraError]=useState('')
 const engine=useRef(new OcrEngine()),seq=useRef(0),stream=useRef<MediaStream|null>(null),video=useRef<HTMLVideoElement>(null)
 const resultPanel=useRef<HTMLElement>(null)
 const [showOcrText,setShowOcrText]=useState(false)
 const upload=useRef<HTMLInputElement>(null),native=useRef<HTMLInputElement>(null),dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{if(import.meta.env.PROD&&'serviceWorker' in navigator){void navigator.serviceWorker.ready.then(()=>setOfflineReady(true))}},[])
 useEffect(()=>{let active=true;const load=async()=>{const response=await fetch(new URL('data/blivre-manifest.json',document.baseURI));if(!response.ok)throw new Error('HTTP '+response.status);const manifest=await response.json() as {parts:string[]};const parts=await Promise.all(manifest.parts.map(async part=>{const r=await fetch(new URL(part,document.baseURI));if(!r.ok)throw new Error('HTTP '+r.status);return r.text()}));return JSON.parse(parts.join(''))};void load().then(d=>{if(d.meta?.books!==66||d.meta?.verses!==31102)throw new Error('Base inválida');if(active)setBible(d)}).catch(e=>{if(active)setDbError(String(e))});return()=>{active=false}},[])
 useEffect(()=>()=>{void engine.current.close();stream.current?.getTracks().forEach(t=>t.stop())},[])
 useEffect(()=>{if(metrics&&window.matchMedia('(max-width:720px)').matches){resultPanel.current?.scrollIntoView({behavior:'auto',block:'start'})}},[metrics])
 useEffect(()=>()=>{if(image)URL.revokeObjectURL(image)},[image])
 useEffect(()=>{if(selected)dialog.current?.showModal();else dialog.current?.close()},[selected])
 useEffect(()=>{if(camera&&video.current&&stream.current){video.current.srcObject=stream.current;void video.current.play().catch(()=>{})}},[camera])
 const result=bible?scan(text,bible):{references:[],warnings:[],suggestions:[]}
 const valid=result.references.filter(r=>r.valid),invalid=result.references.filter(r=>!r.valid)
 const stopCamera=()=>{stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;setCamera(false)}
 async function openCamera(){
  setCameraError('')
  if(!navigator.mediaDevices?.getUserMedia){native.current?.click();return}
  try{stream.current=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1440}},audio:false});setCamera(true)}
  catch{setCameraError('Não foi possível abrir a câmera. Use a câmera do aparelho ou escolha uma foto.')}
 }
 async function run(blob:Blob){
  if(!blob.type.startsWith('image/')){setError('Escolha um arquivo de imagem.');return}
  if(blob.size>30*1024*1024){setError('A imagem excede 30 MB.');return}
  const id=++seq.current
  setBusy(true);setShowOcrText(false);setError('');setMetrics(null);setText('');setProgress(0);setStatus('Preparando imagem')
  try{
   const out=await engine.current.recognize(blob,p=>{if(id===seq.current){setStatus(labels[p.status]||p.status);setProgress(Math.round(p.progress*100))}},enhance)
   if(id!==seq.current)return
   setText(out.text);setMetrics(out.metrics);setHistory(h=>[out.metrics,...h].slice(0,100));setStatus('')
  }catch(e){if(id===seq.current){setError('Falha no OCR: '+(e instanceof Error?e.message:String(e)));setStatus('');void engine.current.close()}}
  finally{if(id===seq.current)setBusy(false)}
 }
 function loadPhoto(blob:Blob){stopCamera();setFile(blob);setImage(URL.createObjectURL(blob));setMode('camera');void run(blob)}
 function capture(){const v=video.current;if(!v?.videoWidth)return;const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d')?.drawImage(v,0,0);c.toBlob(b=>{if(b)loadPhoto(b)},'image/jpeg',.93)}
 function cancel(){seq.current++;setBusy(false);setStatus('');setProgress(0);void engine.current.close()}
 function reset(){cancel();stopCamera();setFile(null);setImage(null);setText('');setError('');setMetrics(null);setCameraError('')}
 function downloadMetrics(){const url=URL.createObjectURL(new Blob([JSON.stringify(history,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='refscan-ocr-metricas.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 const current=selected&&bible?passage(selected,bible):null
 return <main>
  <header><div className="brand"><span className="brandmark">L</span><div><div className="wordmark">LUME <span>LAB</span></div><span className="subtitle">RefScan</span></div></div><span className="local"><i/>{offlineReady?'Offline preparado':'Processamento local'}</span></header>
  <section className="intro"><h1>Referências bíblicas,<br/>sem interromper a leitura.</h1><p>Fotografe uma página de um livro ou cole um trecho para consultar as passagens citadas.</p></section>
  {dbError&&<p className="alert" role="alert">Não foi possível carregar a BLIVRE: {dbError} <button onClick={()=>location.reload()}>Tentar novamente</button></p>}
  <div className="tabs" aria-label="Modo de entrada"><button aria-pressed={mode==='camera'} onClick={()=>setMode('camera')}>Fotografar página</button><button aria-pressed={mode==='text'} onClick={()=>{stopCamera();setMode('text')}}>Colar texto</button></div>
  <div className="workspace">
   <section className="panel input-panel">
    {mode==='camera'&&<>
     <input ref={upload} type="file" accept="image/*" hidden onChange={e=>{const f=e.target.files?.[0];if(f)loadPhoto(f);e.target.value=''}}/>
     <input ref={native} type="file" accept="image/*" capture="environment" hidden onChange={e=>{const f=e.target.files?.[0];if(f)loadPhoto(f);e.target.value=''}}/>
     {camera?<div className="cameraBox"><video ref={video} playsInline muted autoPlay/><div className="controls"><button className="primary" onClick={capture}>Capturar página</button><button onClick={stopCamera}>Fechar câmera</button></div></div>:
      image?<div className="preview"><img src={image} alt="Página selecionada"/><button className="clear" onClick={reset}>Remover</button></div>:
      <div className="capture"><span className="scanicon" aria-hidden="true"><span>◎</span></span><h2>Capture uma página</h2><p>Posicione o livro em uma superfície plana, com boa luz e o texto em foco.</p><button className="primary" onClick={openCamera}>Abrir câmera</button><button className="textbutton" onClick={()=>upload.current?.click()}>Escolher foto da galeria</button></div>}
     {cameraError&&<div className="alert">{cameraError}<div className="controls"><button onClick={()=>native.current?.click()}>Câmera do aparelho</button><button onClick={()=>upload.current?.click()}>Galeria</button></div></div>}
     {!camera&&image&&<div className="controls"><button disabled={busy} onClick={openCamera}>Nova foto</button><button disabled={busy} onClick={()=>upload.current?.click()}>Trocar imagem</button>{file&&<button disabled={busy} onClick={()=>void run(file)}>Reprocessar</button>}</div>}
     <label className="option"><input type="checkbox" checked={enhance} disabled={busy} onChange={e=>setEnhance(e.target.checked)}/> Melhorar contraste da imagem</label>
     {busy&&<div className="progress" role="status"><div className="progress-top"><span>{status}</span><span>{progress}%</span></div><progress max="100" value={progress}/><button onClick={cancel}>Cancelar</button></div>}
     {error&&<p role="alert" className="alert">{error}</p>}
    </>}
    <div className="text-head"><label htmlFor="source">{mode==='camera'?'Texto reconhecido':'Texto da página'}</label><button className="textbutton" onClick={()=>{setText(EXAMPLE);setMode('text');stopCamera()}} disabled={busy}>Usar exemplo</button></div>
    {mode==='camera'&&<button className="textbutton edit-ocr" aria-expanded={showOcrText} onClick={()=>setShowOcrText(v=>!v)}>{showOcrText?'Ocultar texto':'Editar texto reconhecido'}</button>}
    <textarea className={mode==='camera'&&!showOcrText?'collapsed-mobile':''} id="source" rows={mode==='text'?9:5} placeholder={mode==='camera'?'O texto aparecerá após a captura. Você poderá corrigi-lo aqui.':'Ex.: Cl 1.21; Rm 8.7; Ef 2.3'} value={text} disabled={busy} onChange={e=>setText(e.target.value)}/>
    <p className={mode==='camera'&&!showOcrText?'hint collapsed-mobile':'hint'}>As referências são atualizadas ao editar o texto.</p>
   </section>
   <section ref={resultPanel} className="panel result-panel" aria-live="polite">
    <div className="result-head"><div><h2>Referências encontradas</h2><p>{bible?'Bíblia Livre · BLIVRE N4':'Carregando base bíblica…'}</p></div><span className="count">{valid.length}</span></div>
    {!valid.length&&!invalid.length&&<div className="empty"><span>✧</span><h3>Nenhuma referência ainda</h3><p>Capture uma página ou cole texto. As passagens identificadas aparecem aqui.</p></div>}
    <div className="ref-list">{valid.map(r=><button className="reference" key={r.label} onClick={()=>setSelected(r)}><div><strong>{r.label}</strong><small>{r.raw}</small></div><span aria-hidden="true">›</span></button>)}</div>
    {invalid.length>0&&<div className="invalid"><h3>Verifique estas referências</h3>{invalid.map(r=><div key={r.label}><strong>{r.label}</strong><p>{r.reason}</p></div>)}</div>}
    {result.suggestions.length>0&&<div className="invalid"><h3>Possível erro de OCR</h3>{result.suggestions.map(s=><div key={s.index}><p>“{s.context}” — confira se a abreviação é Colossenses (Cl).</p><button onClick={()=>setText(t=>t.slice(0,s.index)+s.replacement+t.slice(s.index+s.original.length))}>Corrigir para Cl</button></div>)}</div>}
    {result.warnings.length>0&&<div className="invalid"><h3>Atenção</h3>{result.warnings.map(w=><p key={w}>{w}</p>)}</div>}
    {text&&!busy&&valid.length>0&&<p className="hint">Confira a referência com a página original; o OCR pode errar números e abreviações.</p>}
   </section>
  </div>
  {metrics&&<details className="metrics" open><summary>Desempenho da captura</summary><div className="metric-grid">{[['Tempo total',(metrics.totalMs/1000).toFixed(2)+' s'],['OCR',(metrics.recognizeMs/1000).toFixed(2)+' s'],['Inicialização',(metrics.initMs/1000).toFixed(2)+' s'],['Confiança OCR',metrics.confidence.toFixed(1)+'%']].map(([l,v])=><div key={l}><small>{l}</small><strong>{v}</strong></div>)}</div><p className="hint">{metrics.warm?'Motor reutilizado':'Primeira inicialização'} · {metrics.width}×{metrics.height} px · A confiança não mede a precisão das referências.</p><button onClick={downloadMetrics}>Exportar medições ({history.length})</button></details>}
  <footer><p>As fotos são processadas no aparelho. Não são enviadas nem armazenadas pelo RefScan.</p><p>Escrituras: Bíblia Livre (BLIVRE N4), fevereiro de 2018 © Diego Santos, Mario Sérgio e Marco Teles. <a href="https://github.com/blivre/BibliaLivre/releases/tag/2018.2.0" target="_blank" rel="noreferrer">Fonte</a> · <a href="https://creativecommons.org/licenses/by/3.0/br/" target="_blank" rel="noreferrer">CC BY 3.0 BR</a> · <a href="data/LICENCA-BLIVRE.md" target="_blank" rel="noreferrer">Licença original</a>.</p></footer>
  <dialog ref={dialog} onCancel={()=>setSelected(null)} onClick={e=>{if(e.target===dialog.current)setSelected(null)}}><article className="passage"><header><div><span className="subtitle">BLIVRE N4</span><h2>{selected?.label}</h2></div><button autoFocus aria-label="Fechar passagem" onClick={()=>setSelected(null)}>×</button></header><div className="verses">{current?.verses.map(v=><p key={v.chapter+':'+v.verse}><sup>{v.chapter}:{v.verse}</sup> {v.text||'(Sem texto nesta edição)'}</p>)}{current?.truncated&&<p className="hint">Exibição limitada a 300 versículos.</p>}</div><button className="primary" onClick={()=>setSelected(null)}>Voltar às referências</button></article></dialog>
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
if(import.meta.env.PROD&&'serviceWorker' in navigator){
 navigator.serviceWorker.register(new URL('sw.js',document.baseURI)).catch(e=>console.warn('Cache offline indisponível:',e))
}
