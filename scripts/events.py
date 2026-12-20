"""Collect major world events from public world-news RSS feeds into data/events.json, for the ambient world board.
Each headline is placed on the map by the first country or place it names, scored for how big a deal it is
(war, missiles, coups, sanctions, oil, elections, disasters, deals) and given a simple keyword tone: good or bad.
Nothing is predicted; it is a keyword read of public headlines. Personal research use only."""
import json, pathlib, re, urllib.request, xml.etree.ElementTree as ET
from html.parser import HTMLParser
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from urllib.parse import urlparse

FEEDS=[
 ["BBC","https://feeds.bbci.co.uk/news/world/rss.xml"],
 ["Al Jazeera","https://www.aljazeera.com/xml/rss/all.xml"],
 ["NPR","https://feeds.npr.org/1004/rss.xml"],
 ["DW","https://rss.dw.com/rdf/rss-en-world"],
 ["Guardian","https://www.theguardian.com/world/rss"],
 ["CNBC","https://www.cnbc.com/id/100727362/device/rss/rss.html"],
]
# [label, lat, lon, regex]: the first match in the headline (then the summary) places the event
PLACES=[
 ["Strait of Hormuz",26.6,56.3,r"hormuz"],["Red Sea",15.5,41.5,r"red sea|houthi|bab el-mandeb"],["Suez Canal",30.6,32.3,r"suez"],["Panama Canal",9.1,-79.7,r"panama canal"],
 ["Taiwan Strait",24.5,119.5,r"taiwan strait"],["South China Sea",13,114,r"south china sea|spratly|scarborough"],["Black Sea",43.4,34,r"black sea"],
 ["Gaza",31.4,34.4,r"\bgaza|hamas"],["West Bank",31.9,35.2,r"west bank"],["North Korea",40,127,r"north korea|pyongyang|kim jong"],["South Korea",36.5,127.8,r"south korea|seoul"],
 ["Taiwan",23.7,121,r"taiwan|taipei"],["Hong Kong",22.3,114.2,r"hong kong"],["China",35,105,r"china|chinese|beijing|xi jinping"],["Japan",36,138,r"japan|tokyo"],
 ["Russia",56,38,r"russia|moscow|kremlin|putin"],["Ukraine",49,32,r"ukrain|kyiv|zelensky"],["Israel",31.5,34.9,r"israel|netanyahu|idf\b"],["Iran",32.4,53.7,r"iran|tehran"],
 ["Iraq",33.2,43.7,r"iraq|baghdad"],["Syria",35,38.5,r"syria|damascus"],["Lebanon",33.9,35.8,r"lebanon|hezbollah|beirut"],["Yemen",15.5,48,r"yemen"],
 ["Saudi Arabia",24,45,r"saudi|riyadh|opec"],["Qatar",25.3,51.2,r"qatar|doha"],["UAE",24,54,r"emirates|\buae\b|dubai|abu dhabi"],["Turkey",39,35,r"turkey|t[üu]rkiye|erdogan|ankara"],
 ["Egypt",26.8,30.8,r"egypt|cairo"],["Sudan",15.5,30,r"sudan|khartoum"],["Ethiopia",9.1,40.5,r"ethiopia"],["Somalia",5.2,46.2,r"somalia"],["Libya",27,17,r"libya"],
 ["Nigeria",9.1,8.7,r"nigeria"],["Congo",-2.9,23.7,r"congo|kinshasa"],["South Africa",-30.6,22.9,r"south africa|johannesburg|pretoria"],["Kenya",0,38,r"kenya|nairobi"],["Sahel",15,0,r"\bmali\b|niger\b|burkina"],
 ["India",22,79,r"india|modi|delhi|mumbai"],["Pakistan",30,70,r"pakistan|islamabad"],["Afghanistan",34,66,r"afghan|taliban"],["Bangladesh",23.7,90.3,r"bangladesh"],
 ["Myanmar",21,96,r"myanmar"],["Thailand",15.8,101,r"thailand|bangkok"],["Vietnam",16,107.8,r"vietnam"],["Philippines",12.9,122,r"philippine|manila"],["Indonesia",-2.5,118,r"indonesia|jakarta"],
 ["Australia",-25,134,r"australia|canberra|sydney"],["New Zealand",-41,174,r"new zealand"],
 ["United Kingdom",53,-1.5,r"\buk\b|britain|british|london|starmer"],["France",46.5,2.5,r"france|french|paris|macron"],["Germany",51,10,r"germany|german|berlin"],
 ["European Union",50.8,4.4,r"european union|\beu\b|brussels|eurozone"],["Italy",42.8,12.5,r"italy|rome"],["Spain",40,-3.7,r"spain|madrid"],["Poland",52,19,r"poland|warsaw"],
 ["Venezuela",7,-66,r"venezuela|caracas|maduro"],["Colombia",4.6,-74,r"colombia|bogot"],["Brazil",-10,-52,r"brazil|lula|bras[ií]lia"],["Argentina",-34.6,-64,r"argentin|milei|buenos aires"],
 ["Chile",-33.4,-70.6,r"chile"],["Peru",-9.2,-75,r"\bperu\b|lima"],["Ecuador",-1.8,-78.2,r"ecuador"],["Mexico",23.6,-102.5,r"mexic"],["Cuba",21.5,-79,r"cuba|havana"],["Haiti",19,-72.3,r"haiti"],
 ["Canada",56,-106,r"canada|canadian|ottawa|carney"],["Greenland",72,-40,r"greenland"],["United States",39,-98,r"\bus\b|u\.s\.|united states|america|washington|trump|congress|white house|pentagon"],
]
# how big a deal: each match adds weight; only events above the bar make the map
BIG=[(r"missile|ballistic|icbm|nuclear|warhead",4),(r"\bwar\b|invasion|invade|offensive|airstrike|air strike|strikes?\b|bombard|shelling|drone attack",3),
 (r"coup|martial law|assassinat|ceasefire|truce|peace (deal|talks|agreement)",3),(r"sanction|tariff|embargo|blockade",3),(r"oil|opec|tanker|shipping|pipeline|gas supply",2),
 (r"earthquake|tsunami|hurricane|typhoon|cyclone|flood|wildfire|volcano|famine",3),(r"election|referendum|protest|unrest|riot|resign|impeach",2),
 (r"default|currency|central bank|rate (cut|hike)|stock market|markets? (fall|plunge|rally|soar)|recession",2),(r"killed|dead|deaths|casualt",2),(r"deal|agreement|summit|treaty|accord",1),(r"hormuz|strait|seiz|hijack|piracy",3),(r"threat|warn|tension",1)]
BAD=r"missile|attack|strike|war\b|kill|dead|death|invasion|bomb|shelling|crisis|collapse|sanction|tariff|coup|protest|unrest|earthquake|flood|famine|threat|tension|clash|seize|arrest|plunge|default|recession|blockade|hostage|explosion|fire\b|crash|escalat"
GOOD=r"ceasefire|truce|peace|deal|agreement|accord|release[ds]?|freed|rescue|recover|rally|record high|growth|elected|wins?\b|breakthrough|aid\b|reopen|de-escalat|cooperat|summit|lifts? sanction|cut tariff"
KIND=[("conflict",r"missile|war\b|strike|attack|explosion|assassinat|invasion|military|troops|drone|shelling|bomb|ceasefire|truce"),("disaster",r"earthquake|tsunami|hurricane|typhoon|cyclone|flood|wildfire|volcano|famine|storm"),
 ("trade",r"tariff|sanction|trade|embargo|export|import|oil|opec|shipping|tanker"),("politics",r"election|protest|coup|resign|government|president|prime minister|parliament|vote"),("economy",r"economy|inflation|central bank|currency|market|debt|default|gdp")]

class PlainText(HTMLParser):
    def __init__(self): super().__init__(); self.parts=[]
    def handle_data(self,d): self.parts.append(d)
def plain(v):
    p=PlainText(); p.feed(v or ''); return ' '.join(' '.join(p.parts).split())
local=lambda tag:tag.rsplit("}",1)[-1] if isinstance(tag,str) else ""
def txt(it,name):
    for c in it:
        if local(c.tag)==name: return (c.text or "").strip()
    return ""
def place(text):
    t=text.lower()
    for label,la,lo,rx in PLACES:
        if re.search(rx,t): return label,la,lo
    return None
LABOR=r"union|workers|walkout|labou?r|employees|staff|nurses|teachers|pay dispute"
def score(text,ctx=""):
    t=text.lower()
    # a labour strike is not a military strike
    if re.search(LABOR,(ctx or text).lower()) or re.search(r"central bank|potential strike",t): t=re.sub(r"\bstrikes?\b","",t)
    return sum(w for rx,w in BIG if re.search(rx,t))
def tone(text):
    t=text.lower(); b=len(re.findall(BAD,t)); g=len(re.findall(GOOD,t))
    return "good" if g>b else "bad" if b>g else "mixed"
def kind(text):
    t=text.lower()
    for k,rx in KIND:
        if re.search(rx,t): return k
    return "world"

def collect(fetch):
    now=datetime.now(timezone.utc); rows={}; errors=[]
    for source,url in FEEDS:
        try:
            root=ET.fromstring(fetch(url)); found=0
            for it in [e for e in root.iter() if local(e.tag) in ("item","entry")][:60]:
                title=plain(txt(it,"title")); link=txt(it,"link").strip()
                if not link:
                    e=next((c for c in it if local(c.tag)=="link"),None); link=(e.get("href","") if e is not None else "").strip()
                if not title or urlparse(link).scheme not in ("https","http"): continue
                summ=plain(txt(it,"description") or txt(it,"summary"))[:400]
                d=txt(it,"pubDate") or txt(it,"published") or txt(it,"updated") or txt(it,"date")
                try: date=parsedate_to_datetime(d).astimezone(timezone.utc)
                except (ValueError,TypeError):
                    try: date=datetime.fromisoformat(d.strip().replace("Z","+00:00")).astimezone(timezone.utc)
                    except ValueError: date=now
                if date<now-timedelta(days=4): continue
                text=title+". "+summ; s=score(title,text)*2+score(summ,text); p=place(title) or place(summ)
                if s<5 or not p: continue
                key=re.sub(r"[^a-z]","",title.lower())[:60]
                if key in rows: continue
                rows[key]={"title":title,"summary":summ[:240],"url":link.replace("http://","https://",1),"source":source,"published":date.isoformat(),
                           "place":p[0],"lat":p[1],"lon":p[2],"score":s,"tone":tone(text),"kind":kind(text),"hormuz":bool(re.search(r"hormuz|persian gulf|gulf of oman|tanker",text,re.I))}
                found+=1
            if not found: errors.append(f"{source}: no big events")
        except Exception as e: errors.append(f"{source}: collection failed ({type(e).__name__})")
    items=sorted(rows.values(),key=lambda x:(x["score"],x["published"]),reverse=True)
    # no more than 3 per place, 40 in all, so one story doesn't crowd the map
    per={};out=[]
    for x in items:
        if per.get(x["place"],0)>=3: continue
        per[x["place"]]=per.get(x["place"],0)+1; out.append(x)
        if len(out)>=40: break
    return {"generated":now.isoformat(),"note":"Headlines from public world-news feeds, placed by the first country or place they name. Size = keyword read of how big the story is; good/bad = keyword tone. Not a forecast.","errors":errors,"items":out}

def fetch(url):
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 (personal research reader)"})
    with urllib.request.urlopen(req,timeout=40) as r: return r.read(6000000)

if __name__=="__main__":
    data=collect(fetch); p=pathlib.Path("data/events.json")
    if not data["items"] and p.exists(): print("no events collected; keeping the previous file",data["errors"])
    else:
        p.parent.mkdir(exist_ok=True); p.write_text(json.dumps(data,indent=1)); print(len(data["items"]),"events;",data["errors"])
