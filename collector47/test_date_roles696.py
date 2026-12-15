import unittest
from date_roles696 import extract_roles

class DateRolesTests(unittest.TestCase):
    def test_separate_roles(self):
        rows = extract_roles('Compras hasta el 31 de diciembre de 2026; Cashback el 11 de enero de 2027; Inscripción hasta 20/12/2026; Canje hasta 2027-02-28; Viajes hasta 31 de marzo de 2027')
        self.assertEqual([r['role_hint'] for r in rows], ['purchase','cashback','enrollment','redemption','travel'])
        self.assertTrue(all(r['status']=='review_required' for r in rows))
    def test_ambiguous(self):
        rows = extract_roles('Compras y canje hasta el 31 de diciembre de 2026; Vigencia hasta 2027-01-31')
        self.assertEqual([r['role_hint'] for r in rows], [None,None])
    def test_original_evidence(self):
        text = 'Inscripción hasta 20/12/2026'
        self.assertEqual(extract_roles(text)[0]['context'],text)
        self.assertEqual(extract_roles('Sin fecha'),[])

if __name__ == '__main__':
    unittest.main()
