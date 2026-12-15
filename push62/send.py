"""SaleGo Smart Push pilot: scoped Firebase ID token, no Admin SDK, no catalog writes."""
import base64, datetime as dt, hashlib, json, os, re, sys, unicodedata
from pathlib import Path
from urllib.parse import urlsplit, quote
from zoneinfo import ZoneInfo
import requests
ROOT=Path(__file__).resolve().parents[1]
HOLDS696=frozenset(json.loads((ROOT/'data/quarantine695.json').read_text()))
ZONE=ZoneInfo('America/Santiago'); MAX_DEVICES=200
PROJECT='salego-64b12'
class NoRedirect(requests.Session):
    def request(self,*args,**kwargs):
        kwargs['allow_redirects']=False; kwargs.setdefault('timeout',15)
        return super().request(*args,**kwargs)
def norm(x):return ''.join(c for c in unicodedata.normalize('NFKD',str(x).casefold()) if not unicodedata.combining(c))
def endpoint_ok(endpoint):
    try:
        if not isinstance(endpoint,str) or len(endpoint)>2048 or any(ord(c)<33 for c in endpoint) or '\\' in endpoint:return False
        u=urlsplit(endpoint); h=u.hostname or ''
        good=h in {'fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com'} or h.endswith('.push.apple.com') or h.endswith('.notify.windows.com')
        return good and u.scheme=='https' and u.netloc==h and u.port is None and not u.fragment and not u.username and bool(u.path.strip('/'))
    except ValueError:return False
def b64(v,n):
    if not isinstance(v,str) or not re.fullmatch(r'[A-Za-z0-9_-]+={0,2}',v):return False
    try:return len(base64.urlsafe_b64decode(v+'='*((-len(v))%4)))==n
    except Exception:return False
def hhmm(s):
    if not isinstance(s,str) or not re.fullmatch(r'([01]\d|2[0-3]):[0-5]\d',s):raise ValueError('horario inválido')
    h,m=map(int,s.split(':'));return h*60+m
def quiet(p,now):
    a,b=hhmm(p['start']),hhmm(p['end']);t=now.hour*60+now.minute
    return a!=b and (a<=t<b if a<b else t>=a or t<b)
def str_list(x,n):return isinstance(x,list) and len(x)<=n and all(isinstance(v,str) and 0<len(v)<=240 for v in x)
def valid_device(d,now):
    try:
        p=d['prefs'];age=now-dt.datetime.fromisoformat(d['updatedAt'].replace('Z','+00:00'))
        return 0<=age.total_seconds()<=30*86400 and endpoint_ok(d['endpoint']) and b64(d['p256dh'],65) and b64(d['auth'],16) and all(type(p[k]) is bool for k in ('new','expiry','favorites','today','only')) and p['days'] in (1,3,7,14) and 0<=hhmm(p['start'])<1440 and 0<=hhmm(p['end'])<1440 and str_list(d['banks'],30) and str_list(d['cards'],100) and str_list(d['favorites'],500) and str_list(d.get('interests',[]),30) and isinstance(d['uid'],str)
    except (KeyError,TypeError,ValueError,AttributeError):return False
def date(s):return dt.date.fromisoformat(s)
def applies(o,day):
    ds=day.isoformat();return not o.get('day_unknown59') and o['start']<=ds<=o['end'] and ds not in (o.get('excluded_dates') or []) and ('dates' not in o or ds in (o['dates'] or [])) and ('days' not in o or (day.weekday()+1)%7 in (o['days'] or []))
def upcoming(o,day):
    # Bound to 400 days; no alerts for days with no known applicability.
    if o.get('day_unknown59'):return o['end']>=day.isoformat()
    start=max(day,date(o['start']));end=min(date(o['end']),start+dt.timedelta(days=400));return any(applies(o,start+dt.timedelta(days=i)) for i in range(max(0,(end-start).days+1)))
def load_catalog(today,root=ROOT):
    rows=[];ids=set();urls=set();keys=set();base_urls=set()
    for index,name in enumerate(('ofertas.json','itau_expansion.json','tenpo_59.json')):
        raw=json.loads((root/'site'/name).read_text())
        if not isinstance(raw,list) or (index==0 and not raw):raise ValueError('catálogo inválido')
        for o in raw:
            if not all(isinstance(o.get(k),str) and o[k] for k in ('id','bank','name','discount','card','start','end','url','checked')):raise ValueError('registro inválido')
            date(o['start']);date(o['end']);date(o['checked'])
            if o['end']<o['start']:raise ValueError('vigencia inválida')
            if any(k in o and (not isinstance(o[k],list) or any(type(v)!=int or not 0<=v<=6 for v in o[k])) for k in ('days',)):raise ValueError('días inválidos')
            for k in ('dates','excluded_dates'):
                if k in o:
                    if not isinstance(o[k],list):raise ValueError('fechas inválidas')
                    for v in o[k]:date(v)
            if index==1 and (not o.get('reviewed_precision') or o['bank']!='Itaú'):continue
            if index==2 and (not o.get('reviewed59') or o['bank']!='Tenpo' or o.get('kind59') not in ('fixed_price','coupon','cashback','percent')):continue
            url=o['url'].rstrip('/');key=tuple(norm(o[k]) for k in ('bank','name','discount'))
            if index and (o['id'] in ids or key in keys or url in (urls if index==1 else base_urls)):continue
            if index==0 and o['id'] in ids:raise ValueError('ID duplicado')
            ids.add(o['id']);urls.add(url);keys.add(key)
            if index<2:base_urls.add(url)
            if date(o['end'])>=today:rows.append(o)
    if len(rows)>5000:raise ValueError('límite piloto de catálogo')
    return rows
def eligible(o,d):
    # Plan preference is local-only; never send restricted offers through Smart Push.
    if o.get('manual696') or o.get('id','').startswith('multi696-'):return False
    if any(k in o for k in ('required_plan','banking_plan','plan_required')):return False
    p=d['prefs'];bank=o['bank']; selected=[norm(x.split('|',1)[1]) for x in d['cards'] if x.startswith(bank+'|')]
    if p['only'] and bank not in d['banks']:return False
    if p['only'] and selected:
        text=norm(o['card']); known=[k for k in ('credito','debito','prepago') if k in text]
        if known and not set(known)&set(selected):return False
    return True
def first_seen(catalog,previous,day):
    iso=day.isoformat();old=previous or {};return {o['id']:old.get(o['id'],iso if previous is not None else 'baseline') for o in catalog}
def plan(catalog,d,seen,prior,now):
    if quiet(d['prefs'],now):return {},[]
    day=now.date();iso=day.isoformat();p=d['prefs'];counts={k:0 for k in ('new','expiry','favorites','today')}; events=[];old=set(prior); interests={norm(x) for x in d.get('interests',[])}; matched=set()
    for o in catalog:
        if o['id'] in HOLDS696:continue
        try:
            if not date(o['start'])<=day<=date(o['end']):continue
        except (KeyError,TypeError,ValueError):
            continue
        if o.get('conflict') is True or o.get('status') in ('pending','contradictory'):continue
        if not eligible(o,d) or not upcoming(o,day):continue
        tags=[]; oid=o['id'];first=seen.get(oid,'baseline')
        if p['new'] and first!='baseline' and 0<=(day-date(first)).days<=2:tags.append(('new','new:'+oid+':'+first))
        if p['expiry'] and 0<=(date(o['end'])-day).days<=p['days']:tags.append(('expiry','expiry:'+oid+':'+o['end']))
        if p['favorites'] and oid in d['favorites'] and (applies(o,day) or 0<=(date(o['end'])-day).days<=p['days']):tags.append(('favorites','fav:'+oid+':'+iso))
        if p['today'] and applies(o,day):tags.append(('today','today:'+oid+':'+iso))
        for kind,event in tags:
            if event not in old:
                counts[kind]+=1;events.append(event)
                if norm(o.get('category','')) in interests:matched.add(oid)
    if matched:counts['interest']=len(matched)
    return {k:v for k,v in counts.items() if v},events
# Retain only the deduplication window. Expiry alerts may refer to future dates.
# This minimizes active device state; it does not enumerate or erase orphan documents.
STATE_HISTORY_DAYS=30
def prune_events68(events,day):
    if not isinstance(events,list):return []
    oldest=day-dt.timedelta(days=STATE_HISTORY_DAYS)
    kept=[]
    for event in events:
        if not isinstance(event,str):continue
        try:
            kind,_,tail=event.partition(':')
            offer,stamp=tail.rsplit(':',1)
            when=date(stamp)
        except (ValueError,TypeError):continue
        if not offer or kind not in ('new','expiry','fav','today'):continue
        latest=day+dt.timedelta(days=14) if kind=='expiry' else day
        if oldest<=when<=latest:kept.append(event)
    return list(dict.fromkeys(kept))[-1500:]

def digest(counts):
    names={'new':'nuevos','expiry':'por vencer','favorites':'favoritos','today':'para hoy','interest':'de tus intereses'}
    ordered=[k for k in ('interest','new','expiry','favorites','today') if k in counts]
    return 'Beneficios: '+', '.join(f'{counts[k]} {names[k]}' for k in ordered)+'. Revisa vigencia y condiciones en SaleGo.'
# Firestore REST value conversion; JSON strings used for sender state.
def val(v):
    if isinstance(v,bool):return {'booleanValue':v}
    if isinstance(v,str):return {'stringValue':v}
    if isinstance(v,int):return {'integerValue':str(v)}
    if isinstance(v,list):return {'arrayValue':{'values':[val(x) for x in v]}}
    if isinstance(v,dict):return {'mapValue':{'fields':{k:val(x) for k,x in v.items()}}}
    raise TypeError('dato no admitido')
def unval(v):
    for k in ('stringValue','timestampValue','booleanValue'):
        if k in v:return v[k]
    if 'integerValue'in v:return int(v['integerValue'])
    if 'arrayValue'in v:return [unval(x) for x in v['arrayValue'].get('values',[])]
    if 'mapValue'in v:return {k:unval(x) for k,x in v['mapValue'].get('fields',{}).items()}
    return None
class SafeDiagnostic(RuntimeError):
    pass

class Fire:
    def __init__(self,api,email,password,expected_uid):
        self.s=NoRedirect();self.s.trust_env=False
        r=self.s.post('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword',params={'key':api},json={'email':email,'password':password,'returnSecureToken':True})
        if r.status_code!=200:raise SafeDiagnostic('Autenticación del emisor rechazada (HTTP %d)' % r.status_code)
        j=r.json()
        if j.get('localId')!=expected_uid:raise SafeDiagnostic('UID de emisor no coincide')
        self.s.headers.update({'Authorization':'Bearer '+j['idToken']});self.base=f'https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents'
    def get(self,key):
        r=self.s.get(self.base+'/salegoPushState62/'+quote(key,safe=''))
        if r.status_code==404:return None,None
        if r.status_code!=200:raise SafeDiagnostic('Lectura de estado rechazada (HTTP %d)' % r.status_code)
        j=r.json();return json.loads(j['fields']['json']['stringValue']),j['updateTime']
    def put(self,key,data,version):
        params={'currentDocument.updateTime':version} if version else {'currentDocument.exists':'false'}
        r=self.s.patch(self.base+'/salegoPushState62/'+quote(key,safe=''),params=params,json={'fields':{'json':val(json.dumps(data,separators=(',',':'),ensure_ascii=False))}})
        if r.status_code!=200:raise SafeDiagnostic('Escritura de estado rechazada o conflicto (HTTP %d)' % r.status_code)
    def devices(self,target=None):
        q={'from':[{'collectionId':'salegoPush62'}],'limit':MAX_DEVICES+1}
        if target:q['where']={'fieldFilter':{'field':{'fieldPath':'uid'},'op':'EQUAL','value':val(target)}}
        r=self.s.post(self.base+':runQuery',json={'structuredQuery':q})
        if r.status_code!=200:raise SafeDiagnostic('Consulta de suscripciones rechazada (HTTP %d)' % r.status_code)
        result=[(x['document']['name'].split('/')[-1],{k:unval(v) for k,v in x['document'].get('fields',{}).items()}) for x in r.json() if 'document'in x]
        if len(result)>MAX_DEVICES:raise SafeDiagnostic('Límite piloto superado; no se envió nada')
        return result
    def device(self,key):
        r=self.s.get(self.base+'/salegoPush62/'+quote(key,safe=''))
        if r.status_code==404:return None
        if r.status_code!=200:raise SafeDiagnostic('Consulta de suscripción rechazada (HTTP %d)' % r.status_code)
        return {k:unval(v) for k,v in r.json()['fields'].items()}
# Keep legacy top-level fields even for Apple, so older installed workers can display them.
PUSH_TARGET='https://iamkogah.github.io/SaleGo/?push=1'
MAX_TTL=600

def push_payload(d,body,tag):
    payload={'body':body[:180],'tag':tag[:80]}
    if (urlsplit(d['endpoint']).hostname or '').endswith('.push.apple.com'):
        payload.update({'web_push':8030,'notification':{
            'title':'SaleGo','body':payload['body'],'tag':payload['tag'],
            'navigate':PUSH_TARGET,'lang':'es-CL','silent':False}})
    return payload

def delivery_ttl(p,now):
    # Limit queued delivery to the next quiet boundary, including DST transitions.
    # Round down and leave a small margin for transport setup.
    if quiet(p,now):return 0
    utc=now.astimezone(dt.timezone.utc)
    for seconds in range(1,MAX_TTL+1):
        future=(utc+dt.timedelta(seconds=seconds)).astimezone(ZONE)
        if quiet(p,future) or future.date()!=now.date():return max(0,seconds-16)
    return MAX_TTL-15

def send(d,payload,private,subject,ttl):
    from pywebpush import webpush,WebPushException
    if not endpoint_ok(d['endpoint']) or not 0<ttl<=MAX_TTL:return False
    session=NoRedirect();session.trust_env=False
    try:
        r=webpush(subscription_info={'endpoint':d['endpoint'],'keys':{'p256dh':d['p256dh'],'auth':d['auth']}},data=json.dumps(payload,ensure_ascii=False),vapid_private_key=private,vapid_claims={'sub':subject},ttl=ttl,timeout=15,requests_session=session,headers={'Urgency':'normal'})
        print(f'Respuesta HTTP del servicio: {r.status_code}')
        return 200<=r.status_code<300
    except WebPushException as exc:
        status=getattr(getattr(exc,'response',None),'status_code',None)
        print(f'Rechazo HTTP del servicio: {status}' if isinstance(status,int) else 'Error del servicio push sin estado HTTP')
        return False
    except (ValueError, requests.RequestException) as exc:
        print('Error de transporte o configuración: '+type(exc).__name__)
        return False
    finally:session.close()
def check_keys(private,public):
    from cryptography.hazmat.primitives import serialization
    from cryptography.hazmat.primitives.asymmetric import ec
    key=serialization.load_der_private_key(base64.urlsafe_b64decode(private+'='*((-len(private))%4)),None)
    if not isinstance(key,ec.EllipticCurvePrivateKey) or not isinstance(key.curve,ec.SECP256R1):raise ValueError('Clave inválida')
    raw=key.public_key().public_bytes(serialization.Encoding.X962,serialization.PublicFormat.UncompressedPoint)
    if base64.urlsafe_b64encode(raw).decode().rstrip('=')!=public:raise ValueError('Claves VAPID no coinciden')
def inspect_state68(f,devices,day):
    # Read only: no catalog state, no reservation, no endpoint or UID in output.
    result=dict(subscriptions=len(devices),unique=0,invalid=0,missing=0,malformed=0,empty_key=0,empty_today=0,day_today=0,test_today=0)
    endpoints=set()
    for _,d in devices:
        endpoint=d.get('endpoint')
        if not endpoint_ok(endpoint):
            result['invalid']+=1;continue
        if endpoint in endpoints:continue
        endpoints.add(endpoint);result['unique']+=1
        state,version=f.get('d_'+hashlib.sha256(endpoint.encode()).hexdigest())
        if version is None:
            result['missing']+=1;continue
        if not isinstance(state,dict):
            result['malformed']+=1;continue
        if '' in state:result['empty_key']+=1
        if state.get('')==day:result['empty_today']+=1
        if state.get('day')==day:result['day_today']+=1
        if state.get('testDay')==day:result['test_today']+=1
    return result

def main():
    mode=os.environ.get('MODE','dry');now=dt.datetime.now(ZONE);day=now.date();iso=day.isoformat()
    if mode not in ('dry','test','send','inspect'):raise ValueError('modo inválido')
    catalog=load_catalog(day)
    if mode=='dry':print(f'Catálogo vigente: {len(catalog)} registros; simulación sin credenciales ni envíos.');return
    if mode=='send' and os.environ.get('PUSH_ENABLED')!='true':print('Envío general desactivado.');return
    target=os.environ.get('TEST_UID') if mode in ('test','inspect') else None
    if mode in ('test','inspect') and not target:raise ValueError('Configura UID de prueba')
    if mode!='inspect':
        private=os.environ['VAPID_PRIVATE'];subject=os.environ['VAPID_SUBJECT'];cfg=json.loads((ROOT/'site/push-config.json').read_text());check_keys(private,cfg['publicKey'])
        if not re.fullmatch(r'mailto:[^\s@]+@[^\s@]+\.[^\s@]+',subject):raise ValueError('Contacto VAPID inválido')
    web=json.loads((ROOT/'site/firebase-config.json').read_text());
    if web['projectId']!=PROJECT:raise ValueError('Proyecto incorrecto')
    f=Fire(web['apiKey'],os.environ['SENDER_EMAIL'],os.environ['SENDER_PASSWORD'],os.environ['SENDER_UID']);devices=f.devices(target)
    if mode=='inspect':
        if any(d.get('uid')!=target for _,d in devices):raise SafeDiagnostic('Consulta de prueba fuera del alcance autorizado')
        print('Diagnóstico agregado de solo lectura: '+json.dumps(inspect_state68(f,devices,iso),sort_keys=True));return
    # Never change the catalog baseline for a test run.
    if mode=='send':
        prev,version=f.get('catalog');seen=first_seen(catalog,prev,day);f.put('catalog',seen,version)
    else:seen={}
    done=skipped=failed=0; endpoints=set()
    for i,(key,d) in enumerate(devices,1):
        # Only a fixed provider label, never a URL or identifier.
        endpoint=d.get('endpoint')
        try: host=urlsplit(endpoint).hostname or ''
        except (ValueError,TypeError,AttributeError): host=''
        provider='Apple' if host.endswith('.push.apple.com') else 'Google' if host=='fcm.googleapis.com' else 'Otro'
        def note(reason): print(f'Dispositivo {i} ({provider}): {reason}')
        now=dt.datetime.now(ZONE)
        if now.date()!=day: note('cambio de fecha');skipped+=1;continue
        if not valid_device(d,now):
            note('suscripción inválida: endpoint no permitido' if not endpoint_ok(endpoint) else 'suscripción inválida: datos o vigencia');skipped+=1;continue
        if quiet(d['prefs'],now) or quiet(d['prefs'],now+dt.timedelta(minutes=2)):note('horario de silencio');skipped+=1;continue
        if d['endpoint'] in endpoints:note('endpoint duplicado');skipped+=1;continue
        endpoints.add(d['endpoint']);statekey='d_'+hashlib.sha256(d['endpoint'].encode()).hexdigest();state,version=f.get(statekey);state=state or {};kind='testDay' if mode=='test' else 'day'
        if state.get(kind)==iso:note('reserva diaria de prueba existente' if mode=='test' else 'reserva diaria existente');skipped+=1;continue
        if mode=='test':body='Notificación de prueba. SaleGo Smart Push está conectado.';events=[]
        else:
            prior=prune_events68(state.get('events',[]),day)
            counts,events=plan(catalog,d,seen,prior,now)
            if not counts:
                if version and state.get('events',[])!=prior and f.device(key)==d:
                    state['events']=prior;f.put(statekey,state,version)
                note('sin beneficios elegibles');skipped+=1;continue
            body=digest(counts)
        # Re-read permission/preferences immediately before reservation, to avoid stale opt-ins.
        latest=f.device(key)
        if latest!=d:note('suscripción cambió antes de reservar');skipped+=1;continue
        state[kind]=iso
        if mode=='send':state['events']=prune_events68(prior+events,day)
        f.put(statekey,state,version)
        # Recheck consent again; a concurrent revocation can still race with delivery.
        latest=f.device(key);current=dt.datetime.now(ZONE);ttl=delivery_ttl(d['prefs'],current)
        if latest!=d or current.date()!=day or ttl<=0:note('suscripción cambió, fecha o silencio después de reservar');skipped+=1;continue
        payload=push_payload(d,body,'salego-'+mode+'-'+iso)
        note(('formato declarativo + respaldo tradicional' if 'web_push' in payload else 'formato tradicional')+f'; TTL={ttl}s')
        if send(d,payload,private,subject,ttl):note('aceptado por servicio push (no confirma recepción)');done+=1
        else:note('servicio push rechazó o falló');failed+=1
    print(f'Suscripciones consultadas: {len(devices)}. Aceptadas: {done}. Omitidas: {skipped}. Fallidas: {failed}.')
    if failed:raise RuntimeError('Uno o más servicios push rechazaron el envío')
if __name__=='__main__':
    try:main()
    except SafeDiagnostic as e:
        print('Diagnóstico seguro: '+str(e),file=sys.stderr);sys.exit(1)
    except Exception as e:
        # Never print exception strings that might include endpoints, ID tokens or API keys.
        print('Ejecución detenida: '+type(e).__name__+'. Revisa configuración, permisos y cuotas. No se muestran datos privados.',file=sys.stderr);sys.exit(1)
