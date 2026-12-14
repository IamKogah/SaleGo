import copy
import datetime as dt
import unittest
from smart_refresh69 import run,queue,summary

DAY=dt.date(2026,12,14)
BASE='https://sitiospublicos.bancochile.cl/personas/beneficios/detalle/'
def offer(i=0,**changes):
    row=dict(id='chile69-test-'+str(i),name='Prueba '+str(i),bank='Banco de Chile',
        category='Gastronomía',card='Visa',discount='20%',terms='Condiciones',
        url=BASE+str(i),review_source=BASE+str(i),review_note='Revisión manual',
        reviewed672=True,reviewed69=True,checked='2026-12-14',start='2026-12-14',
        end='2026-12-31',days=list(range(7)),channels=['presencial'])
    row.update(changes)
    return row
def good(bank,url):
    return url,('Términos y condiciones: 20% de descuento, válido al 31 de diciembre de 2026. '*5),[],[],[]
class SmartRefreshTests(unittest.TestCase):
    def test_review_and_calendar_deadlines(self):
        r=queue([offer(1),offer(2,dates=['2026-12-15'])],DAY)
        self.assertEqual(r[0]['review_deadline'],'2026-12-21')
        self.assertEqual(r[1]['review_deadline'],'2026-12-15')
        self.assertEqual(r[1]['priority'],'urgente')
    def test_overdue_and_commercial_end(self):
        self.assertEqual(queue([offer()],DAY+dt.timedelta(days=8))[0]['priority'],'revisión vencida')
        self.assertEqual(queue([offer()],dt.date(2027,1,1))[0]['priority'],'vigencia terminada')
    def test_future_invalid_and_empty_dates(self):
        rows=queue([offer(1,checked='2026-12-15'),offer(2,dates=[]),offer(3,url='https://example.com')],DAY)
        self.assertEqual([r['priority'] for r in rows],['fecha futura inválida','ficha inválida','ficha inválida'])
    def test_duplicate_ids_rejected(self):
        with self.assertRaises(ValueError):queue([offer(),offer()],DAY)
    def test_no_renewal_and_no_mutation(self):
        source=[offer()];original=copy.deepcopy(source)
        r=run(source,DAY,good)
        self.assertEqual(source,original)
        self.assertEqual((r['renewed'],r['published']),(0,0))
        self.assertEqual(r['records'][0]['status'],'evidencia para revisión')
        self.assertTrue(r['records'][0]['expected_percent_seen'])
    def test_limit_and_rotation(self):
        rows=[offer(i) for i in range(52)]
        a=run(rows,DAY,good,100,0);b=run(rows,DAY,good,24,24);c=run(rows,DAY,good,24,48)
        self.assertEqual(a['attempted'],24)
        seen=lambda r:{x['id'] for x in r['records'] if x['status']!='sin consultar'}
        self.assertEqual(len(seen(a)|seen(b)|seen(c)),52)
    def test_automatic_prioritizes_urgent(self):
        rows=[offer(i) for i in range(30)]+[offer(31,dates=['2026-12-15']),offer(32,dates=['2026-12-14'])]
        result=run(rows,DAY,good,2)
        attempted={r['id'] for r in result['records'] if r['status']!='sin consultar'}
        self.assertEqual(attempted,{'chile69-test-31','chile69-test-32'})
        self.assertEqual(result['selection'],'prioridad y rotación por grupo')
    def test_overdue_before_programmed(self):
        rows=[offer(i) for i in range(30)]+[offer(31,dates=['2026-12-14'])]
        result=run(rows,DAY+dt.timedelta(days=1),good,1)
        self.assertEqual([r['id'] for r in result['records'] if r['status']!='sin consultar'],['chile69-test-31'])
    def test_zero_budget(self):
        self.assertEqual(run([offer()],DAY,good,0)['attempted'],0)
        self.assertEqual(run([offer()],DAY,good,max_seconds=0)['attempted'],0)
    def test_dynamic_or_wrong_redirect_or_short(self):
        for target,body,status in [(BASE+'other','20% '*100,'redirección a otra ficha'),(BASE+'0','x','contenido insuficiente'),(BASE+'0','${valoresPlan} '*30,'contenido dinámico incompleto')]:
            r=run([offer()],DAY,lambda b,u:(target,body,[],[],[]))
            self.assertEqual(r['records'][0]['status'],status)
    def test_errors_are_not_approvals(self):
        def fail(b,u):raise PermissionError('robots')
        r=run([offer()],DAY,fail)
        self.assertEqual(r['records'][0]['status'],'consulta no completada')
        self.assertEqual(r['renewed'],0)
        self.assertIn('Renovaciones automáticas: 0',summary(r))
if __name__=='__main__':unittest.main()
