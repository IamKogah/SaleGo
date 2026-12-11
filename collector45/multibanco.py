"""Conservative public HTML adapters. No credentials or private endpoints."""
import re, datetime as dt, urllib.parse as url, json, hashlib, unicodedata
# Explicit public sources; no automatic redirect to other hosts.
SOURCES={
 'BancoEstado':('https://nwm.bancoestado.cl/content/bancoestado-public/cl/es/home/home/todosuma---bancoestado-personas/bieneeeneficios-que-te-vienen-bien---bancoestado-personas.html','nwm.bancoestado.cl'),
 'Santander':('https://banco.santander.cl/beneficios','banco.santander.cl'),
 'Banco de Chile':('https://sitiospublicos.bancochile.cl/personas/beneficios/todos-los-beneficios','sitiospublicos.bancochile.cl'),
 'Banco Falabella':('https://www.bancofalabella.cl/descuentos/todos','www.bancofalabella.cl'),
 'Itaú':('https://itaubeneficios.cl/beneficios/beneficios-y-descuentos/','itaubeneficios.cl'),
 'Tenpo':('https://www.tenpo.cl/beneficios','www.tenpo.cl'),
 'MACHBANK':('https://www.machbank.cl/beneficios','www.machbank.cl'),
 'Scotiabank':('https://www.scotiabankchile.cl/','www.scotiabankchile.cl'),
}
# Known public detail URLs from official pages, not hardcoded offer values.
SEEDS={
 'BancoEstado':['/content/bancoestado-public/cl/es/home/home/todosuma---bancoestado-personas/bieneeeneficios-que-te-vienen-bien---bancoestado-personas/bold---bancoestado--bieeeneficios-que-te-vienen-bien.html','/content/bancoestado-public/cl/es/home/home/todosuma---bancoestado-personas/todos-beneficios/mdf---beneficios-bancoestado.html'],
 'Banco de Chile':['/personas/beneficios/detalle/dbs','/personas/beneficios/detalle/smart-device','/personas/beneficios/detalle/mamut','/personas/beneficios/detalle/origami','/personas/beneficios/detalle/la-base'],
 'Banco Falabella':['/descuentos/detalle/cupon-nuevos-clientes','/descuentos/detalle/navidad-sodimac','/descuentos/detalle/club-de-restaurantes'],
 'Itaú':['/lunes-gourmet/jazz-restaurant-2/','/restaurantes/burger-king-2/','/de-compras/kitchen-center/','/de-compras/caracol-natural/'],
 'Tenpo':['/beneficios/temu-diciembre-2026','/beneficios/chile-lentes-diciembre-2026','/beneficios/bar-sociedad-diciembre-2026','/beneficios/sokobox-diciembre-2026','/beneficios/jumbo-prime-diciembre-2026','/beneficios/expendio-diciembre-2026','/beneficios/ruca-bar-diciembre-2026','/beneficios/we-are-four-diciembre-2026'],
 'MACHBANK':['/beneficios/detalle/20-descuento-app-mcdonald'],
 'Scotiabank':['/wealth-management/beneficios/mishka'],
}
SLUG={'BancoEstado':'estado','Santander':'santander','Banco de Chile':'chile','Banco Falabella':'falabella','Itaú':'itau','Tenpo':'tenpo','MACHBANK':'mach','Scotiabank':'scotia'}
MONTHS='enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
DAYS='domingo lunes martes miercoles jueves viernes sabado'.split()
def norm(s):return ' '.join(s.split())
def fold(s):return ''.join(c for c in unicodedata.normalize('NFD',s.lower()) if not unicodedata.combining(c))
def allowed(bank,u):
 p=url.urlsplit(u);return p.scheme=='https' and p.netloc==SOURCES[bank][1]
def detail(bank,u):
 if not allowed(bank,u):return False
 p=url.urlsplit(u).path.lower();
 if bank=='BancoEstado':return bool(re.fullmatch(r'/content/bancoestado-public/cl/es/home/home/todosuma---bancoestado-personas/(?:todos-beneficios|bieneeeneficios-que-te-vienen-bien---bancoestado-personas)/[^/]+\.html',p))
 if bank=='Santander':return bool(re.fullmatch(r'/beneficios/promociones/[^/]+/?',p))
 if bank=='Banco de Chile':return bool(re.fullmatch(r'/personas/beneficios/detalle/[^/]+/?',p))
 if bank=='Banco Falabella':return bool(re.fullmatch(r'/descuentos/detalle/[^/]+/?',p))
 if bank=='MACHBANK':return bool(re.fullmatch(r'/beneficios/detalle/[^/]+/?',p))
 if bank=='Tenpo':return bool(re.fullmatch(r'/beneficios/[^/]+/?',p))
 if bank=='Scotiabank':return bool(re.fullmatch(r'/(?:wealth-management/)?beneficios/[^/]+/?',p))
 # Itaú uses WordPress category/merchant paths. Exclude navigation.
 return bool(re.fullmatch(r'/(?:lunes-gourmet|martes-gourmet|miercoles-gourmet|jueves-gourmet|viernes-gourmet|sabado-gourmet|domingo-gourmet|restaurantes|gourmet|hogar|de-compras|tiempo-libre|salud|belleza|educacion|viajes|mascotas|sustentable|otros|tecnologia)/[^/]+/?',p))
def links(bank,base,hrefs):
 result=set()
 for h in list(hrefs)+SEEDS.get(bank,[]):
  u=url.urljoin(base,h);p=url.urlsplit(u);u=url.urlunsplit((p.scheme,p.netloc,p.path,'',''))
  if detail(bank,u):result.add(u)
 return sorted(result)
def date_ranges(text):
 """Only explicit ranges; never invent a start, year, or month."""
 t=fold(text);out=set(); month='('+'|'.join(MONTHS)+')'
 def add(a,b):
  try:out.add((dt.date(*a).isoformat(),dt.date(*b).isoformat()))
  except ValueError:pass
 for m in re.finditer(r'(?:desde\s+(?:el\s+)?|del\s+)(\d{1,2})\s+(?:al|hasta\s+(?:el\s+)?)\s*(\d{1,2})\s+de\s+'+month+r'\s+(?:de\s+)?(20\d{2})',t):
  y=int(m[4]);mo=MONTHS.index(m[3])+1;add((y,mo,int(m[1])),(y,mo,int(m[2])))
 for m in re.finditer(r'(?:desde\s+(?:el\s+)?|del\s+)(\d{1,2})[/-](\d{1,2})[/-](\d{2}|20\d{2})\s+(?:al|hasta\s+(?:el\s+)?)\s*(\d{1,2})[/-](\d{1,2})[/-](\d{2}|20\d{2})\b',t):
  a,b,c,d,e,f=map(int,m.groups());add((2000+c if c<100 else c,b,a),(2000+f if f<100 else f,e,d))
 # Both endpoints written out, potentially spanning months/years.
 for m in re.finditer(r'(?:desde\s+(?:el\s+)?|del\s+)(\d{1,2})\s+de\s+'+month+r'\s+(?:de\s+)?(20\d{2})\s+(?:al|hasta\s+(?:el\s+)?)\s*(\d{1,2})\s+de\s+'+month+r'\s+(?:de\s+)?(20\d{2})',t):
  add((int(m[3]),MONTHS.index(m[2])+1,int(m[1])),(int(m[6]),MONTHS.index(m[5])+1,int(m[4])))
 return out

def explicit_dates(text):
 """Read explicit dated lists with a year, never infer from current date."""
 t=fold(text); out=set(); months='|'.join(MONTHS)
 pattern=r'(?:todos los )?('+ '|'.join(DAYS)+r')s? de ('+months+r') de (20\d{2})\s*:\s*(\d{1,2}(?:\s*,\s*\d{1,2})*(?:\s+y\s+\d{1,2})?)\s+de ('+months+r')'
 for m in re.finditer(pattern,t):
  if m[2]!=m[5]:return None
  try: ds=[dt.date(int(m[3]),MONTHS.index(m[2])+1,int(n)) for n in re.findall(r'\d+',m[4])]
  except ValueError:return None
  if any((d.weekday()+1)%7!=DAYS.index(m[1]) for d in ds):return None
  out.update(d.isoformat() for d in ds)
 # Explicit dated weekday lists, e.g. sábados 5 y 12 de diciembre de 2026.
 # Do not infer an omitted year or silently fix a mismatched weekday.
 pattern2=r'\b('+'|'.join(DAYS)+r')s?\s+(\d{1,2}(?:\s*,\s*\d{1,2})*(?:\s+y\s+\d{1,2})?)\s+de\s+('+months+r')\s+(?:de\s+)?(20\d{2})\b'
 for m in re.finditer(pattern2,t):
  try:ds=[dt.date(int(m[4]),MONTHS.index(m[3])+1,int(n)) for n in re.findall(r'\d+',m[2])]
  except ValueError:return None
  if any((d.weekday()+1)%7!=DAYS.index(m[1]) for d in ds):return None
  out.update(d.isoformat() for d in ds)
 return sorted(out)

def days_from(text):
 t=fold(text)
 if re.search(r'\b(?:excepto|salvo)\s+(?:los\s+)?(?:'+'|'.join(DAYS)+r')',t):return None
 if 'todos los dias' in t or 'lunes a domingo' in t or re.search(r'\b(?:diariamente|de lunes a domingo)\b',t):return list(range(7))
 ranges=list(re.finditer(r'\b('+'|'.join(DAYS)+r')\s+a\s+('+'|'.join(DAYS)+r')\b',t))
 nums=set()
 for m in ranges:
  a,b=map(DAYS.index,m.groups());nums.update((a+i)%7 for i in range((b-a)%7+1))
 for i,d in enumerate(DAYS):
  if re.search(r'\b'+d+r's?\b',t):nums.add(i)
 return sorted(nums) or None

def sections(page):
 """Extract isolated offer region from visible text, not the navigation/footer."""
 return norm(page.content()), [(tag,norm(' '.join(parts))) for tag,parts in getattr(page,'headings',[]) if norm(' '.join(parts))]

def extract(bank,u,page,day):
 if not detail(bank,u):return None,'URL no corresponde a una ficha oficial'
 text,heads=sections(page); title=''; body=''; eligibility=''; cat='Otros'
 if bank=='Tenpo':
  title=next((s for tag,s in heads if tag=='h1' and '%' in s),'')
  if title:body=text.split(title,1)[-1].split('También te puede interesar')[0].split('¿Aún no tienes Tenpo?')[0];eligibility=body
  if not title:
   title=next((s for tag,s in heads if tag=='h1' and s.lower() not in ('beneficios','tenpo')), '')
   if title:body=text.split(title,1)[-1].split('También te puede interesar')[0].split('¿Aún no tienes Tenpo?')[0];eligibility=body
  title=re.sub(r'^\s*(?:hasta\s+)?\d{1,3}\s*%\s*(?:de\s+)?(?:dcto\.?|dscto\.?|descuento)\s+en\s+','',title,flags=re.I)
 elif bank=='MACHBANK':
  heading=next((s for tag,s in heads if tag=='h1' and '%' in s),'')
  title=re.split(r'\s+con\s+tarjeta',re.sub(r'^\s*(?:hasta\s+)?\d{1,3}\s*%\s*(?:de\s+)?(?:dcto\.?|dscto\.?|descuento)\s+en\s+','',heading,flags=re.I),flags=re.I)[0]
  if heading:body=text.split(heading,1)[-1].split('Descarga MACHBANK')[0];eligibility=body
 elif bank=='Itaú':
  title=next((s for tag,s in heads if tag in ('h1','h2') and s not in ('Beneficio','Descripción','Restricciones','Galería','Búsqueda vacía')), '')
  if title and 'Restricciones' in text and 'Beneficio' in text:
   body=text.split(title,1)[-1].split('Galería')[0];eligibility=body.split('Restricciones')[0].split('Descripción')[0]
  if re.search(r'gourmet|restaurantes',url.urlsplit(u).path):cat='Gastronomía'
 elif bank=='Banco Falabella':
  h=next((s for tag,s in heads if tag=='h1' and 'Disfruta de tu beneficio en ' in s),'')
  title=h.removeprefix('Disfruta de tu beneficio en ')
  if h and title in text:body=text.split(title,1)[-1].split('Beneficios Relacionados')[0];eligibility=body
 elif bank=='Banco de Chile':
  h=next((s for tag,s in heads if s.startswith('Detalles de ')),'');title=h.removeprefix('Detalles de ')
  if h:body=text.split(h,1)[-1].split('Beneficios relacionados')[0];eligibility=body
 elif bank in ('BancoEstado','Santander','Scotiabank'):
  # Strict single-merchant heading + bounded promotion text. No multi-offer pages.
  title=next((v for tag,v in heads if tag=='h1'), '')
  if title and not re.search(r'beneficios|promociones|descuentos|tarjetas',fold(title)):
   body=text.split(title,1)[-1]
   body=re.split(r'Beneficios [Rr]elacionados|También te puede interesar|Otros beneficios|Las ofertas, descuentos',body,maxsplit=1)[0]
   eligibility=body
 else:
  # Dynamic Scotia pages may contain multiple unrelated benefits; do not merge them.
  return None,'Scotia: ficha requiere interpretación manual de la fuente'
 if not title or not body or len(title)>100:return None,'No se pudo aislar el comercio y condiciones'
 t=fold(body);e=fold(eligibility)
 if re.search(r'\b(?:cashback|tenpesos|devolucion|cuotas sin interes|sorteo|canje)\b',t):return None,'Beneficio mixto o no porcentual: revisar manualmente'
 percentages={int(n) for n in re.findall(r'(?<!\d)(\d{1,3})\s*%',t)}
 if len(percentages)!=1 or not 1<=next(iter(percentages),0)<=100:return None,'Porcentaje ausente o ambiguo'
 ranges=date_ranges(t); exact=explicit_dates(t)
 if exact is None:return None,'Fechas explícitas contradictorias'
 if len(ranges)>1 or (not ranges and not exact):return None,'Vigencia completa no explícita o contradictoria'
 start,end=next(iter(ranges)) if ranges else (exact[0],exact[-1])
 if exact and any(not start<=x<=end for x in exact):return None,'Fechas fuera de la vigencia'
 if start>end or end<day:return None,'Vencido o vigencia inválida'
 # Conflicting months in recurring-day text are not silently corrected.
 if re.search(r'\b(?:dias|semana|semanas)\b[^.]{0,70}\bde\s+('+'|'.join(MONTHS)+r')\b',t):
  for m in re.finditer(r'\b(?:dias|semana|semanas)\b[^.]{0,70}\bde\s+('+'|'.join(MONTHS)+r')\b',t):
   if MONTHS.index(m[1])+1 not in (int(start[5:7]),int(end[5:7])):return None,'Mes de aplicación contradictorio'
 # Do not infer everyday from silence or combine multiple schedules.
 days=days_from(eligibility)
 if not days and exact:days=sorted({(dt.date.fromisoformat(d).weekday()+1)%7 for d in exact})
 if not days:return None,'Días de aplicación no explícitos'
 if exact and any((dt.date.fromisoformat(d).weekday()+1)%7 not in days for d in exact):return None,'Días y fechas contradictorios'
 if not re.search(r'\b(?:tarjetas?|cmr)\b',e):return None,'Medio de pago no explícito'
 if bank in ('BancoEstado','Santander','Scotiabank') and fold(bank) not in e:return None,'Entidad emisora no explícita'
 if bank=='Tenpo' and 'tenpo' not in e:return None,'Tarjeta Tenpo no confirmada'
 if bank=='MACHBANK' and 'machbank' not in e:return None,'Tarjeta MACHBANK no confirmada'
 if bank=='Itaú' and 'itau' not in e:return None,'Tarjeta Itaú no confirmada'
 if bank=='Banco de Chile' and 'banco de chile' not in e:return None,'Tarjeta Banco de Chile no confirmada'
 if bank=='Banco Falabella' and 'cmr' not in e and 'banco falabella' not in e:return None,'Tarjeta Falabella no confirmada'
 # All new fichas require manual approval; do not simplify card tiers or exclusions.
 if bank=='Itaú':card='Tarjetas Itaú elegibles (ver condiciones)'
 elif bank=='Banco Falabella':card='CMR o tarjetas elegibles (ver condiciones)'
 else:card='Tarjetas '+bank+' elegibles (ver condiciones)'
 pct=next(iter(percentages));discount=('Hasta ' if re.search(r'hasta\s+(?:un\s+)?'+str(pct)+r'\s*%',t) else '')+str(pct)+'%'
 # Display only factual summary; hash all isolated source text for revalidation.
 fingerprint=hashlib.sha256(body.encode()).hexdigest()
 terms='Requiere tarjeta elegible. Consulta topes, modalidad, exclusiones y condiciones completas en la fuente oficial. No se garantiza stock.'
 record=dict(name=title,bank=bank,category=cat,discount=discount,card=card,start=start,end=end,days=days,terms=terms,url=u,checked=day,source_hash=fingerprint)
 if exact:record['dates']=exact
 key=hashlib.sha256(json.dumps({k:v for k,v in record.items() if k!='checked'},sort_keys=True,ensure_ascii=False).encode()).hexdigest();record.update(id=SLUG[bank]+'-ficha-'+key[:20],row_hash=key)
 return record,None
