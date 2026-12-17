"""Keep a copy of each day's morning brief so the site's time machine can show it later.

Copies data/brief.json to data/briefs/<date>.json (once per brief date) and rewrites
data/briefs/index.json with the list of archived dates. Standard library only.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "brief.json"
DEST = ROOT / "data" / "briefs"


def main():
    try:
        brief = json.loads(SRC.read_text())
    except (OSError, ValueError):
        return
    day = str(brief.get("date", ""))
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", day):
        return
    DEST.mkdir(exist_ok=True)
    target = DEST / f"{day}.json"
    text = json.dumps(brief, ensure_ascii=False, separators=(",", ":"))
    if not target.exists() or target.read_text() != text:
        target.write_text(text)
    dates = sorted(p.stem for p in DEST.glob("*.json") if re.fullmatch(r"\d{4}-\d{2}-\d{2}", p.stem))
    index = json.dumps({"dates": dates}, separators=(",", ":"))
    ipath = DEST / "index.json"
    if not ipath.exists() or ipath.read_text() != index:
        ipath.write_text(index)


if __name__ == "__main__":
    main()
