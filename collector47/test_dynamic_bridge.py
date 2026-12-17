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
