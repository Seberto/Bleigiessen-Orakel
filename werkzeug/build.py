"""Erzeugt daten.json (Texte + Form-Icons) und symbole.js (Bedienungs-Icons, Deko) für die Web-Version."""
import json, sys, subprocess, os
REPO = sys.argv[1]; OUT = sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
subprocess.run([sys.executable, '-I', os.path.join(here, 'export.py'), REPO, OUT + '/daten.json'], check=True)
d = json.load(open(OUT + '/daten.json', encoding='utf-8'))
g = json.load(open(REPO + '/werkzeug/glyphen/formen.json', encoding='utf-8'))
d['glyphen'] = {k: {'f': v.get('fuell') or '', 'l': v.get('linie') or []} for k, v in g.items()}
json.dump(d, open(OUT + '/daten.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
src = open(REPO + '/werkzeug/glyphen/glyphen.py', encoding='utf-8').read()
src = src[:src.index('HERO.update(HERO2)') + len('HERO.update(HERO2)')]
ns = {}; exec(src, ns)
alle = {**ns['UI'], **ns['HERO']}
noetig = ['ort','gruppe','funkeln','walzen','handy','schloss','start','weiter','neu','stift','teilen','raster','frageBlase',
          'glocke','flamme','tropfen','handyFunken','personPlus','zurueck','kreuzKreis','haken','ueberspringen','frage']
sym = {k: alle[k] for k in noetig}
open(OUT + '/symbole.js', 'w', encoding='utf-8').write(
    '// Erzeugt aus werkzeug/glyphen/glyphen.py der App (24er-Raster, Linie 1,75).\n'
    'window.SYMBOLE = ' + json.dumps(sym, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('ok', os.path.getsize(OUT + '/daten.json'))
