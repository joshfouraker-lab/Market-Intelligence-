"""BLS v1 response validator; no network or publishing side effects."""
import math
import re

def normalize(payload, expected, as_of):
    if payload.get("status") != "REQUEST_SUCCEEDED":
        raise ValueError("BLS request failed")
    results = payload["Results"]
    groups = results if isinstance(results, list) else [results]
    output = {}
    for group in groups:
        for series in group["series"]:
            sid = series["seriesID"]
            if sid not in expected or sid in output:
                raise ValueError("Unexpected or duplicate series")
            rows = {}
            for row in series["data"]:
                period = row["period"]
                if period == "M13":
                    continue
                if not re.fullmatch(r"M(0[1-9]|1[0-2])", period) or not re.fullmatch(r"[0-9]{4}", row["year"]):
                    raise ValueError("Invalid observation date")
                date = row["year"] + "-" + period[1:]
                if date > as_of or date in rows:
                    raise ValueError("Future or duplicate observation")
                raw = row["value"]
                value = None if raw in ("-", "") else float(raw)
                if value is not None and not math.isfinite(value):
                    raise ValueError("Nonfinite observation")
                rows[date] = {"month": date, "value": value, "footnotes": row.get("footnotes", [])}
            if not any(r["value"] is not None for r in rows.values()):
                raise ValueError("Empty series")
            output[sid] = [rows[d] for d in sorted(rows)]
    if set(output) != set(expected):
        raise ValueError("Missing series")
    return output
