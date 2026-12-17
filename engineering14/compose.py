"""In-memory preview for the private beta only. Never writes into site/."""
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent


def compose(html):
    if '<meta name="beta-profile"' not in html or "currentBuild='6.9.6-pure.2'" not in html:
        raise ValueError('Expected private Pure.2 shell')
    nav = re.findall(r'<nav class="pure-shortcuts".*?</nav>', html)
    if len(nav) != 1:
        raise ValueError('Review navigation before integrating')
    hooks = [
        ('</head>', '<style>'+ (HERE/'experience.css').read_text() +'</style></head>'),
        (nav[0], '${experience14()}'),
        ('function savings(){let month=', 'function savings(){return savings14()+baseSavings14()}\nfunction baseSavings14(){let month='),
        ('refresh();if(!betaSandbox', (HERE/'experience.js').read_text()+'\nrefresh();if(!betaSandbox'),
        ('<title>', '<title>Engineering 14 · Ensayo local · '),
    ]
    for old, new in hooks:
        if html.count(old) != 1:
            raise ValueError('Unexpected integration point: '+old[:40])
        html = html.replace(old, new)
    return html
