import io, json, unittest
from datetime import datetime, timezone
from bls_collect import collect, SERIES

class CollectorTests(unittest.TestCase):
    def test_batch(self):
        def opener(req, timeout):
            self.assertEqual(req.get_method(), 'POST')
            self.assertEqual(json.loads(req.data)['seriesid'], list(SERIES))
            return io.BytesIO(json.dumps({'status':'REQUEST_SUCCEEDED','Results':[{'series':[{'seriesID':s,'data':[{'year':'2026','period':'M11','value':'0'}]} for s in SERIES]}]}).encode())
        result = collect(datetime(2026,12,15,tzinfo=timezone.utc), opener)
        self.assertEqual(len(result['series']),6)
        self.assertIsNone(result['publication_dates'])
    def test_warning(self):
        with self.assertRaises(ValueError):
            collect(datetime(2026,12,15,tzinfo=timezone.utc), lambda *a, **k: io.BytesIO(b'{"message":["warning"]}'))
    def test_network_failure(self):
        def fail(*a, **k): raise OSError('offline')
        with self.assertRaises(OSError): collect(datetime(2026,12,15,tzinfo=timezone.utc), fail)
