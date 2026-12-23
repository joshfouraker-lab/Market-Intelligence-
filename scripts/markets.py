"""Collect market and economic series for the MERLIN morning brief.

Reads FRED's public graph CSV endpoint (no API key) and writes
data/markets.json with recent observations for each series. A failed
series keeps its previous observations and is listed in "errors", so one
bad request never blanks the brief.
"""
import csv, io, json, os, pathlib, sys, time, urllib.parse, urllib.request
from datetime import date, datetime, timedelta, timezone

OUT = pathlib.Path("data/markets.json")
HIST = OUT.parent / "markets-history.json"

# id, label, group, unit, how to describe change, frequency
SERIES = [
    # markets
    ("SP500", "S&P 500", "markets", "index", "pct", "d"),
    ("DJIA", "Dow", "markets", "index", "pct", "d"),
    ("NASDAQCOM", "Nasdaq", "markets", "index", "pct", "d"),
    ("VIXCLS", "VIX", "markets", "level", "pts", "d"),
    ("DCOILWTICO", "Oil (WTI)", "markets", "usd", "pct", "d"),
    ("DTWEXBGS", "US dollar", "markets", "index", "pct", "d"),
    # rates and credit
    ("DGS3MO", "3-month Treasury", "rates", "pct", "bp", "d"),
    ("DGS2", "2-yr Treasury", "rates", "pct", "bp", "d"),
    ("DGS10", "10-yr Treasury", "rates", "pct", "bp", "d"),
    ("DGS30", "30-yr Treasury", "rates", "pct", "bp", "d"),
    ("DFII10", "10-yr real yield", "rates", "pct", "bp", "d"),
    ("T10YIE", "10-yr breakeven inflation", "rates", "pct", "bp", "d"),
    ("T10Y2Y", "10-yr minus 2-yr", "rates", "pct", "bp", "d"),
    ("T10Y3M", "10-yr minus 3-month", "rates", "pct", "bp", "d"),
    ("DFF", "Fed funds rate", "rates", "pct", "bp", "d"),
    ("SOFR", "SOFR", "rates", "pct", "bp", "d"),
    ("MORTGAGE30US", "30-yr mortgage", "rates", "pct", "bp", "w"),
    ("BAMLH0A0HYM2", "High-yield spread", "credit", "pct", "bp", "d"),
    ("BAMLC0A0CM", "Investment-grade spread", "credit", "pct", "bp", "d"),
    ("BAMLH0A3HYC", "CCC and lower spread", "credit", "pct", "bp", "d"),
    ("NFCI", "Financial conditions (NFCI)", "credit", "level", "pts", "w"),
    ("STLFSI4", "Financial stress index", "credit", "level", "pts", "w"),
    ("DRCCLACBS", "Credit card delinquency", "credit", "pct", "pp", "q"),
    ("DRTSCILM", "Banks tightening business loans", "credit", "pct", "pp", "q"),
    # Fed and liquidity
    ("WALCL", "Fed balance sheet", "liquidity", "usd_mil", "pct", "w"),
    ("RRPONTSYD", "Overnight reverse repo", "liquidity", "usd_bil", "pct", "d"),
    ("WRMFNS", "Retail money market funds", "liquidity", "usd_bil", "pct", "w"),
    ("M2SL", "M2 money supply", "liquidity", "yoy", "pp", "m"),
    # economy: consumers
    ("PCEC96", "Real consumer spending", "consumer", "usd_bil", "pct", "m"),
    ("RRSFS", "Real retail sales", "consumer", "usd_mil", "pct", "m"),
    ("PSAVERT", "Personal saving rate", "consumer", "pct", "pp", "m"),
    ("DSPIC96", "Real disposable income", "consumer", "usd_bil", "pct", "m"),
    ("UMCSENT", "Consumer sentiment", "consumer", "level", "pts", "m"),
    # economy: labor
    ("UNRATE", "Unemployment rate", "labor", "pct", "pp", "m"),
    ("PAYEMS", "Payroll jobs", "labor", "jobs", "k", "m"),
    ("ICSA", "Initial jobless claims", "labor", "persons", "pct", "w"),
    ("JTSJOL", "Job openings", "labor", "jobs", "pct", "m"),
    ("CES0500000003", "Hourly earnings growth", "labor", "yoy", "pp", "m"),
    ("CIVPART", "Labor force participation", "labor", "pct", "pp", "m"),
    # economy: inflation
    ("CPIAUCSL", "Inflation (CPI)", "inflation", "yoy", "pp", "m"),
    ("CPILFESL", "Core CPI", "inflation", "yoy", "pp", "m"),
    ("PCEPILFE", "Core PCE (Fed's gauge)", "inflation", "yoy", "pp", "m"),
    ("CUSR0000SAH1", "Shelter inflation", "inflation", "yoy", "pp", "m"),
    ("CPIUFDSL", "Food inflation", "inflation", "yoy", "pp", "m"),
    ("CPIMEDSL", "Medical care inflation", "inflation", "yoy", "pp", "m"),
    ("ECIALLCIV", "Employment cost index", "labor", "yoy", "pp", "q"),
    # economy: growth and business
    ("GDPC1", "Real GDP growth", "growth", "yoy", "pp", "q"),
    ("INDPRO", "Industrial production", "growth", "yoy", "pp", "m"),
    ("DGORDER", "Durable goods orders", "growth", "usd_mil", "pct", "m"),
    # housing and the trades
    ("HOUST", "Housing starts", "trades", "rate_k", "pct", "m"),
    ("PERMIT", "Building permits", "trades", "rate_k", "pct", "m"),
    ("USCONS", "Construction jobs", "trades", "jobs", "k", "m"),
    ("TTLCONS", "Construction spending", "trades", "usd_mil", "pct", "m"),
    ("WPUSI012011", "Construction materials prices", "trades", "yoy", "pp", "m"),
    ("CSUSHPINSA", "Home prices", "trades", "yoy", "pp", "m"),
    ("TLRESCONS", "Residential construction spending", "trades", "usd_mil", "pct", "m"),
    ("TLNRESCONS", "Nonresidential construction spending", "trades", "usd_mil", "pct", "m"),
    ("CES2000000003", "Construction hourly earnings", "trades", "usd", "pct", "m"),
    ("JTS2300JOL", "Construction job openings", "trades", "rate_k", "pct", "m"),
    ("WPU081", "Lumber and wood prices", "trades", "yoy", "pp", "m"),
    ("WPU1017", "Steel mill products prices", "trades", "yoy", "pp", "m"),
    ("BUSLOANS", "Business loans at banks", "credit", "usd_bil", "pct", "m"),
    # raw materials: price gauges for the world supply map
    ("PCOPPUSDM", "Copper price", "trades", "yoy", "pp", "m"),
    ("PALUMUSDM", "Aluminum price", "trades", "yoy", "pp", "m"),
    ("MHHNGSP", "Natural gas price", "trades", "yoy", "pp", "m"),
    ("PWHEAMTUSDM", "Wheat price", "trades", "yoy", "pp", "m"),
    ("WPU0652", "Fertilizer prices", "trades", "yoy", "pp", "m"),
    # global
    ("BOPGSTB", "Trade balance", "global", "usd_mil", "abs", "m"),
    # world: the regions on the HQ globe
    ("NIKKEI225", "Nikkei 225", "global", "index", "pct", "d"),
    ("DCOILBRENTEU", "Oil (Brent)", "global", "usd", "pct", "d"),
    ("DEXUSEU", "Euro (US$ per euro)", "global", "level", "pct", "d"),
    ("DEXUSUK", "Pound (US$ per pound)", "global", "level", "pct", "d"),
    ("DEXJPUS", "Yen per US$", "global", "level", "pct", "d"),
    ("DEXCAUS", "Canadian $ per US$", "global", "level", "pct", "d"),
    ("DEXMXUS", "Peso per US$", "global", "level", "pct", "d"),
    ("DEXBZUS", "Real per US$", "global", "level", "pct", "d"),
    ("DEXCHUS", "Yuan per US$", "global", "level", "pct", "d"),
]

# Enough history for a 3-month chart, and 13 months for year-over-year.
# Live pages keep the recent tail (KEEP); data/markets-history.json keeps the whole lookback
# so the site's time machine can rewind about a year with full chart windows.
LOOKBACK = {"d": 560, "w": 800, "m": 1500, "q": 2300}
KEEP = {"d": 130, "w": 60, "m": 26, "q": 20}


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


FETCH_LOG = {}


def fetch_api(sid, start, key):
    """FRED's official API (free key from fredaccount.stlouisfed.org), returned as CSV text like fredgraph."""
    q = urllib.parse.urlencode({"series_id": sid, "observation_start": start, "api_key": key, "file_type": "json"})
    req = urllib.request.Request(f"https://api.stlouisfed.org/fred/series/observations?{q}", headers={"User-Agent": "MERLIN market brief"})
    with urllib.request.urlopen(req, timeout=20) as r:
        data = json.loads(r.read(4_000_000))
    return "observation_date," + sid + "\n" + "\n".join(f"{o['date']},{o['value'] if o['value'] != '.' else ''}" for o in data.get("observations", []))


def fetch(sid, start):
    """Read one FRED series as CSV. Uses the official API when FRED_API_KEY is set, then the public CSV
    download, trying a browser-style request and an undated URL as fallbacks."""
    key = os.environ.get("FRED_API_KEY", "").strip()
    browser = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
    tries = [
        (f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={sid}&cosd={start}", "MERLIN market brief (GitHub Actions)"),
        (f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={sid}&cosd={start}", browser),
        (f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={sid}", browser),
    ]
    last = None
    if key:
        try:
            text = fetch_api(sid, start, key)
            FETCH_LOG["api"] = FETCH_LOG.get("api", 0) + 1
            return text
        except Exception as e:
            last = e
            print(f"{sid}: API failed: {type(e).__name__} {getattr(e, 'code', '') or e}", flush=True)
    for i, (url, ua) in enumerate(tries):
        req = urllib.request.Request(url, headers={"User-Agent": ua, "Accept": "text/csv,*/*"})
        t0 = time.time()
        try:
            with urllib.request.urlopen(req, timeout=15) as r:
                text = r.read(2_000_000).decode("utf-8", "replace")
            if "," not in text.splitlines()[0]:
                raise ValueError("not a CSV")
            FETCH_LOG[i] = FETCH_LOG.get(i, 0) + 1
            return text
        except Exception as e:  # try the next variant
            last = e
            print(f"{sid}: try {i} failed after {time.time() - t0:.1f}s: {type(e).__name__} {getattr(e, 'code', '') or e}", flush=True)
    raise last


def main():
    try:
        previous = json.loads(OUT.read_text())
        old = {s["id"]: s for s in previous.get("series", [])}
        age = datetime.now(timezone.utc) - datetime.fromisoformat(previous["generated"])
    except (OSError, ValueError, KeyError, TypeError):
        old, age = {}, None
    # The research workflow runs every 15 minutes; FRED updates daily.
    # Compare with what was requested last time, so a series FRED rejects does not force a refetch every run.
    asked = set(previous.get("requested") or old) if old else set()
    same_list = asked == {row[0] for row in SERIES}
    failing = len(previous.get("errors") or []) if old else 0
    if failing > len(SERIES) // 2:
        print(f"last run had {failing} errors; collecting again")
    elif same_list and HIST.exists() and age is not None and age < timedelta(hours=3) and "--force" not in sys.argv:
        print(f"markets.json is {age} old; skipping")
        return 0
    today = date.today()
    series, errors, history = [], [], []
    began, ok, failed_run = time.time(), 0, 0
    for sid, label, group, unit, change, freq in SERIES:
        # FRED down or blocking us: stop after 4 straight misses (or 12 minutes) and keep the last good values,
        # so one run cannot tie up the workflow for most of an hour.
        give_up = (ok == 0 and failed_run >= 4) or time.time() - began > 720
        start = (today - timedelta(days=LOOKBACK[freq])).isoformat()
        entry = {"id": sid, "label": label, "group": group, "unit": unit, "change": change, "freq": freq}
        try:
            if give_up:
                raise TimeoutError("skipped: source not responding")
            rows = parse(fetch(sid, start))
            if unit == "yoy":
                rows = yoy(rows)
            if not rows:
                raise ValueError("no observations")
            entry["obs"] = rows[-KEEP[freq]:]
            history.append({**entry, "obs": rows})
            ok, failed_run = ok + 1, 0
        except Exception as e:
            failed_run += 1
            errors.append(f"{label}: collection failed ({type(e).__name__} {getattr(e, 'code', '') or ''})".replace(" )", ")"))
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
        "requested": [row[0] for row in SERIES],
        "series": series,
    }, indent=1))
    if history:
        HIST.write_text(json.dumps({
            "generated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "source": "Federal Reserve Bank of St. Louis (FRED)",
            "keep": KEEP,
            "series": history,
        }, separators=(",", ":")))
    print(f"{len(series)} series, {len(errors)} errors; fetched by {FETCH_LOG}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
