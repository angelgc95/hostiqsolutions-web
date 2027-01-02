#!/usr/bin/env python3
# Genera la web a partir de _src. La salida (los .html, las carpetas de idioma y sitemap.xml)
# no se edita a mano.
#
#   python3 _src/build.py           genera todo
#   python3 _src/build.py --check   no escribe; falla si lo generado difiere de lo que hay en disco
#
# Añadir un idioma: copia _src/lang/es.json a _src/lang/<código>.json, cambia su bloque _meta
# (codigo, nombre, og_locale y slugs; el slug de index es siempre "index"), traduce los valores
# y vuelve a ejecutar. Sale en /<código>/. En los valores, \u00a0 es un espacio que no se parte.
#
# Marcadores de las plantillas:
#   {{t:clave}}      texto del idioma; {{t:.clave}} lo busca en el grupo de la página actual
#   {{url:id}}       enlace a una página, en el idioma actual
#   {{current:id}}   aria-current="page" si id es la página actual
#   {{whatsapp}}     enlace a WhatsApp con el mensaje genérico; {{whatsapp:id}}, con el de esa página
#   {{cta}}          enlace al recomendador; dentro de su página, a su ancla
#   {{root}} {{lang}} {{canonical}} {{hreflang}} {{langs}} {{> parcial}}
import html, json, posixpath, re, sys
from pathlib import Path
from urllib.parse import quote

SRC = Path(__file__).parent
OUT = SRC.parent
SITE = 'https://hostiqsolutions.com/'
DEFAULT = 'es'
WHATSAPP = 'https://wa.me/34602643035?text='
PAGES = ['index', 'rentabilidad', 'autonomia', 'propiedad', 'servicios', 'cleaner-manager', 'caso-real', 'recomendador',
         'contacto', 'aviso-legal', 'privacidad']
# Direcciones antiguas: a qué página llevan y en qué idioma.
OLD = {'services.html': ('en', 'servicios'), 'optimisation.html': ('en', 'servicios'), 'about.html': ('en', 'caso-real'),
       'contact.html': ('en', 'contacto'), 'assessment.html': ('es', 'recomendador'), 'en/assessment.html': ('en', 'recomendador')}
NOTE = '<!-- Generado por _src/build.py. No editar aquí: los cambios van en _src. -->\n'
REDIRECT = NOTE + '''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<title>Hostiq Solutions</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="{abs}">
<meta http-equiv="refresh" content="0; url={rel}">
</head>
<body>
<p><a href="{rel}">{abs}</a></p>
</body>
</html>
'''


def flat(d, pre=''):
    for k, v in d.items():
        if isinstance(v, dict):
            yield from flat(v, pre + k + '.')
        else:
            yield pre + k, v


files = sorted((SRC / 'lang').glob('*.json'), key=lambda f: (f.stem != DEFAULT, f.stem))
T = {f.stem: dict(flat(json.loads(f.read_text('utf-8')))) for f in files}
for lang, t in T.items():
    if t.get('_meta.codigo') != lang:
        sys.exit(f'{lang}.json: _meta.codigo debe ser "{lang}"')
    if missing := sorted(T[DEFAULT].keys() - t.keys()):
        sys.exit(f'{lang}.json: faltan claves que es.json tiene: ' + ', '.join(missing))


def esc(s):
    return html.escape(s).replace('\xa0', '&nbsp;')


def path(lang, page):  # ruta del fichero desde la raíz del sitio
    return ('' if lang == DEFAULT else lang + '/') + T[lang][f'_meta.slugs.{page}'] + '.html'


def absurl(lang, page):
    return SITE + re.sub(r'(^|/)index\.html$', r'\1', path(lang, page))


def alternates(page):
    return [(l, absurl(l, page)) for l in T] + [('x-default', absurl(DEFAULT, page))]


def render(lang, page):
    t, root = T[lang], '' if lang == DEFAULT else '../'
    simple = {
        'lang': lang, 'root': root, 'canonical': absurl(lang, page),
        'cta': '#recomendador' if page == 'recomendador' else t['_meta.slugs.recomendador'] + '.html',
        'hreflang': '\n'.join(f'<link rel="alternate" hreflang="{h}" href="{u}">' for h, u in alternates(page)),
        'langs': ''.join(f' <a href="{root}{path(l, page)}" lang="{l}" hreflang="{l}">{esc(T[l]["_meta.nombre"])}</a>'
                         for l in T if l != lang),
    }

    def marker(m):
        kind, _, arg = m[1].partition(':')
        try:
            if kind == 't':
                return esc(t[page + arg if arg.startswith('.') else arg])
            if kind == 'url':
                return t[f'_meta.slugs.{arg}'] + '.html'
            if kind == 'current':
                return ' aria-current="page"' if arg == page else ''
            if kind == 'whatsapp':
                return WHATSAPP + quote(t[(arg or 'comun') + '.whatsapp.mensaje'], safe='')
            return simple[m[1]]
        except KeyError:
            sys.exit(f'{page}.html ({lang}): marcador o clave desconocidos: {m[0]}')

    src = (SRC / 'pages' / f'{page}.html').read_text('utf-8')
    src = re.sub(r'\{\{> ([\w-]+)\}\}', lambda m: (SRC / 'partials' / f'{m[1]}.html').read_text('utf-8').rstrip('\n'), src)
    page_html = re.sub(r'\{\{(.+?)\}\}', marker, src)
    if '{{' in page_html:
        sys.exit(f'{page}.html ({lang}): marcador mal cerrado')
    return NOTE + page_html


out = {path(lang, page): render(lang, page) for lang in T for page in PAGES}
for old, (lang, page) in OLD.items():
    rel = posixpath.relpath(path(lang, page), posixpath.dirname(old) or '.')
    out[old] = REDIRECT.format(lang=lang, rel=rel, abs=absurl(lang, page))
# Preserve shared presentation URLs without maintaining a second site.
for page in ('index.html', 'assessment.html', 'caso-real.html', 'cleaner-manager.html', 'contacto.html',
             'aviso-legal.html', 'privacidad.html', 'servicios.html', 'about.html', 'contact.html',
             'optimisation.html', 'services.html', 'en/index.html', 'en/assessment.html', 'en/case-study.html',
             'en/cleaner-manager.html', 'en/contact.html', 'en/legal-notice.html', 'en/privacy.html', 'en/services.html'):
    assert page in out
    url = SITE + re.sub(r'index\.html$', '', page)
    out['showcase/' + page] = REDIRECT.format(lang='en' if page.startswith('en/') else 'es', rel=url, abs=url)
out['showcase/cactus/index.html'] = REDIRECT.format(lang='es', rel='https://cactusbyhostiq.com/', abs='https://cactusbyhostiq.com/')
out['sitemap.xml'] = (
    '<?xml version="1.0" encoding="UTF-8"?>\n'
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    + ''.join(f'<url><loc>{absurl(lang, page)}</loc>'
              + ''.join(f'<xhtml:link rel="alternate" hreflang="{h}" href="{u}"/>' for h, u in alternates(page))
              + '</url>\n' for lang in T for page in PAGES)
    + '</urlset>\n')

changed = [p for p, text in out.items() if not (OUT / p).is_file() or (OUT / p).read_text('utf-8') != text]
if '--check' in sys.argv:
    sys.exit('La salida difiere de lo generado: ' + ', '.join(changed) if changed else 0)
for p in changed:
    (OUT / p).parent.mkdir(parents=True, exist_ok=True)
    (OUT / p).write_text(out[p], 'utf-8')
print(f'{len(out)} ficheros generados, {len(changed)} escritos')
