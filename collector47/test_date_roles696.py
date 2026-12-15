import unittest
from date_roles696 import extract_roles

class DateRolesTests(unittest.TestCase):
    def test_separate_roles(self):
        rows = extract_roles('Compras hasta el 31 de diciembre de 2026; Cashback el 11 de enero de 2027; Inscripción hasta 20/12/2026; Canje hasta 2027-02-28; Viajes hasta 31 de marzo de 2027')
        self.assertEqual([r['role_hint'] for r in rows], ['purchase','cashback','enrollment','redemption','travel'])
        self.assertTrue(all(r['status']=='review_required' for r in rows))
    def test_stay_is_not_purchase_or_travel(self):
        rows = extract_roles('Compra 15/12/2026; Estadía 10/01/2027; Viaje 20/01/2027; Inscripción 01/12/2026; Canje 21/01/2027; Abono 05/02/2027')
        self.assertEqual([r['role_hint'] for r in rows],
                         ['purchase', 'stay', 'travel', 'enrollment', 'redemption', 'cashback'])

    def test_ambiguous(self):
        rows = extract_roles('Compras y canje hasta el 31 de diciembre de 2026; Vigencia hasta 2027-01-31')
        self.assertEqual([r['role_hint'] for r in rows], [None,None])
    def test_original_evidence(self):
        text = 'Inscripción hasta 20/12/2026'
        self.assertEqual(extract_roles(text)[0]['context'],text)
        self.assertEqual(extract_roles('Sin fecha'),[])

    def test_bank_source_adapted_cases(self):
        # Bci: https://www.bci.cl/personas/paga-con-qr
        rows = extract_roles('Compras hasta 31 de diciembre de 2026; Cashback desde 11 de enero de 2027')
        self.assertEqual([r['role_hint'] for r in rows], ['purchase','cashback'])
        # Scotia: https://www.scotiabankchile.cl/planes-cuenta-corriente
        rows = extract_roles('Compras entre 01 de diciembre 2026 y 15 de enero de 2027 con plan contratado durante diciembre')
        self.assertEqual([r['literal'] for r in rows], ['01 de diciembre 2026','15 de enero de 2027'])
        self.assertTrue(all(r['role_hint'] is None for r in rows))
        self.assertTrue(all(r['status']=='review_required' for r in rows))

    def test_itau_numeric_and_exclusions(self):
        rows = extract_roles('Vigencia 28-10-2026 a 02-05-2027; Fechas excluidas: 18 de diciembre al 11 de enero')
        self.assertEqual([r['literal'] for r in rows], ['28-10-2026','02-05-2027','18 de diciembre','11 de enero'])
        self.assertEqual([r['role_hint'] for r in rows], [None,None,'exclusion','exclusion'])
        self.assertTrue(all(r['status']=='review_required' for r in rows))

if __name__ == '__main__':
    unittest.main()
