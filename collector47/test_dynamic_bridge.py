import unittest
from unittest.mock import Mock, patch
import dynamic_bridge as bridge

class BridgeTests(unittest.TestCase):
    def test_all_candidates_review_only(self):
        fetch = Mock()
        fetch.stats = {}
        with patch.object(bridge.deep, 'extract', return_value={'status':'verified'}) as extract:
            result = bridge.pilot(fetch, '2026-12-15')
        self.assertEqual(result['attempted'], 5)
        self.assertEqual(result['published'], 0)
        self.assertEqual(extract.call_count, 5)
        self.assertTrue(all(r['status']=='review_required' for r in result['records']))
        self.assertEqual(len({c.args[0] for c in fetch.call_args_list}), 5)

    def test_lifecycle_evidence_survives_incomplete_template(self):
        page = bridge.deep.ScopedHTML()
        page.feed('<main><h1>Prueba</h1><p>20% con tarjetas de crédito. Tope $10.000. No acumulable.</p>'
                  '<p>Compras hasta el 31 de diciembre de 2026</p>'
                  '<p>Canje hasta el 31 de enero de 2027</p><p>${plan}</p></main>')
        row = bridge.pilot(lambda url, host: page, '2026-12-15')['records'][0]
        self.assertIsNone(row['record'])
        self.assertEqual(row['status'], 'review_required')
        self.assertIn('No acumulable', row['excerpt'])
        ev = row['evidence']
        self.assertEqual(ev['percentages'], [20])
        self.assertEqual(ev['caps'][0]['clp'], 10000)
        self.assertTrue(ev['card_context'])
        self.assertEqual([x['role_hint'] for x in ev['date_role_hints']], ['purchase', 'redemption'])

    def test_block_stops_requests(self):
        fetch = Mock(side_effect=PermissionError('blocked'))
        fetch.stats = {}
        result = bridge.pilot(fetch, '2026-12-15')
        self.assertEqual(fetch.call_count, 1)
        self.assertEqual(result['records'][0]['status'], 'pending')
        self.assertEqual(result['published'], 0)

    def test_other_error_continues(self):
        fetch = Mock(side_effect=[ValueError('missing'), None, None, None, None])
        fetch.stats = {}
        with patch.object(bridge.deep, 'extract', return_value={'record':None}):
            result = bridge.pilot(fetch, '2026-12-15')
        self.assertEqual(result['attempted'], 5)
        self.assertEqual(result['records'][0]['status'], 'pending')
        self.assertIsNone(result['records'][1]['record'])

if __name__ == '__main__':
    unittest.main()
