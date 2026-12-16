import io
import unittest
from collections import Counter
from unittest.mock import patch
from urllib.error import HTTPError
from collector696 import (ROOT, PublicReader, collect, inspect_document, read, review_queue, seeds)

BANK='Santander'
URL='https://banco.santander.cl/beneficios'
PAGE=b'<article>Compra 20% hasta 31/12/2026. Tope $10.000 por tarjeta.</article>'


class Reliability(unittest.TestCase):
    def test_inventory_offline(self):
        inventory=seeds(read(ROOT/'docs/control-center/RESEARCH.json')['records'])
        self.assertEqual({b:len(u) for b,u in inventory.items()},
            {'Santander':18,'Scotiabank':8,'Banco Falabella':21,'BancoEstado':11})
        targets=[(b,u) for b in inventory for u in inventory[b]]
        self.assertEqual(len(set(u for b,u in targets)),58)
        self.assertEqual(sum(u.endswith('.pdf') for b,u in targets),1)
        with patch('collector696.subprocess.run') as pdf:
            pdf.return_value.stdout=b'Compra 10% hasta 31/12/2026'
            out=collect(targets,{},lambda b,u:b'%PDF-test' if u.endswith('.pdf') else PAGE)
        self.assertEqual(out['metrics'],dict(consulted=58,blocked=0,with_text=58,incomplete=0,changed=0,discovered=0))
        self.assertEqual(Counter(q['status'] for q in out['queue']),{'pending':58})

    def test_disjoint_html_and_pdf(self):
        blocks=['Archivo 01/01/2023','A Compra 10% hasta 31/12/2026. Tope $2.000',
                'No aplica compra 25/12/2026','B Compra 25% hasta 15/01/2027. Tope $8.000',
                'Abono 12/02/2027','Inscripción 20/12/2026']
        html=''.join('<article>'+s+'</article>' for s in blocks).encode()
        first=inspect_document(BANK,URL,html)
        with patch('collector696.subprocess.run') as pdf:
            pdf.return_value.stdout='\n'.join(blocks).encode()
            second=inspect_document(BANK,URL,b'%PDF-fixture')
        for doc in [first,second]:
            self.assertEqual(doc['date_roles']['purchase'],['15/01/2027','31/12/2026'])
            self.assertEqual(doc['date_roles']['exclusion'],['25/12/2026'])
            self.assertEqual(doc['date_roles']['cashback'],['12/02/2027'])
            self.assertEqual(doc['date_roles']['unclassified'],['01/01/2023'])
            a,b=[v for v in doc['blocks'] if v['rates']]
            self.assertEqual((a['rates'],a['caps'],a['date_roles']),(['10%'],['Tope $2.000'],{'purchase':['31/12/2026']}))
            self.assertEqual(b['date_roles'],{'purchase':['15/01/2027']})

    def test_resolution_and_revision(self):
        def run(body,state):
            return collect([(BANK,URL)]*2,state.get('documents',{}),lambda *_:body,state.get('queue',[]))
        first=run(PAGE,{})
        first['queue']*=2
        again=run(PAGE,first)
        self.assertEqual(len(again['queue']),1)
        key=again['queue'][0]['id']
        again['queue']=review_queue(again['queue'],[key])
        self.assertEqual(run(PAGE,again)['queue'][0]['status'],'resolved')
        self.assertEqual(again['documents'][URL]['status'],'pending')
        with self.assertRaises(ValueError):
            review_queue(again['queue'],['unknown'])
        changed=PAGE.replace(b'20%',b'15%').replace(b'10.000',b'4.000').replace(b'2026',b'2027')
        state=run(changed,again)
        self.assertEqual(state['metrics']['changed'],1)
        self.assertEqual([q['status'] for q in state['queue']],['resolved','pending'])
        last=state['queue'][1]
        for field in ['descuento','tope','vigencia','condiciones']:
            self.assertIn(field,last['reason'])
        self.assertEqual(last['before'],first['documents'][URL])
        self.assertEqual(last['after'],state['documents'][URL])
        self.assertEqual(len(run(changed,run(PAGE,state))['queue']),4)

    @patch('collector696.time.sleep')
    def test_stop_on_denial_redirect_and_throttling(self,sleep):
        for response in [b'bad rules',b'User-agent: *\nDisallow: /',302,429]:
            reader=PublicReader()
            sequence=[response] if isinstance(response,bytes) else [
                b'User-agent: *\nAllow: /',HTTPError(URL,response,'stop',{},io.BytesIO())]
            with patch.object(reader,'get',side_effect=sequence) as request:
                result=collect([(BANK,URL),(BANK,URL+'/a')],{},reader)
                self.assertEqual(request.call_count,len(sequence))
                self.assertEqual(result['metrics']['blocked'],2)
                self.assertFalse(result['documents'])

    def test_size_and_unreadable_pdf(self):
        first=collect([(BANK,URL)],{},lambda *_:PAGE)
        large=collect([(BANK,URL)],first['documents'],lambda *_:b'x'*6000001)
        self.assertEqual(large['documents'],first['documents'])
        self.assertEqual(large['metrics']['blocked'],1)
        with patch('collector696.subprocess.run',side_effect=FileNotFoundError):
            state=collect([(BANK,URL)],{},lambda *_:b'%PDF-scan')
        self.assertEqual(state['metrics']['incomplete'],1)
        self.assertEqual(state['metrics']['with_text'],0)
        self.assertEqual(state['queue'][0]['status'],'pending')

    def test_fixed_discount_and_document_only_change(self):
        url=(BANK,URL)
        html=b'Compra con descuento de $5.000 el 01/01/2027'
        a=collect([url],{},lambda *_:html)
        b=collect([url],a['documents'],lambda *_:html.replace(b'5.000',b'6.000'))
        self.assertIn('descuento',b['queue'][0]['reason'])
        c=collect([url],a['documents'],lambda *_:html+b'<!--version-->')
        self.assertEqual(c['queue'][0]['reason'],'cambio de documento')
        self.assertEqual(c['metrics']['changed'],1)
