"""Evidence-only quality classification; never converts observations into approvals."""
import re, unicodedata, datetime as dt

def fold(s): return ''.join(c for c in unicodedata.normalize('NFD',s.lower()) if not unicodedata.combining(c))
MONEY=r'\$\s*(\d{1,3}(?:\.\d{3})+|\d+)(?!\d|[.,]\d)'

def inspect(row):
    text=fold(row.get('excerpt','')); flags=[]
    # Itaú headings in plain text. Do not use merchant description as promotional evidence.
    m=re.search(r'\bbeneficio\s+(?=¡|disfruta|obten|recib|acumula|\d|valido|aprovecha|usa|canje|por|compra)',text)
    head=text[:m.start()] if m else ''
    body=text[m.end():] if m else text
    body=re.split(r'\bdescripcion\b',body,maxsplit=1)[0]
    restrictions=re.split(r'\brestricciones\b',text,maxsplit=1)
    restrictions=restrictions[1] if len(restrictions)>1 else ''
    # Percentages in restrictive text are evidence only when tied to a discount.
    pat=r'(?<!\d)(\d{1,3})\s*%\s*(?:de\s+)?(?:descuento|dcto\.?|dscto\.?)'
    values=sorted({int(v) for v in re.findall(pat,head+' '+body+' '+restrictions) if 0<int(v)<=100})
    fixed=sorted({int(v.replace('.','')) for v in re.findall(MONEY+r'\s*(?:\.-|\.)?\s*de descuento',body)})
    if re.search(r'\b(?:acumulacion extra|canje de puntos|itau puntos|bono de puntos|transferencia de puntos)\b',head+' '+body) and not re.search(r'\bdescuento\s+(?:directo|inmediato)\b',body):kind='puntos_o_canje'
    elif 'cashback' in head+' '+body or (row.get('bank')=='Tenpo' and re.search(r'\b(?:devolucion en tenpesos|tenpesos de devolucion)\b',body)):kind='cashback'
    elif row.get('bank')=='Tenpo' and re.search(r'\bcuotas sin interes\b',body):kind='financiamiento'
    elif row.get('bank')=='Tenpo' and re.search(r'\b(?:a|por)\s+solo\s*'+MONEY,body):kind='precio_fijo';flags.append('precio del producto, no descuento en pesos')
    elif len(values)>1:kind='porcentajes_multiples';flags.append('verificar porcentajes y variantes')
    elif fixed and values:kind='mixto';flags.append('verificar combinación')
    elif fixed:kind='monto_fijo'
    elif values:kind='porcentaje_hasta' if re.search(r'\bhasta\s+\d+\s*%',head+' '+body) else 'porcentaje'
    else:kind='no_resuelto'
    if not m and row.get('bank')=='Itaú':flags.append('sección de beneficio no aislada')
    if re.search(r'\b(?:todos los dias|diariamente|lunes a domingo)\b',body+' '+restrictions):day='diario_explicito'
    elif re.search(r'\b(?:lunes|martes|miercoles|jueves|viernes|sabados?|domingos?)\b',body+' '+restrictions):day='dias_mencionados_revisar'
    else:day='no_explicito';flags.append('no inferir días')
    if re.search(r'\b(?:cyber|black friday|excluye fechas|no aplica el|no disponible el)\b',body+' '+restrictions):flags.append('revisar exclusiones')
    if row.get('bank')=='Tenpo' and 'noviembre' in body and 'diciembre' in body:flags.append('meses contradictorios: revisar')
    if row.get('truncated'):flags.append('texto truncado')
    if not row.get('record'):flags.append('extracción anterior incompleta')
    if not row.get('excerpt'):flags.append('sin evidencia')
    ev=row.get('evidence') or {}; precision=ev.get('precision') or {}
    if precision.get('soft_error'):flags.append('posible página de error')
    if precision.get('unresolved_date_exclusions'):flags.append('exclusiones no resueltas')
    if ev.get('conflicting_caps'):flags.append('topes contradictorios')
    if re.search(r'\b(?:codigo promocional|cupon|codigo de descuento)\b',body+' '+restrictions):flags.append('requiere revisar cupón')
    if re.search(r'\b(?:tope|maximo)\b',body+' '+restrictions):flags.append('revisar alcance del tope')
    return dict(kind=kind,percentages=values,fixed_clp=fixed,day_evidence=day,flags=flags,approval='review_required',caps=precision.get('caps') or ev.get('caps',[]),excluded_dates=precision.get('excluded_dates',[]),date_ranges=ev.get('date_ranges',[]),minimum_clp=ev.get('minimum_clp',[]))

def revalidation(offer,baseline,fresh,day,error=None):
    if offer['end']<day:return 'vencida'
    if error or fresh is None:return 'sin_verificar'
    if not baseline or not baseline.get('hash') or not fresh.get('hash'):return 'sin_referencia'
    if fresh.get('truncated') or not fresh.get('excerpt') or (fresh.get('evidence',{}).get('precision',{}).get('soft_error')):return 'sin_verificar'
    if fresh['hash']!=baseline['hash']:return 'texto_cambiado'
    return 'texto_sin_cambios_desde_cierre'
