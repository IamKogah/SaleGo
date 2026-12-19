import unittest
from unittest.mock import patch
from collector696 import PublicReader,collect,allowed,seeds,read,ROOT
from activation696 import validate_activation
import datetime as dt


class Collector(unittest.TestCase):
    def test_connectors(self):
        index=seeds(read(ROOT/'docs/control-center/RESEARCH.json')['records'])
        self.assertEqual(len(index),4)
        self.assertTrue(all(index.values()))
        for bank,urls in index.items():
            self.assertTrue(all(allowed(bank,url) for url in urls))
        for url in ['https://banco.santander.cl.evil/beneficios','https://banco.santander.cl/beneficios/../login',
                    'https://banco.santander.cl/beneficios?token=abc']:
            self.assertFalse(allowed('Santander',url))

    def test_robots(self):
        reader=PublicReader()
        with patch.object(reader,'get',return_value=b'User-agent: *\nDisallow: /beneficios') as get:
            with self.assertRaises(PermissionError):
                reader('Santander','https://banco.santander.cl/beneficios')
            self.assertEqual(get.call_count,1)

    def test_pending_only(self):
        target=('Santander','https://banco.santander.cl/beneficios')
        html=b'<a href="/beneficios/a">A</a><a href="https://example.org">B</a> Tope 20% hasta 31/12/2026'
        def run(raw,old=None):
            return collect([target],old or {},lambda *args:raw)
        snapshot=run(html)
        self.assertEqual(len(snapshot['queue']),2)
        old=snapshot['documents']
        self.assertFalse(run(html,old)['queue'])
        for before,after,reason in [(b'20%',b'15%','condiciones'),(b'2026',b'2027','renovación')]:
            item=run(html.replace(before,after),old)['queue'][0]
            self.assertIn(reason,item['reason'])
            self.assertEqual(item['status'],'pending')

    def test_pdf_change_even_without_text(self):
        target=('Scotiabank','https://cdn.aglty.io/scotiabank-chile/pdf-beneficios/a.pdf')
        with patch('collector696.subprocess.run',side_effect=FileNotFoundError):
            first=collect([target],{},lambda *args:b'%PDF-a')
            second=collect([target],first['documents'],lambda *args:b'%PDF-b')
        self.assertEqual(second['queue'][0]['reason'],'cambio de documento')
        self.assertTrue(second['documents'][target[1]]['incomplete'])

    def test_pinned_review(self):
        records=read(ROOT/'docs/control-center/RESEARCH.json')['records']
        offers=[o for o in read(ROOT/'site/ofertas.json') if o.get('manual696') and not o['id'].startswith(('reg70-', 'fin70-'))]
        self.assertEqual(len(offers),77)
        day=dt.date(2026,12,15)
        for o in offers:
            validate_activation(o,records,day)
            with self.assertRaises(ValueError):
                validate_activation(dict(o,terms='sin restricciones'),records,day)
            with self.assertRaises(ValueError):
                validate_activation(o,records,day+dt.timedelta(days=8))

    def test_event_dates_are_separate(self):
        from collector696 import date_roles
        text='Compra 01/12/2026. Inscripción 02/12/2026. Contratación 03/12/2026. Canje 04/12/2026. Estadía 05/12/2026. Cashback 06/12/2026. Compra y abono 07/12/2026.'
        roles=date_roles(text)
        for i,key in enumerate(('purchase','enrollment','contract','redemption','stay','cashback','unclassified'),1):
            self.assertEqual(roles[key],[f'0{i}/12/2026'])

    def test_business_shares_cap(self):
        records=read(ROOT/'docs/control-center/RESEARCH.json')['records']
        variants=[o for o in read(ROOT/'site/itau_expansion.json') if o.get('business_url')]
        self.assertEqual(len(variants),6)
        for o in variants:
            validate_activation(o,records,dt.date(2026,12,15))
            self.assertEqual((o['cap_scope'],o['cap_period'],o['cap_clp']),('holder','monthly',100000))
            self.assertTrue({'Visa Business','Mastercard Business'}<=set(o['card_products']))
