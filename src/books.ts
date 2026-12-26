// IDs correspond exactly to the official BLIVRE N4 VPL source.
const rows = [
['GEN','Gênesis','Gn|Gen'],['EXO','Êxodo','Êx|Ex|Exo'],['LEV','Levítico','Lv|Lev'],['NUM','Números','Nm|Num'],['DEU','Deuteronômio','Dt|Deut|Deu'],
['JOS','Josué','Js|Jos'],['JDG','Juízes','Jz|Jui'],['RUT','Rute','Rt|Rut'],['1SA','1 Samuel','1Sm|1Sam|I Samuel|I Sm'],['2SA','2 Samuel','2Sm|2Sam|II Samuel|II Sm'],
['1KI','1 Reis','1Rs|1Re|I Reis|I Rs'],['2KI','2 Reis','2Rs|2Re|II Reis|II Rs'],['1CH','1 Crônicas','1Cr|1Cro|I Crônicas|I Cr'],['2CH','2 Crônicas','2Cr|2Cro|II Crônicas|II Cr'],['EZR','Esdras','Ed|Esd'],['NEH','Neemias','Ne|Neem'],['EST','Ester','Et|Est'],
['JOB','Jó','Job'],['PSA','Salmos','Sl|Sal|Salmo|Sls'],['PRO','Provérbios','Pv|Pr|Prov'],['ECC','Eclesiastes','Ec|Ecl'],['SOL','Cânticos','Ct|Cant|Cantares|Cântico dos Cânticos|Cânticos dos Cânticos|Cantares de Salomão'],
['ISA','Isaías','Is|Isa'],['JER','Jeremias','Jr|Jer'],['LAM','Lamentações','Lm|Lam'],['EZE','Ezequiel','Ez|Eze'],['DAN','Daniel','Dn|Dan'],['HOS','Oseias','Os|Oséias|Ose'],['JOE','Joel','Jl'],['AMO','Amós','Am'],['OBA','Obadias','Ob|Abdias|Abd'],['JON','Jonas','Jn'],['MIC','Miqueias','Mq|Miquéias'],['NAH','Naum','Na'],['HAB','Habacuque','Hc|Hab'],['ZEP','Sofonias','Sf|Sof'],['HAG','Ageu','Ag'],['ZEC','Zacarias','Zc|Zac'],['MAL','Malaquias','Ml|Mal'],
['MAT','Mateus','Mt|Mat'],['MAR','Marcos','Mc|Marc'],['LUK','Lucas','Lc|Luc'],['JOH','João','Jo|Joao'],['ACT','Atos','At|Atos dos Apóstolos'],['ROM','Romanos','Rm|Rom'],['1CO','1 Coríntios','1Co|1Cor|I Coríntios|I Co'],['2CO','2 Coríntios','2Co|2Cor|II Coríntios|II Co'],['GAL','Gálatas','Gl|Gal'],['EPH','Efésios','Ef|Efe'],['PHI','Filipenses','Fp|Fil|Fl'],['COL','Colossenses','Cl|Col'],['1TH','1 Tessalonicenses','1Ts|1Tes|I Tessalonicenses|I Ts'],['2TH','2 Tessalonicenses','2Ts|2Tes|II Tessalonicenses|II Ts'],['1TI','1 Timóteo','1Tm|1Tim|I Timóteo|I Tm'],['2TI','2 Timóteo','2Tm|2Tim|II Timóteo|II Tm'],['TIT','Tito','Tt|Tit'],['PHM','Filemom','Fm|Flm|Filemon'],['HEB','Hebreus','Hb|Heb'],['JAM','Tiago','Tg|Tiag'],['1PE','1 Pedro','1Pe|1Pd|I Pedro|I Pe'],['2PE','2 Pedro','2Pe|2Pd|II Pedro|II Pe'],['1JO','1 João','1Jo|1Joao|I João|I Jo'],['2JO','2 João','2Jo|2Joao|II João|II Jo'],['3JO','3 João','3Jo|3Joao|III João|III Jo'],['JUD','Judas','Jd|Jud'],['REV','Apocalipse','Ap|Apoc']
]
export const fold=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
export const bookNames:Record<string,string>=Object.fromEntries(rows.map(([id,name])=>[id,name]))
export const aliases = new Map<string,string>()
for(const [id,name,list] of rows){
 for(const a of [name,...list.split('|')]){
  aliases.set(fold(a).replace(/\s+/g,''),id)
 }
}
export const singleChapter=new Set(['OBA','PHM','2JO','3JO','JUD'])
