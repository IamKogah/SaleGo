"""Candidate-only evidence, not proof of eligibility or a calculated offer."""
import re, unicodedata

def extract(text):
    t=''.join(c for c in unicodedata.normalize('NFD',text.lower()) if not unicodedata.combining(c))
    money=r'\$\s*(\d{1,3}(?:\.\d{3})+|\d+)(?!\d|[.,]\d)'
    caps=[]
    for m in re.finditer(r'\b(?:tope(?:\s+(?:de\s+descuento|maximo))?|maximo\s+de\s+descuento)\s*(?:de\s+)?[:]?\s*'+money,t):
        v=int(m[1].replace('.','')); context=t[max(0,m.start()-30):m.end()+90]
        if v>0:caps.append({'clp':v,'context':context})
    minimums=[int(m[1].replace('.','')) for m in re.finditer(r'\b(?:compra|consumo)\s+minim[oa]\s*(?:de\s+)?[:]?\s*'+money,t)]
    flags=[k for k,p in {'cashback':r'cashback|reembolso|devolucion|tenpesos','coupon':r'cupon|codigo','stock':r'stock|cupos|transacciones','accumulated':r'por (?:cliente|rut|mes|tarjeta|periodo)|mensual','exclusions':r'exclu|excepto|no acumulable','variable':r'hasta\s+(?:un\s+)?\d+\s*%'}.items() if re.search(p,t)]
    return {'caps':caps,'minimum_clp':sorted(set(minimums)),'explicit_no_cap':bool(re.search(r'\bsin tope\b',t)),'flags':flags,'status':'review_required'}
