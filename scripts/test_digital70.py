import unittest

from digital70 import ROOT, FILES, check, duplicate, read, validate


class DigitalTest(unittest.TestCase):
    def setUp(self):
        self.rows = read(ROOT / 'data/digital70_reviewed.json')
        self.row = self.rows[0]
        self.catalogs = {name: [] for name in FILES}

    def test_snapshot(self):
        self.assertFalse(check()['errors'])

    def test_invalid_fields(self):
        for patch in [{'days': [7]}, {'end': '2026-02-30'}, {'channels': []},
                      {'cap_clp': -1}, {'benefit_type': 'otro'},
                      {'url': 'https://www.tarjetacencosud.cl.example.org/test'}]:
            with self.subTest(patch=patch), self.assertRaises(ValueError):
                validate([{**self.row, **patch}], [], self.catalogs)

    def test_overlap_in_other_file(self):
        clone = dict(self.row, id='otro', name=' MARGO ', url=self.row['url']+'?utm_source=test')
        self.catalogs[FILES[-1]] = [clone]
        with self.assertRaisesRegex(ValueError, 'Duplicado'):
            validate([self.row], [], self.catalogs)

    def test_shared_source(self):
        variants = [r for r in self.rows if r['name'] == 'Santa Brasa']
        self.assertEqual(len(variants), 3)
        self.assertFalse(duplicate(variants[0], variants[1]))

    def test_pending_overlap(self):
        with self.assertRaises(ValueError):
            validate([self.row], [dict(self.row, reason='conflicto')], self.catalogs)


if __name__ == '__main__':
    unittest.main()
