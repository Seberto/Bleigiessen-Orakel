import sys, json, os
sys.path.insert(0, os.path.dirname(__file__))
from swiftlit import get, switch_cases
D = sys.argv[1] + '/Gussorakel/Daten/'
rd = lambda f: open(D+f, encoding='utf-8').read()
g, ge, dt, tx, orte, anker, bilder, vn, mz, be, sp = map(rd, ['Gussformen.swift','GussformenErweitert.swift','Deutungstexte.swift','Texte.swift','Orte.swift','Ortsanker.swift','Ortsbilder.swift','Vornamen.swift','Mehrzahl.swift','Begriffe.swift','Sprueche.swift'])
def form(f): return {k: f.get(k, [] if k=='jugendBedeutungen' else None) for k in ['id','name','mitArtikel','emoji','kategorie','bedeutungen','kinderBedeutung','jugendBedeutungen']}
def ort(o):
    o = dict(o); o.pop('$call'); return o
def ank(a): return {'gruppe': a['gruppe'], 'ab18': a.get('ab18', False)}
out = {
 'formen': [form(f) for f in get(g,'basis') + get(ge,'erweitert')],
 'unklar': form(get(g,'unklar')),
 'deutung': {k: get(dt,k) for k in ['nameMitSprache','nameMitStadt','nameOhneSprache','nameUnbekannt','ohneName','giessen','giessenOhneForm','ausblick','ausblickJung','ausblickMitte','ausblickReif','ausblickJugend','ausblickKind','ausblickKindAllgemein']},
 'stern': switch_cases(dt,'charakter'), 'sternKind': switch_cases(dt,'charakterKind'),
 'gruppe': {k: get(tx,k) for k in ['gruppeStart','gruppeSchluss','gruppeSchlussVerschieden','gruppeSchlussGemischt','alterssaetze','altersmischung']},
 'orte': {k: [ort(o) for o in get(orte,k)] for k in ['staedte','weitere','chile','laender']},
 'anderswo': ort(get(orte,'anderswo')),
 'anker': {'allgemein': [ank(a) for a in get(anker,'allgemein')], 'lokal': {k:[ank(a) for a in v] for k,v in get(anker,'lokal').items()}},
 'bilder': get(bilder,'liste'), 'region': get(bilder,'region'),
 'vornamen': get(vn,'rohdaten'), 'beliebt': get(rd('../Ansichten/Lexikon.swift'),'beliebt'), 'mehrzahl': get(mz,'liste'), 'begriffe': get(be,'liste'),
 'sprueche': {'erwachsen': get(sp,'erwachsen'), 'kind': get(sp,'kind')},
}
json.dump(out, open(sys.argv[2],'w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
print(len(out['formen']), 'formen', sum(len(v) for v in out['orte'].values()), 'orte', len(out['vornamen'].splitlines()), 'namenzeilen', os.path.getsize(sys.argv[2]), 'bytes')
print(list(out['stern'].keys()), out['orte']['staedte'][0].keys())
