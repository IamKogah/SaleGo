import datetime as dt
import unittest
from precision673 import ROOT, merge, read, validate, chile_detail_links, disjoint_channel_variant, restricted_campaign_variant, validate_restricted_campaign, key

DAY=dt.date(2026,12,15)
class Chile69Tests(unittest.TestCase):
 def setUp(self):
  self.rows=read(ROOT/'data/chile69_reviewed.json')
  self.base=[dict(id='base',name='Original',bank='Bci',url='https://www.bci.cl/old')]
 def test_reviewed_lot(self):
  self.assertEqual(len(self.rows),102)
  self.assertEqual(len({r['id'] for r in self.rows}),102)
  groups={}
  for row in self.rows:
   group=groups.setdefault(key(row),[])
   self.assertTrue(all(disjoint_channel_variant(row,prior) for prior in group))
   group.append(row)
  for row in self.rows:
   validate(row)
   self.assertEqual(row['bank'],'Banco de Chile')
   self.assertEqual(row['checked'], '2026-12-15' if row['id']=='chile69-la-sociedad-50visa' or row.get('commercial_start',True) is None else '2026-12-14')
   self.assertTrue(row['days'])
   for stamp in row.get('dates',[]):
    day=dt.date.fromisoformat(stamp)
    self.assertLessEqual(day,dt.date(2026,12,31))
    self.assertIn((day.weekday()+1)%7,row['days'])
 def test_disjoint_channel_variants(self):
  a=dict(self.rows[0],days=[2],channels=['presencial'],dates=[])
  b=dict(a,id='chile69-variant-test',days=[6],channels=['online'],discount='20%')
  actual,_=merge(self.base,[],[a,b],DAY)
  self.assertEqual(actual,self.base+[a,b])
  for patch in [dict(days=[2]),dict(channels=['presencial']),dict(name='Different merchant')]:
   actual,_=merge(self.base,[],[a,dict(b,**patch)],DAY)
   self.assertEqual(actual,self.base+[a])
 def test_restricted_campaign_schema(self):
  row=dict(self.rows[0],required_plan='oceano',campaign_id='oceano-test',code_required=True,cap_period='code',cap_clp=35000,stackable=False,channels=['presencial'])
  for k in ('usage_limit','coupon'):row.pop(k,None)
  self.assertTrue(validate_restricted_campaign(row))
  for patch in [dict(cap_clp=0),dict(cap_clp=True),dict(cap_period='purchase'),dict(code_required=False),dict(stackable=True),dict(channels=['online']),dict(usage_limit=1),dict(coupon='TEST'),dict(campaign_id='bad id'),dict(required_plan='other'),dict(url='https://example.com/')]:
   with self.assertRaises(ValueError):validate_restricted_campaign(dict(row,**patch))
  with self.assertRaisesRegex(ValueError,'plan bancario'):validate(row)
 def test_restricted_campaign_identity(self):
  a=dict(self.rows[0],required_plan='oceano',campaign_id='oceano-test')
  b=dict(a,id='synthetic-other',name='Synthetic other merchant')
  self.assertTrue(restricted_campaign_variant(a,b))
  for patch in [dict(id=a['id']),dict(name=a['name']),dict(required_plan='other'),dict(campaign_id='different'),dict(reviewed69=False),dict(bank='Bci'),dict(url='https://example.com/')]:
   self.assertFalse(restricted_campaign_variant(a,dict(b,**patch)))
  with self.assertRaisesRegex(ValueError,'plan bancario'):merge(self.base,[],[a,b],DAY)
 def test_restricted_plan_not_published(self):
  for field in ('required_plan','banking_plan','plan_required'):
   for value in ('Plan Océano','',None,False):
    row=dict(self.rows[0],**{field:value})
    with self.assertRaisesRegex(ValueError,'plan bancario'):validate(row)
    with self.assertRaisesRegex(ValueError,'plan bancario'):merge(self.base,[],[row],DAY)
 def test_variable_percent_schema(self):
  row=dict(self.rows[0],discount_kind='variable_percent',discount='Hasta 30%',rate_min_percent=15,rate_max_percent=30,rate_conditions='Synthetic test: rate depends on product')
  for k in ('rate_percent','delivery_app','cap_clp','minimum_clp','usage_limit','coupon'):row.pop(k,None)
  validate(row)
  for patch in [dict(rate_min_percent=0),dict(rate_max_percent=101),dict(rate_min_percent=30),dict(rate_min_percent=True),dict(discount='30%'),dict(rate_conditions=''),dict(rate_percent=30)]:
   with self.assertRaises(ValueError):validate(dict(row,**patch))
 def test_justo_direct_delivery_schema(self):
  row=dict(self.rows[0],discount_kind='delivery_percent',discount='30%',rate_percent=30,delivery_app='Justo',channels=['online'],cap_period='purchase',cap_clp=8000,usage_period='monthly',usage_limit=2)
  validate(row)
  for patch in [dict(delivery_app='Rappi'),dict(usage_limit=1),dict(usage_limit=True),dict(usage_period='weekly'),dict(cap_clp=0),dict(cap_period='monthly'),dict(minimum_clp=-1),dict(channels=['presencial']),dict(discount='30% adicional'),dict(coupon='<script>')]:
   with self.assertRaises(ValueError):validate(dict(row,**patch))
 def test_delivery_schema(self):
  rows=[o for o in self.rows if o.get('discount_kind')=='additional_percent']
  self.assertEqual(len(rows),2)
  for row in rows:
   validate(row)
   for patch in [dict(rate_percent=31),dict(cap_clp=None),dict(minimum_clp=-1),dict(usage_limit=0),dict(usage_period='daily'),dict(channels=['presencial']),dict(coupon='<script>'),dict(discount='30%')]:
    with self.assertRaises(ValueError):validate(dict(row,**patch))
 def test_retail_additional_schema(self):
  rows=[o for o in self.rows if o.get('discount_kind')=='retail_additional_percent']
  self.assertEqual(len(rows),3)
  for row in rows:
   validate(row)
   for patch in [dict(rate_percent=0),dict(rate_percent=True),dict(discount='30%'),dict(cap_clp=0),dict(minimum_clp=0),dict(delivery_app='Rappi'),dict(usage_limit=1)]:
    with self.assertRaises(ValueError):validate(dict(row,**patch))
 def test_merge_and_idempotence(self):
  actual,decisions=merge(self.base,[],self.rows,DAY)
  self.assertEqual(actual,self.base+self.rows)
  self.assertTrue(all(d['decision']=='incorporado' for d in decisions))
  self.assertEqual(merge(actual,[],self.rows,DAY)[0],actual)
 def test_stale_removed(self):
  actual,_=merge(self.base,[],self.rows,DAY)
  self.assertEqual(merge(actual,[],self.rows,DAY+dt.timedelta(days=8))[0],self.base)
 def test_duplicate_blocked(self):
  row=self.rows[0]
  other=dict(row,id='existing')
  actual,_=merge(self.base+[other],[],self.rows,DAY)
  self.assertNotIn(row,actual)
  self.assertIn(other,actual)
 def test_wrong_source_or_bank_rejected(self):
  for changes in [dict(review_source='https://example.com/'),dict(reviewed69=False),dict(bank='Bci')]:
   with self.assertRaises(ValueError):
    validate(dict(self.rows[0],**changes))
 def test_existing_reviewed_preserved(self):
  old=read(ROOT/'data/precision673_reviewed.json')
  actual,_=merge(self.base,[],old+self.rows,DAY)
  self.assertEqual(len(actual),1+len(old)+len(self.rows))

 def test_discovery_links_are_safe_bounded_and_unique(self):
  base='https://sitiospublicos.bancochile.cl/personas/beneficios/campanas/big5-dto'
  path='/personas/beneficios/detalle/'
  links=[path+'uno',path+'uno?utm_source=x',path+'dos#fragment','https://evil.test'+path+'tres','https://sitiospublicos.bancochile.cl/personas/beneficios/otro',path+'cuatro?plan=privado',path+'cinco']
  result=chile_detail_links(base,links,2)
  self.assertEqual(result,[base.split('/personas/')[0]+path+'uno',base.split('/personas/')[0]+path+'dos'])
  self.assertEqual(chile_detail_links('https://evil.test/',links),[])

if __name__=='__main__':unittest.main()
