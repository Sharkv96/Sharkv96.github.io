# RecVoIP: the texts a harvest (-PharvestStrings=FILE) shows that the Russian
# dictionary leaves (partly) in English. Mirrors i18n/I18n.kt.
# python3 tools/recvoip-i18n-missing.py app/src/main/assets/recvoip-ru.tsv FILE
import re,sys
exact={};tpl=[]
SLOT=re.compile(r'\{(\d)\}')
SENT=re.compile(r'(?<=[.!?])\s+(?=[A-Z0-9"(])')
for raw in open(sys.argv[1],encoding='utf-8').read().split('\n'):
    if not raw.strip() or raw.startswith('#'): continue
    t=raw.find('\t')
    if t<=0: continue
    en=raw[:t].replace('\\n','\n'); ru=raw[t+1:].replace('\\n','\n')
    if SLOT.search(en):
        if not any(c.isalpha() for c in SLOT.sub('',en)): continue
        def mk(e):
            slot='(.*?)' if sum(c.isalpha() for c in SLOT.sub('',e))>=3 else r'([^\W\d_]{0}[^A-Za-zА-Яа-я]*?)'
            return re.compile(slot.join(re.escape(p) for p in SLOT.split(e)[::2]),re.S)
        tpl.append((mk(en),ru))
        if en.strip()!=en: tpl.append((mk(en.strip()),ru.strip()))
    else: exact[en]=ru
for k,v in list(exact.items()):
    if k.strip()!=k and k.strip(): exact.setdefault(k.strip(),v.strip())
tpl.sort(key=lambda x:-len(x[0].pattern))
PARTS=re.compile(r'; | · |: ')
def parts(t):
    if not PARTS.search(t): return t
    out=[];at=0
    for m in PARTS.finditer(t):
        p=t[at:m.start()]; out.append((whole(p) or p)+m.group()); at=m.end()
    p=t[at:]; out.append(whole(p) or p); return ''.join(out)
upper={k.upper():v.upper() for k,v in exact.items()}
def whole(t):
    if t in exact: return exact[t]
    if any(c.isalpha() for c in t) and t==t.upper() and t in upper: return upper[t]
    s=t.strip()
    if s!=t and s in exact: return t.replace(s,exact[s])
    for rx,ru in tpl:
        m=rx.fullmatch(t)
        if not m: continue
        if any('\n' in g or '; ' in g or ' · ' in g or SENT.search(g) for g in m.groups()): continue
        out=ru
        for i,v in enumerate(m.groups()):
            out=out.replace('{%d}'%i, v if not v.strip() else exact.get(v) or whole(v) or v)
        return out
    if t and t[0].isupper():
        low=t[0].lower()+t[1:]
        if low!=t:
            r=whole(low)
            if r: return r[0].upper()+r[1:]
    return None
def tr(t):
    r=whole(t)
    if r is not None: return r
    if '\n' in t: return '\n'.join(tr(x) for x in t.split('\n'))
    ss=SENT.split(t)
    if len(ss)>1:
        out=[];f=0
        while f<len(ss):
            to=len(ss);found=None
            while to>f+1:
                found=whole(' '.join(ss[f:to]))
                if found: break
                to-=1
            if not found: found=whole(ss[f]) or parts(ss[f])
            out.append(found);f=to
        return ' '.join(out)
    return parts(t)
miss=[]
for l in open(sys.argv[2],encoding='utf-8'):
    t=l.rstrip('\n').replace('\\n','\n')
    r=tr(t)
    if len(re.findall(r'\b[a-z]{3,}\b',r))>=2: miss.append((t,r))
print(len(miss),file=sys.stderr)
for t,r in miss: print(t.replace('\n','\\n')+'\t=> '+r.replace('\n','\\n'))
