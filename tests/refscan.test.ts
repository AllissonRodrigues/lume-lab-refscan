import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {scan,passage,type BibleData} from '../src/refscan.ts'
import {bookNames} from '../src/books.ts'
const manifest=JSON.parse(readFileSync('public/data/blivre-manifest.json','utf8')) as {parts:string[]}
const bible=JSON.parse(manifest.parts.map(part=>readFileSync('public/'+part,'utf8')).join('')) as BibleData
const cases:[string,string[]][]=[
 ['Rm 8.7',['Romanos 8:7']],['Rm 8:7',['Romanos 8:7']],['Cl 1.21; Rm 8.7',['Colossenses 1:21','Romanos 8:7']],
 ['Ef 2.3; Fp 3.19; Cl 2.18; Rm 8.5',['Efésios 2:3','Filipenses 3:19','Colossenses 2:18','Romanos 8:5']],
 ['Rm 1.19; 2.14, 15',['Romanos 1:19','Romanos 2:14','Romanos 2:15']],
 ['Jo 3.16,18,21',['João 3:16','João 3:18','João 3:21']],
 ['1Co 13.4-7',['1 Coríntios 13:4–7']],['1 Co 13:4–7',['1 Coríntios 13:4–7']],['Gn 1–3',['Gênesis 1–3']],
 ['cf. Hb 11.1',['Hebreus 11:1']],['João 4:14',['João 4:14']],['Joao 4:14',['João 4:14']],['Jó 1.1',['Jó 1:1']],
 ['II Co 5.17',['2 Coríntios 5:17']],['III João 4',['3 João 1:4']],['Jd 5',['Judas 1:5']],
 ['Jo 3:16–4:2',['João 3:16–4:2']],['Jo 3:16, 18-20',['João 3:16','João 3:18–20']],
 ['Jo 3:16, 4:2',['João 3:16','João 4:2']],['Gn. 1.3',['Gênesis 1:3']],
 ['Rm\n8.7',['Romanos 8:7']],['(Cl 1.21; Rm 8.7).',['Colossenses 1:21','Romanos 8:7']],
 ['Rm 8.7 e Rm 8.7',['Romanos 8:7']],['A página 127 fala de amor. Ano 2018.',['']],
 ['versoRom 8.7',[]],['Mt 5:1; 6:9-13',['Mateus 5:1','Mateus 6:9–13']],
 ['Jo 3.16ss',['João 3:16']],['Ap 22.17',['Apocalipse 22:17']],['Atos dos Apóstolos 2:1',['Atos 2:1']],
 ['Cânticos dos Cânticos 1:2',['Cânticos 1:2']],['Rm 8.7, 1Co 13.4',['Romanos 8:7','1 Coríntios 13:4']]
]
for(const [input,expected] of cases)test(input,()=>assert.deepEqual(scan(input,bible).references.filter(r=>r.valid).map(r=>r.label),expected.filter(Boolean)))
for(const input of ['Rm 99.7','Jo 3:999','Gn 0:1','Jo 3:18-16','Gn 3-1','Jo 3:0'])test('invalida: '+input,()=>{const r=scan(input,bible).references;assert.equal(r.length,1);assert.equal(r[0].valid,false)})
test('ss explícito gera aviso',()=>assert.equal(scan('Jo 3.16ss',bible).warnings.length,1))
test('66 livros e 31102 entradas e correspondência de IDs',()=>{assert.equal(Object.keys(bible.books).length,66);assert.deepEqual(Object.keys(bookNames).sort(),Object.keys(bible.books).sort());assert.equal(Object.values(bible.books).flatMap(c=>Object.values(c)).reduce((s,v)=>s+Object.keys(v).length,0),31102)})
test('conteúdo oficial de Gn 1:3',()=>{const r=scan('Gn 1:3',bible).references[0];assert.equal(passage(r,bible).verses[0].text,'E disse Deus: Haja luz; e houve luz.')})
test('intervalo preserva os versículos',()=>{const r=scan('1Co 13.4-7',bible).references[0];assert.deepEqual(passage(r,bible).verses.map(v=>v.verse),[4,5,6,7])})
test('C1 OCR: sugere confirmação, não inventa referência',()=>{const r=scan('Veja C1 2.18; Rm 8.7',bible);assert.deepEqual(r.references.map(x=>x.label),['Romanos 8:7']);assert.equal(r.suggestions[0].replacement,'Cl');assert.equal(r.suggestions[0].index,5)})
test('prosa: os 2 homens não é Oseias',()=>assert.equal(scan('Os 2 homens caminharam.',bible).references.length,0))
