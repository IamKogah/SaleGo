"""Tenpo, consulta de la ficha Temu del 15-12-2026. No inferir otras campañas."""

URL = 'https://www.tenpo.cl/beneficios/temu-diciembre-2026'
TERMS = {'nuevo': ('50%', 18000), 'antiguo': ('10%', 9000)}


def confirmed(row):
    variant = row.get('variant59')
    if not isinstance(variant, str) or variant not in TERMS:
        return False
    rate, amount = TERMS[variant]
    return (row.get('id') == 'tenpo59-temu-' + variant
            and row.get('url') == URL and row.get('bank') == 'Tenpo'
            and row.get('name') == 'Temu' and row.get('kind59') == 'coupon'
            and row.get('discount') == rate and row.get('end') == '2026-12-31'
            and row.get('minimum_clp') == row.get('cap_clp') == amount
            and row.get('channels') == ['online'] and row.get('coupon59') == 'Tenpo2026'
            and row.get('terms', '').startswith('Usuario ' + variant + ' de la app Temu.')
            and '24 horas' in row['terms'])


def variants(a, b):
    return confirmed(a) and confirmed(b) and a['variant59'] != b['variant59']
