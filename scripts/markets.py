"""Collect market and economic series for the MERLIN morning brief.

Reads FRED's public graph CSV endpoint (no API key) and writes
data/markets.json with recent observations for each series. A failed
series keeps its previous observations and is listed in "errors", so one
bad request never blanks the brief.
"""
import csv, io, json, pathlib, sys, time, urllib.request
from datetime import date, datetime, timedelta, timezone

OUT = pathlib.Path("data/markets.json")

# id, label, group, unit, how to describe change, frequency
SERIES = [
    ("SP500", "S&P 500", "markets", "index", "pct", "d"),
    ("DJIA", "Dow", "markets", "index", "pct", "d"),
    ("NASDAQCOM", "Nasdaq", "markets", "index", "pct", "d"),
    ("VIXCLS", "VIX", "markets", "level", "pts", "d"),
    ("DGS10", "10-yr Treasury", "rates", "pct", "bp", "d"),
    ("DGS2", "2-yr Treasury", "rates", "pct", "bp", "d"),
    ("DFF", "Fed funds rate", "rates", "pct", "bp", "d"),
    ("MORTGAGE30US", "30-yr mortgage", "rates", "pct", "bp", "w"),
    ("BAMLH0A0HYM2", "High-yield spread", "rates", "pct", "bp", "d"),
    ("DCOILWTICO", "Oil (WTI)", "markets", "usd", "pct", "d"),
    ("DTWEXBGS", "US dollar", "markets", "index", "pct", "d"),
    ("UNRATE", "Unemployment rate", "economy", "pct", "pp", "m"),
    ("CPIAUCSL", "Inflation (CPI)", "economy", "yoy", "pp", "m"),
    ("PAYEMS", "Payroll jobs", "economy", "jobs", "k", "m"),
    ("USCONS", "Construction jobs", "trades", "jobs", "k", "m"),
    ("HOUST", "Housing starts", "trades", "rate_k", "pct", "m"),
    ("WPUSI012011", "Construction materials prices", "trades", "yoy", "pp", "m"),
]

# Enough history for a 3-month chart, and 13 months for year-over-year.
LOOKBACK = {"d": 150, "w": 200, "m": 800}


def parse(text):
    """Return [[date, value], ...] from a FRED graph CSV, skipping blanks."""
    rows = []
    reader = csv.reader(io.StringIO(text))
    header = next(reader, None)
    if not header or len(header) < 2:
        raise ValueError("unexpected header")
    for row in reader:
        if len(row) < 2:
            continue
        day, raw = row[0].strip(), row[1].strip()
        if raw in ("", "."):
            continue
        try:
            datetime.strptime(day, "%Y-%m-%d")
            rows.append([day, round(float(raw), 4)])
        except ValueError:
            continue
    return rows


def yoy(rows):
    """Turn a monthly index into year-over-year percent change."""
    by = {d: v for d, v in rows}
    out = []
    for d, v in rows:
        prev = f"{int(d[:4]) - 1}{d[4:]}"
        if prev in by and by[prev]:
            out.append([d, round((v / by[prev] - 1) * 100, 2)])
    return out


def fetch(sid, start):
    url = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={sid}&cosd={start}"
    req = urllib.request.Request(url, headers={"User-Agent": "MERLIN market brief (GitHub Actions)"})
    last = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read(2_000_000).decode("utf-8", "replace")
        except Exception as e:  # retry transient failures
            last = e
            time.sleep(2 * (attempt + 1))
    raise last


def main():
    try:
        previous = json.loads(OUT.read_text())
        old = {s["id"]: s for s in previous.get("series", [])}
        age = datetime.now(timezone.utc) - datetime.fromisoformat(previous["generated"])
    except (OSError, ValueError, KeyError, TypeError):
        old, age = {}, None
    # The research workflow runs every 15 minutes; FRED updates daily.
    if age is not None and age < timedelta(hours=3) and "--force" not in sys.argv:
        print(f"markets.json is {age} old; skipping")
        return 0
    today = date.today()
    series, errors = [], []
    for sid, label, group, unit, change, freq in SERIES:
        start = (today - timedelta(days=LOOKBACK[freq])).isoformat()
        entry = {"id": sid, "label": label, "group": group, "unit": unit, "change": change, "freq": freq}
        try:
            rows = parse(fetch(sid, start))
            if unit == "yoy":
                rows = yoy(rows)
            if not rows:
                raise ValueError("no observations")
            entry["obs"] = rows[-130:] if freq == "d" else rows[-26:]
        except Exception as e:
            errors.append(f"{label}: collection failed ({type(e).__name__})")
            if sid in old and old[sid].get("obs"):
                entry["obs"] = old[sid]["obs"]
                entry["stale"] = True
            else:
                continue
        series.append(entry)
    if not series:
        print("No series collected; leaving markets.json unchanged", file=sys.stderr)
        return 1
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps({
        "generated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source": "Federal Reserve Bank of St. Louis (FRED)",
        "errors": errors,
        "series": series,
    }, indent=1))
    print(f"{len(series)} series, {len(errors)} errors")
    return 0


if __name__ == "__main__":
    sys.exit(main())
