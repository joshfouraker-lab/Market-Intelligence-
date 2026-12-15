"""Review-only BLS collector. Writes no production files automatically."""
import json
from datetime import datetime, timezone
from urllib.request import Request, urlopen
from bls_validate import normalize

URL = 'https://api.bls.gov/publicAPI/v1/timeseries/data/'
SERIES = ('LNS14000000','CES0000000001','CUSR0000SA0','CUSR0000SA0L1E','CES0500000003','LNS11300000')

def collect(now, opener=urlopen):
    request = Request(URL, data=json.dumps({'seriesid': list(SERIES), 'startyear': str(now.year-2), 'endyear': str(now.year)}).encode(), headers={'Content-Type':'application/json'}, method='POST')
    with opener(request, timeout=30) as response:
        payload = json.load(response)
    if payload.get('message'):
        raise ValueError('BLS returned warnings; review before publication')
    rows = normalize(payload, SERIES, now.strftime('%Y-%m'))
    return {'retrieved_at': now.isoformat(), 'source': URL, 'publication_dates': None, 'series': rows}

if __name__ == '__main__':
    print(json.dumps(collect(datetime.now(timezone.utc)), allow_nan=False, indent=2))
