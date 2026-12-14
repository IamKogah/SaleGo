import datetime as dt
import unittest
from precision673 import ROOT, merge, read, validate

DAY=dt.date(2026,12,14)
class Chile69Tests(unittest.TestCase):
 def setUp(self):
  self.rows=read(ROOT/'data/chile69_reviewed.json')
  self.base=[dict(id='base',name='Original',bank='Bci',url='https://www.bci.cl/old')]
 def test_reviewed_lot(self):
  self.assertEqual(len(self.rows),39)
  self.assertEqual(len({r['id'] for r in self.rows}),39)
  self.assertEqual(len({r['url'] for r in self.rows}),39)
  for row in self.rows:
   validate(row)
   self.assertEqual(row['bank'],'Banco de Chile')
   self.assertEqual(row['checked'],DAY.isoformat())
   self.assertTrue(row['days'])
   for stamp in row.get('dates',[]):
    day=dt.date.fromisoformat(stamp)
    self.assertLessEqual(day,dt.date(2026,12,31))
    self.assertIn((day.weekday()+1)%7,row['days'])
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

if __name__=='__main__':unittest.main()
