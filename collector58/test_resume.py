import unittest, json
from pathlib import Path
import resume
class ResumeTests(unittest.TestCase):
 def test_merge_keeps_highest(self):
  s={'queue':{'Itaú':{'https://a':2,'https://b':0},'Tenpo':{'https://c':3}}};p={'queue':{'Itaú':{'https://a':1,'https://b':4,'https://d':1}}};r=resume.merge_progress(s,p);self.assertEqual(r['queue']['Itaú'],{'https://a':2,'https://b':4,'https://d':1});self.assertEqual(r['queue']['Tenpo'],s['queue']['Tenpo'])
 def test_bad_progress(self):
  with self.assertRaises(ValueError):resume.merge_progress({'queue':{'Itaú':{}}},{'queue':{'Itaú':{'https://a':-1}}})
 def test_merge_rows(self):
  self.assertEqual(resume.merge_rows([{'url':'a','old':True}],[{'url':'a','new':True},{'url':'b'}]),[{'url':'a','new':True},{'url':'b'}])
 def test_seed(self):
  q=resume.read(resume.HERE/'progreso_inicial.json')['queue']['Itaú'];self.assertEqual(len(q),134);self.assertEqual(sum(n>0 for n in q.values()),54)
 def test_archive(self):
  a=resume.read(resume.HERE/'candidatos_iniciales.json');self.assertEqual(len(a),54);self.assertEqual(sum(bool(x['record']) for x in a),45)
 def test_catalog(self):
  a=resume.read(resume.ROOT/'site/itau_expansion.json');self.assertEqual(len(a),31);self.assertEqual(len({x['id'] for x in a}),31);self.assertTrue(all(x['reviewed_58'] for x in a))
if __name__=='__main__':unittest.main()
