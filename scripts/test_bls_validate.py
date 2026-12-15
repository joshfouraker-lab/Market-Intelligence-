"""Synthetic fixtures only; never publish these as economic observations."""
import unittest
from bls_validate import normalize

SID = 'LNS14000000'
def row(period='M01', value='4.2', year='2026', footnotes=None):
    return dict(period=period, value=value, year=year, footnotes=footnotes or [])
def payload(rows):
    return dict(status='REQUEST_SUCCEEDED', Results=[dict(series=[dict(seriesID=SID, data=rows)])])
class ValidatorTests(unittest.TestCase):
    def check(self, p):
        return normalize(p, [SID], '2026-12')[SID]
    def test_sort_zero_missing_annual_footnotes(self):
        note=[{'code':'P','text':'Preliminary.'}]
        result=self.check(payload([row('M03','-',footnotes=note),row('M13','99'),row('M02','0'),row()]))
        self.assertEqual([r['month'] for r in result], ['2026-01','2026-02','2026-03'])
        self.assertEqual([r['value'] for r in result], [4.2,0,None])
        self.assertEqual(result[-1]['footnotes'],note)
    def test_reject_bad_rows(self):
        for rows in ([row(),row()], [row(year='2027')], [row('M14')], [row(value='NaN')], [row(value='Infinity')], [row(value='-')], []):
            with self.subTest(rows=rows), self.assertRaises(ValueError):
                self.check(payload(rows))
    def test_failed_status(self):
        with self.assertRaises(ValueError): self.check({'status':'REQUEST_FAILED'})
    def test_missing_series(self):
        with self.assertRaises(ValueError): self.check({'status':'REQUEST_SUCCEEDED','Results':{'series':[]}})
    def test_duplicate_series(self):
        p=payload([row()]); p['Results']*=2
        with self.assertRaises(ValueError): self.check(p)
    def test_object_results(self):
        p=payload([row()]); p['Results']=p['Results'][0]
        self.assertEqual(self.check(p)[0]['value'],4.2)
if __name__ == '__main__': unittest.main()
