import {aliases,bookNames,fold,singleChapter} from './books.ts'
export type BibleData = {meta:{edition:string;version:string;date:string;source:string;archiveSha256:string;copyright:string;license:string;books:number;verses:number};books:Record<string,Record<string,Record<string,string>>>}
export type Point={chapter:number;verse?:number}
export type Reference={book:string;start:Point;end:Point;raw:string;label:string;valid:boolean;reason?:string}
export type Suggestion={index:number;original:string;replacement:string;context:string}
export type ScanResult={references:Reference[];warnings:string[];suggestions:Suggestion[]}
const esc=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const aliasPattern=[...aliases.keys()].sort((a,b)=>b.length-a.length).map(a=>{
 // Numeric and Roman-prefixed titles permit spacing; multiword long titles use flexible space.
 const pref=a.match(/^(iii|ii|i|[123])(?=[a-z])/)
 // Only split prefix when the resulting alias maps to a numbered biblical book.
 if(pref && /^[123]/.test(aliases.get(a)||'')) return esc(pref[0])+'\\s*'+esc(a.slice(pref[0].length))
 return esc(a)
}).join('|')
const booksRE=new RegExp('(?<![\\p{L}\\p{N}])('+aliasPattern+'|cantares\\s+de\\s+salomao|cantico\\s+dos\\s+canticos|canticos\\s+dos\\s+canticos|atos\\s+dos\\s+apostolos)\\.?[ \\t\\n]*(?=\\d)','giu')
const num='(\\d{1,3})'
const cv=new RegExp('^'+num+'\\s*[.:]\\s*'+num+'(?!\\d)')
const ch=new RegExp('^'+num+'(?!\\d)')
const range=/^\s*[-–—]\s*/
const continuation=/^\s*([,;])\s*/
function fmt(p:Point){return p.verse===undefined?String(p.chapter):p.chapter+':'+p.verse}
export function validate(ref:Pick<Reference,'book'|'start'|'end'>,bible:BibleData):string|undefined{
 const {book,start,end}=ref, chapters=bible.books[book]
 if(!chapters) return 'Livro não encontrado.'
 if(!chapters[start.chapter]||!chapters[end.chapter]) return 'Capítulo inexistente nesta edição.'
 if(start.verse!==undefined && !Object.hasOwn(chapters[start.chapter],start.verse)) return 'Versículo inicial inexistente nesta edição.'
 if(end.verse!==undefined && !Object.hasOwn(chapters[end.chapter],end.verse)) return 'Versículo final inexistente nesta edição.'
 if(end.chapter<start.chapter||end.chapter===start.chapter&&(end.verse??Infinity)<(start.verse??0))return 'Intervalo invertido.'
 return undefined
}
export function scan(input:string,bible:BibleData):ScanResult{
 input=input.normalize('NFC')
 const text=fold(input).replace(/\u00a0/g,' ').replace(/[‐‑−]/g,'-')
 const references:Reference[]=[],warnings:string[]=[]
 const seen=new Set<string>()
 let m:RegExpExecArray|null
 booksRE.lastIndex=0
 while((m=booksRE.exec(text))){
  const originalBook=input.slice(m.index,m.index+m[1].length);
  const book=/^jó$/iu.test(originalBook)?'JOB':aliases.get(m[1].replace(/\s/g,''));if(!book)continue
  let cursor=booksRE.lastIndex, prev:Point|undefined, sep=''
  for(let n=0;n<100;n++){
   const startAt=cursor
   const explicit=cv.exec(text.slice(cursor))
   const bare=ch.exec(text.slice(cursor))
   if(!explicit&&!bare)break
   let start:Point
   if(explicit){start={chapter:+explicit[1],verse:+explicit[2]};cursor+=explicit[0].length}
   else if(bare){
    const value=+bare[1];cursor+=bare[0].length
    if(sep===','&&prev?.verse!==undefined)start={chapter:prev.chapter,verse:value}
    else if(singleChapter.has(book))start={chapter:1,verse:value}
    else start={chapter:value}
   }else break
   let end={...start}
   const dash=range.exec(text.slice(cursor))
   if(dash){
    const pos=cursor+dash[0].length;const e=cv.exec(text.slice(pos));const b=ch.exec(text.slice(pos))
    if(e){end={chapter:+e[1],verse:+e[2]};cursor=pos+e[0].length}
    else if(b){end=start.verse!==undefined?{chapter:start.chapter,verse:+b[1]}:{chapter:+b[1]};cursor=pos+b[0].length}
    else warnings.push('Intervalo incompleto próximo de '+bookNames[book]+' '+fmt(start)+'.')
   }
   if(start.verse===undefined && fmt(start)===fmt(end) && /^(os|na|am|ag|is|ne|et|jo)$/i.test(m[1]) && /^\s+\p{L}/u.test(text.slice(cursor))){break}
   const suffix=/^\s*(ss?\.?)(?![a-z])/i.exec(text.slice(cursor))
   if(suffix){warnings.push(bookNames[book]+' '+fmt(start)+': sufixo “s/ss” indica continuação; somente o ponto explícito é exibido.');cursor+=suffix[0].length}
   // A verse-like number glued to a word is likely an OCR error.
   if(/^\p{L}/u.test(text.slice(cursor))){warnings.push('Possível leitura ambígua perto de '+bookNames[book]+' '+fmt(start)+'.');break}
   const label=bookNames[book]+' '+fmt(start)+(fmt(start)===fmt(end)?'':'–'+(start.chapter===end.chapter&&start.verse!==undefined&&end.verse!==undefined?end.verse:fmt(end)))
   const reason=validate({book,start,end},bible), key=book+':'+fmt(start)+'-'+fmt(end)
   if(!seen.has(key)){seen.add(key);references.push({book,start,end,raw:input.slice(n===0?m.index:startAt,cursor),label,valid:!reason,reason})}
   prev=end
   const cont=continuation.exec(text.slice(cursor))
   if(!cont)break
   const next=cursor+cont[0].length
   if(!/^\d/.test(text.slice(next)) || /^[123]\s*[a-z]/.test(text.slice(next)))break
   // Semicolon without explicit chapter:verse starts a new chapter (or verse for single-chapter books).
   sep=cont[1];cursor=next
  }
  booksRE.lastIndex=Math.max(booksRE.lastIndex,cursor)
 }
 const suggestions:Suggestion[]=[]
 for(const m of input.matchAll(/(?<![\p{L}\p{N}])C1(?=\.?\s*\d{1,3}\s*[.:]\s*\d{1,3})/giu)){
  suggestions.push({index:m.index!,original:m[0],replacement:'Cl',context:input.slice(m.index!,m.index!+25).split(/[;\n)]/)[0]})
 }
 return {references,warnings:[...new Set(warnings)],suggestions}
}
export function passage(ref:Reference,bible:BibleData,limit=300){
 if(!ref.valid)return {verses:[],truncated:false}
 const verses:{chapter:number;verse:number;text:string}[]=[]
 let truncated=false
 outer:for(let c=ref.start.chapter;c<=ref.end.chapter;c++){
  const ch=bible.books[ref.book][c]||{}
  for(const [v,t] of Object.entries(ch).sort(([a],[b])=>+a-+b)){
   if(c===ref.start.chapter&&+v<(ref.start.verse??0)||c===ref.end.chapter&&+v>(ref.end.verse??Infinity))continue
   if(verses.length>=limit){truncated=true;break outer}
   verses.push({chapter:c,verse:+v,text:t})
  }
 }
 return {verses,truncated}
}
