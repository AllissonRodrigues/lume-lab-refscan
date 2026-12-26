import {mkdir,cp,copyFile} from 'node:fs/promises';
await mkdir('public/ocr/core',{recursive:true});
await mkdir('public/ocr/lang',{recursive:true});
await copyFile('node_modules/tesseract.js/dist/worker.min.js','public/ocr/worker.min.js');
for(const file of ['tesseract-core.wasm.js','tesseract-core-simd.wasm.js','tesseract-core-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js'])
 await copyFile('node_modules/tesseract.js-core/'+file,'public/ocr/core/'+file);
await copyFile('node_modules/@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz','public/ocr/lang/por.traineddata.gz');
await copyFile('node_modules/tesseract.js-core/LICENSE','public/ocr/LICENSE-core');
await cp('node_modules/tesseract.js/LICENSE.md','public/ocr/LICENSE-tesseract').catch(()=>{});
for(const pkg of ['react','react-dom','scheduler'])
 await copyFile('node_modules/'+pkg+'/LICENSE','public/ocr/LICENSE-'+pkg);
