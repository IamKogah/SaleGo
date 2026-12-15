import datetime as dt
import unittest

from commercial695 import (FILES, HOLDS, RESEARCH, ROOT, publishable, read,
                           research_summary, review)
from integrity68 import inspect
from temu695 import URL, variants

DAY = dt.date(2026, 12, 15)


class CommercialTests(unittest.TestCase):
    def setUp(self):
        self.holds = read(HOLDS)
        self.sources = read(ROOT/'data/comercios693.json')
        reviewed = read(ROOT/'data/chile69_reviewed.json')
        self.temu = [o for o in read(ROOT/'site/tenpo_59.json') if o['url']==URL]
        self.rows = dict(zip(FILES, [reviewed, [], self.temu]))

    def test_two_independent_conflicts(self):
        result = review(self.rows, self.holds, self.sources, DAY)
        self.assertEqual(set(result['withheld']), {'chile69-dunkin-dto','chile69-bioparque-buinzoo'})
        self.assertEqual(result['duplicates'], 0)
        flags = {item['id']:item['flags'] for item in result['details']}
        self.assertIn('contradicción: end', flags['chile69-dunkin-dto'])
        self.assertIn('contradicción: channels', flags['chile69-bioparque-buinzoo'])
        with self.assertRaisesRegex(ValueError,'cuarentena'):
            review(self.rows, {}, self.sources, DAY)
        clean = publishable(self.rows, self.holds)
        self.assertEqual(clean, publishable(clean, self.holds))
        self.assertEqual(len(clean[FILES[0]]), len(self.rows[FILES[0]])-2)
        self.assertEqual(clean[FILES[2]], self.temu)

    def test_temu_exception_is_narrow(self):
        a,b = self.temu
        self.assertTrue(variants(a,b))
        self.assertFalse(variants(a,a))
        self.assertNotIn('URL compartida por variantes',inspect(self.rows,DAY)['warnings'])
        for patch in (dict(cap_clp=1),dict(discount='80%'),dict(variant59='otro'),
                      dict(minimum_clp=None),dict(channels=['presencial']),dict(coupon59='otro')):
            self.assertFalse(variants(dict(a,**patch),b))
            with self.assertRaisesRegex(ValueError,'cuarentena'):
                review({**self.rows,FILES[2]:[dict(a,**patch),b]}, self.holds, self.sources, DAY)

    def test_age_expiry_and_duplicate(self):
        a=self.rows[FILES[0]][1]
        rows = {FILES[0]:[a,dict(a,id='fixture')], FILES[1]:[], FILES[2]:[]}
        result=review(rows,{}, {}, dt.date(2028,1,1))
        self.assertEqual((result['stale'],result['expired'],result['duplicates']),(2,2,2))
        self.assertEqual(review(rows,{}, {},dt.date(2026,12,21))['stale'],0)
        with self.assertRaises(ValueError):
            review(rows,{}, {},dt.date(2026,12,13))

    def test_staging_has_no_publication_side_effect(self):
        data = read(RESEARCH)
        # Staging puede estar vacío. Usar datos locales sin importar investigación.
        row = self.temu[0]
        record = dict.fromkeys(data['record_fields'])
        record.update(bank='Tenpo', merchant='Temu', status='verified', checked=DAY.isoformat(), conflicts=[],
                      discount=row['discount'], end=row['end'],
                      sources=[dict(url=URL, checked=DAY.isoformat(), evidence=row['terms'])])
        sample = dict(data, records=[record])
        self.assertEqual(sum(research_summary(sample,DAY).values()),1)
        with self.assertRaisesRegex(ValueError, 'duplicadas'):
            research_summary(dict(data, records=[record, dict(record)]), DAY)
        merchant = dict(record['sources'][0], url='https://www.temu.com/')
        with self.assertRaisesRegex(ValueError, 'bancaria'):
            research_summary(dict(data, records=[dict(record, sources=[merchant])]), DAY)
        sample['records'][0]['conflicts']=['Días incompatibles']
        with self.assertRaises(ValueError):
            research_summary(sample,DAY)

    def test_redirects_do_not_validate_a_deal(self):
        from links695 import classify, urls
        self.assertEqual(classify(URL,302,URL),'redirect_loop')
        self.assertEqual(classify(URL,301,'/otra'),'redirect_review')
        self.assertEqual(classify(URL,307,None),'redirect_missing')
        self.assertEqual(classify(URL,404,None),'404')
        self.assertIn(URL,urls()['www.tenpo.cl'])

    def test_verified_continuity_is_bounded(self):
        rows = [o for o in self.rows[FILES[0]] if o.get('commercial_start', True) is None]
        self.assertEqual(len(rows),44)
        self.assertTrue({'Green Lab','ProwashGo','iO','Experiencia Domo'} <= {o['name'] for o in rows})
        for row in rows:
            data = {FILES[0]:[row], FILES[1]:[], FILES[2]:[]}
            if row.get('cap_clp'):
                self.assertEqual((row['cap_clp'],row['cap_scope']), (50000,'mesa'))
                with self.assertRaises(ValueError):
                    review({**data,FILES[0]:[dict(row,cap_scope='purchase')]}, {}, {}, DAY)
            checked=dt.date.fromisoformat(row['checked'])
            review(data, {}, {}, checked+dt.timedelta(days=7))
            with self.assertRaises(ValueError):
                review(data, {}, {}, checked+dt.timedelta(days=8))
            for patch in (dict(dates=[]), dict(dates=['2027-01-07']), dict(start='2026-12-01'),
                          dict(cap_clp=0), dict(commercial_start=row['checked']), dict(discount='99%')):
                with self.assertRaises(ValueError):
                    review({**data,FILES[0]:[dict(row,**patch)]}, {}, {}, DAY)
