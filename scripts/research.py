import json, pathlib, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timezone
from urllib.parse import urlparse
from email.utils import parsedate_to_datetime
p=pathlib.Path("data/research.json")
try: old=json.loads(p.read_text()).get("items",[])
except (OSError,ValueError): old=[]
feeds={"Federal Reserve":"https://www.federalreserve.gov/feeds/press_all.xml","SEC":"https://www.sec.gov/news/pressreleases.rss","BLS":"https://www.bls.gov/feed/bls_latest.rss","BEA":"https://www.bea.gov/rss/rss.xml"}
rows={x["url"]:x for x in old}
errors=[]
now=datetime.now(timezone.utc).isoformat()
for source,url in feeds.items():
    try:
        req=urllib.request.Request(url,headers={"User-Agent":"Market Intelligence research reader contact joshfouraker-lab GitHub"})
        with urllib.request.urlopen(req,timeout=25) as response:
            root=ET.fromstring(response.read(4000000))
        for item in root.findall(".//item"):
            title=item.findtext("title","").strip()
            link=item.findtext("link","").strip()
            if not title or urlparse(link).scheme!="https": continue
            date=item.findtext("pubDate","")
            try: date=parsedate_to_datetime(date).isoformat()
            except (ValueError,TypeError): date=""
            rows[link]={"title":title,"url":link,"source":source,"published":date,"collected":rows.get(link,{}).get("collected",now)}
    except Exception as e: errors.append(source+": collection failed ("+type(e).__name__+")")
p.parent.mkdir(exist_ok=True)
p.write_text(json.dumps({"generated":now,"errors":errors,"items":sorted(rows.values(),key=lambda x:x.get("published") or x.get("collected",""),reverse=True)[:1000]},indent=2))
