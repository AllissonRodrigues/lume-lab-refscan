import sys, zipfile, re, json, hashlib
from pathlib import Path
source=Path(sys.argv[1]); data=source.read_bytes()
with zipfile.ZipFile(source) as z:
    raw=z.read('bliv-n4_vpl.txt').decode('utf-8-sig')
books={}
for line in raw.splitlines():
    if not line.strip(): continue
    m=re.fullmatch(r'([A-Z0-9]+) (\d+):(\d+) (.*)',line)
    if not m: raise ValueError(line[:100])
    b,c,v,t=m.groups()
    verses=books.setdefault(b,{}).setdefault(c,{})
    if v in verses: raise ValueError((b,c,v))
    verses[v]=t
count=sum(len(vs) for chs in books.values() for vs in chs.values())
assert len(books)==66 and count==31102
out={'meta':{'edition':'BLIVRE N4','version':'2018.2.0','date':'2018-02-25','source':'https://github.com/blivre/BibliaLivre/releases/tag/2018.2.0','archiveSha256':hashlib.sha256(data).hexdigest(),'copyright':'Diego Santos, Mario Sérgio e Marco Teles','license':'CC BY 3.0 BR','books':len(books),'verses':count},'books':books}
dest=Path('public/data/blivre.json')
dest.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print(out['meta'], 'JSON SHA256', hashlib.sha256(dest.read_bytes()).hexdigest())
