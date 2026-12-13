import datetime as dt
import unittest
from send import prune_events68, plan, STATE_HISTORY_DAYS
from test_send import O, device, D, NOW

class Privacy68Tests(unittest.TestCase):
    def test_old_and_malformed_events_removed(self):
        old=(D-dt.timedelta(days=STATE_HISTORY_DAYS+1)).isoformat()
        boundary=(D-dt.timedelta(days=STATE_HISTORY_DAYS)).isoformat()
        keep='fav:offer:'+boundary
        self.assertEqual(prune_events68([None, 'bad', 'unknown:a:'+D.isoformat(),
            'new:a:'+old, 'fav::'+D.isoformat(), keep, keep],D),[keep])

    def test_future_expiry_remains_but_invalid_future_events_do_not(self):
        expiry=(D+dt.timedelta(days=14)).isoformat()
        beyond=(D+dt.timedelta(days=15)).isoformat()
        good='expiry:a:'+expiry
        self.assertEqual(prune_events68([good,'expiry:a:'+beyond,
            'today:a:'+expiry,'new:a:'+expiry],D),[good])

    def test_pruning_does_not_repeat_current_eligible_alerts(self):
        d=device()
        counts,events=plan([O],d,{'a':D.isoformat()},[],NOW)
        self.assertTrue(counts)
        prior=prune_events68(events,D)
        self.assertEqual(prior,events)
        self.assertEqual(plan([O],d,{'a':D.isoformat()},prior,NOW),({},[]))

    def test_history_remains_bounded_and_supports_colon_in_id(self):
        events=['fav:offer:'+str(i)+':'+D.isoformat() for i in range(1600)]
        self.assertEqual(prune_events68(events,D),events[-1500:])
        self.assertEqual(prune_events68(None,D),[])

if __name__=='__main__': unittest.main()
