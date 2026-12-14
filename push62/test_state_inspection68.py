import contextlib
import hashlib
import io
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch
import send

class StateInspection68Tests(unittest.TestCase):
    def test_counts_only_and_no_writes(self):
        e='https://fcm.googleapis.com/fcm/send/fixture'
        e2='https://web.push.apple.com/fixture'
        e3='https://fcm.googleapis.com/fcm/send/missing'
        e4='https://fcm.googleapis.com/fcm/send/malformed'
        day='2026-12-13'
        f=Mock()
        f.get.side_effect=[({'':day,'testDay':day},'v'),({'day':day},'v'),(None,None),([], 'v')]
        devices=[('a',{'endpoint':e}),('dup',{'endpoint':e}),('b',{'endpoint':e2}),('c',{'endpoint':e3}),('d',{'endpoint':e4}),('bad',{'endpoint':'http://example.invalid'})]
        result=send.inspect_state68(f,devices,day)
        self.assertEqual(result,dict(subscriptions=6,unique=4,invalid=1,missing=1,malformed=1,empty_key=1,empty_today=1,day_today=1,test_today=1))
        self.assertEqual([c.args[0] for c in f.get.call_args_list],['d_'+hashlib.sha256(x.encode()).hexdigest() for x in [e,e2,e3,e4]])
        self.assertEqual(len(f.mock_calls),4)
        f.put.assert_not_called()

    def test_main_read_only_target_and_no_vapid(self):
        env={'MODE':'inspect','TEST_UID':'fixture-user','SENDER_EMAIL':'sender@example.invalid','SENDER_PASSWORD':'synthetic','SENDER_UID':'fixture-sender'}
        with tempfile.TemporaryDirectory() as root:
            site=Path(root)/'site';site.mkdir()
            (site/'firebase-config.json').write_text(json.dumps({'projectId':send.PROJECT,'apiKey':'fixture'}))
            with patch.dict(os.environ,env,clear=True),patch.object(send,'ROOT',Path(root)),patch.object(send,'load_catalog',return_value=[]),patch.object(send,'Fire') as fire,patch.object(send,'send') as deliver,patch.object(send,'check_keys') as keys:
                f=fire.return_value
                f.devices.return_value=[('fixture-id',{'uid':'fixture-user','endpoint':'https://fcm.googleapis.com/fcm/send/fixture-private'})]
                f.get.return_value=({'':'2026-12-13','testDay':'2026-12-13'},'v')
                out=io.StringIO()
                with contextlib.redirect_stdout(out):send.main()
                f.devices.assert_called_once_with('fixture-user')
                f.put.assert_not_called();deliver.assert_not_called();keys.assert_not_called()
                self.assertNotIn('fixture-private',out.getvalue())
                self.assertNotIn('fixture-user',out.getvalue())
                self.assertNotIn('2026-12-13',out.getvalue())
                self.assertIn('"empty_key": 1',out.getvalue())
                f.devices.return_value=[('other',{'uid':'other-user'})]
                f.get.reset_mock()
                with self.assertRaises(send.SafeDiagnostic):send.main()
                f.get.assert_not_called()

    def test_missing_target_stops_before_authentication(self):
        with patch.dict(os.environ,{'MODE':'inspect'},clear=True),patch.object(send,'load_catalog',return_value=[]),patch.object(send,'Fire') as fire:
            with self.assertRaises(ValueError):send.main()
            fire.assert_not_called()
