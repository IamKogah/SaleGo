"""Review-only date context evidence; never derives purchase eligibility."""
import re
import unicodedata

ROLES = {
    'purchase': r'\b(?:compras?|comprar|pagos?|consumos?)\b',
    'enrollment': r'\b(?:inscripcion|inscribirse|registro|registrarse|activacion)\b',
    'exclusion': r'\b(?:excluid[oa]s?|exclusiones|no aplica|no disponible|no valido)\b',
    'contracting': r'\b(?:contratacion|contratar|contratad[oa]s?)\b',
    'redemption': r'\b(?:canje|canjear|redencion)\b',
    'cashback': r'\b(?:cashback|abono|devolucion|reembolso)\b',
    'stay': r'\b(?:estadias?|alojamiento|pernoctaciones?)\b',
    'travel': r'\b(?:viajes?|viajar|vuelos?)\b',
}
DATE = re.compile(r'\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{4}|\d{1,2}\s+de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?:\s+(?:de\s+)?\d{4})?)\b', re.I)

def extract_roles(text):
    rows = []
    for clause in re.split(r'[;\n]+|(?<=[.!?])\s+', text):
        folded = ''.join(c for c in unicodedata.normalize('NFKD', clause.lower()) if not unicodedata.combining(c))
        roles = [role for role, pattern in ROLES.items() if re.search(pattern, folded)]
        for match in DATE.finditer(clause):
            rows.append({'literal': match.group(), 'role_hint': roles[0] if len(roles)==1 else None,
                         'context': clause[:1000], 'status': 'review_required'})
    return rows
