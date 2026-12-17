"""Collect public expert commentary (central-bank speeches, research blogs) into data/experts.json.
Each item gets topic tags and a simple keyword-based tone read. Personal research use only."""
import json, pathlib, re, urllib.request, xml.etree.ElementTree as ET
from html.parser import HTMLParser
from datetime import datetime, timezone, timedelta
from urllib.parse import urlparse
from email.utils import parsedate_to_datetime

class PlainText(HTMLParser):
    def __init__(self):
        super().__init__(); self.parts=[]
    def handle_data(self, data): self.parts.append(data)
def plain(value):
    p=PlainText(); p.feed(value or ''); return ' '.join(' '.join(p.parts).split())
def clip(text,n=60):
    w=text.split(); return ' '.join(w[:n])+('…' if len(w)>n else '')

# [source, kind, url, optional title/summary filter]
FEEDS=[
 ["Federal Reserve","Speech","https://www.federalreserve.gov/feeds/speeches.xml",None],
 ["Federal Reserve","Testimony","https://www.federalreserve.gov/feeds/testimony.xml",None],
 ["New York Fed","Research blog","https://libertystreeteconomics.newyorkfed.org/feed/",None],
 ["St. Louis Fed","Research blog","https://fredblog.stlouisfed.org/feed/",None],
 ["Federal Reserve","FEDS Notes","https://www.federalreserve.gov/feeds/feds_notes.xml",None],
 ["BIS","Central bank speech","https://www.bis.org/doclist/cbspeeches.rss",None],
 ["ECB","Blog","https://www.ecb.europa.eu/rss/blog.html",None],
 ["NBER","Working paper","https://www.nber.org/rss/new.xml",r"behavio|investor|sentiment|inflation expectation|household financ|retire|saving|financial literacy|stock market|stock return|portfolio|mutual fund|401\\(k\\)|pension|wealth|bubble|panic|overconfiden|loss aversion"],
]
TOPICS={
 "inflation":r"inflation|prices|price stability|cpi|pce|cost of living",
 "jobs":r"labor|labour|employment|unemployment|jobs|wages|workers|hiring",
 "rates":r"interest rate|policy rate|monetary policy|federal funds|rate cut|rate hike|yields?|treasur",
 "markets":r"stock|equit|asset price|financial market|volatil|bond market|credit spread",
 "behavior":r"behavio|sentiment|expectation|belief|confidence|psycholog|household|investor|attention|uncertainty",
 "global":r"global|international|china|europe|euro area|emerging|trade|tariff|dollar",
 "banks":r"bank|financial stability|liquidity|capital|supervis|credit",
 "growth":r"growth|gdp|productivity|recession|output|demand|consumer spending|outlook",
}
CAUTION=r"risk|downside|uncertain|slow|weak|recession|stress|vulnerab|elevated inflation|persistent|tighten|headwind|decline|fragil|concern|deteriorat|tariff"
CONSTRUCT=r"resilien|strong|robust|improv|easing inflation|disinflation|progress|solid|healthy|recover|stabiliz|cooling inflation|soft landing|upside"

def tone(text):
    t=text.lower(); c=len(re.findall(CAUTION,t)); g=len(re.findall(CONSTRUCT,t))
    if c>=g+2: return "cautious"
    if g>=c+2: return "constructive"
    return "neutral"
def speaker(title):
    m=re.match(r"^\s*([A-Z][A-Za-z.\- ]+?)\s*,\s*(.+)$",title)
    if m and len(m.group(1).split())<=4: return m.group(1).strip(),m.group(2).strip()
    return "",title

p=pathlib.Path("data/experts.json")
try: old=json.loads(p.read_text()).get("items",[])
except (OSError,ValueError): old=[]
rows={x["url"]:x for x in old if not (x.get("source")=="NBER" and not re.search(FEEDS[-1][3],x.get("title",""),re.I))}
errors=[]; now=datetime.now(timezone.utc)
A="{http://www.w3.org/2005/Atom}"
local=lambda tag:tag.rsplit("}",1)[-1] if isinstance(tag,str) else ""
def txt(it,name):
    for c in it:
        if local(c.tag)==name: return (c.text or "").strip()
    return ""
for source,kind,url,filt in FEEDS:
    try:
        req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 (personal research reader)"})
        with urllib.request.urlopen(req,timeout=45) as r: root=ET.fromstring(r.read(6000000))
        entries=[e for e in root.iter() if local(e.tag) in ("item","entry")]
        found=0
        for it in entries[:40]:
            title=plain(txt(it,"title"))
            link=txt(it,"link").strip()
            if not link:
                e=next((c for c in it if local(c.tag)=="link"),None); link=(e.get("href","") if e is not None else "").strip()
            if link.startswith("http://"): link="https://"+link[7:]
            if not title or urlparse(link).scheme!="https": continue
            raw=txt(it,"description") or txt(it,"summary") or txt(it,"content") or ""
            summ=clip(plain(raw))
            if filt and not re.search(filt,title,re.I): continue
            d=txt(it,"pubDate") or txt(it,"published") or txt(it,"updated") or txt(it,"date")
            try: date=parsedate_to_datetime(d).astimezone(timezone.utc).isoformat()
            except (ValueError,TypeError):
                try: date=datetime.fromisoformat(d.strip().replace("Z","+00:00")).isoformat()
                except ValueError: date=""
            who,headline=speaker(title) if kind in ("Speech","Testimony","Central bank speech") else ("",title)
            m=re.match(r"^(.*?)\s+--\s+by\s+(.+)$",headline)
            if m: headline,who=m.group(1).strip(),m.group(2).strip()
            if not date and source=="NBER": date=rows.get(link,{}).get("published") or now.isoformat()
            text=title+" "+summ
            tags=[k for k,rx in TOPICS.items() if re.search(rx,text,re.I)][:3]
            rows[link]={"source":source,"kind":kind,"who":who,"title":headline,"summary":summ,"url":link,"published":date,
                        "topics":tags,"tone":tone(text),"collected":rows.get(link,{}).get("collected",now.isoformat())}
            found+=1
        if not found: errors.append(f"{source} {kind}: no usable items")
    except Exception as e: errors.append(f"{source} {kind}: collection failed ({type(e).__name__})")
cut=(now-timedelta(days=120)).isoformat()
items=[x for x in rows.values() if (x.get("published") or x.get("collected",""))>=cut]
items.sort(key=lambda x:x.get("published") or x.get("collected",""),reverse=True)
p.parent.mkdir(exist_ok=True)
p.write_text(json.dumps({"generated":now.isoformat(),"errors":errors,"items":items[:400]},indent=1))
print(len(items),"items;",len(errors),"errors:",errors)
