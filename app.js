// Bleigießen-Orakel im Browser. Alles läuft lokal, nichts wird gesendet.
// Die Deutungslogik folgt Gussorakel/Logik/Orakel.swift der App (Stand 1.1).
'use strict';

const APP_STORE_URL = 'https://apps.apple.com/de/app/id6843764409';

const STERNZEICHEN = [
  ['widder', 'Widder', '21.3.–19.4.'], ['stier', 'Stier', '20.4.–20.5.'],
  ['zwillinge', 'Zwillinge', '21.5.–20.6.'], ['krebs', 'Krebs', '21.6.–22.7.'],
  ['loewe', 'Löwe', '23.7.–22.8.'], ['jungfrau', 'Jungfrau', '23.8.–22.9.'],
  ['waage', 'Waage', '23.9.–22.10.'], ['skorpion', 'Skorpion', '23.10.–21.11.'],
  ['schuetze', 'Schütze', '22.11.–21.12.'], ['steinbock', 'Steinbock', '22.12.–19.1.'],
  ['wassermann', 'Wassermann', '20.1.–18.2.'], ['fische', 'Fische', '19.2.–20.3.'],
];
const KATEGORIEN = [['glueck', 'Glück'], ['liebe', 'Liebe'], ['geld', 'Geld'], ['erfolg', 'Erfolg'],
  ['reise', 'Reise'], ['neubeginn', 'Neubeginn'], ['vorsicht', 'Vorsicht'], ['unklar', 'Rätselhaft']];

let D = null;
let NAMEN = null;

// ---------- kleine Helfer ----------

const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ersterGross = s => s.charAt(0).toUpperCase() + s.slice(1);
const zufall = arr => arr[Math.floor(Math.random() * arr.length)];
const mischen = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const speicher = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privater Modus */ } },
};
const wenigBewegung = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

function satzanfaengeGross(text) {
  let out = '', gross = true, vorher = ' ';
  for (const z of text) {
    if (gross && /\p{L}/u.test(z)) { out += z.toUpperCase(); gross = false; }
    else { out += z; if (/\p{N}/u.test(z)) gross = false; }
    if (z === ' ' && (vorher === '.' || vorher === '!' || vorher === '?')) gross = true;
    vorher = z;
  }
  return out;
}
const zieljahr = (jetzt = new Date()) => jetzt.getMonth() >= 6 ? jetzt.getFullYear() + 1 : jetzt.getFullYear();
function aufzaehlen(t) {
  if (t.length < 2) return t[0] || '';
  return t.slice(0, -1).join(', ') + ' und ' + t[t.length - 1];
}
function zahlwort(n) {
  const w = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
  return n >= 0 && n < w.length ? w[n] : String(n);
}

// ---------- Symbole ----------

function symbol(name, groesse = 22, farbe = 'currentColor', staerke = 1.75) {
  const pfade = (window.SYMBOLE[name] || []).map(d => `<path d="${d}"/>`).join('');
  return `<svg class="sym" width="${groesse}" height="${groesse}" viewBox="0 0 24 24" fill="none" stroke="${farbe}" stroke-width="${staerke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pfade}</svg>`;
}
function formBild(form, groesse = 32) {
  const g = D.glyphen[form.id] || D.glyphen.raetsel;
  if (form.id === 'frei') return symbol('funkeln', groesse, 'var(--petrol)', 1.5);
  const linie = g.l.map(d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  return `<svg class="form" width="${groesse}" height="${groesse}" viewBox="0 0 24 24" aria-hidden="true">${g.f ? `<path d="${g.f}" fill="currentColor"/>` : ''}${linie}</svg>`;
}
function stern(x, y, r, c) {
  const i = r * 0.32 * 0.35;
  return `<path d="M${x} ${y - r}Q${x + i} ${y - i} ${x + r} ${y}Q${x + i} ${y + i} ${x} ${y + r}Q${x - i} ${y + i} ${x - r} ${y}Q${x - i} ${y - i} ${x} ${y - r}z" fill="${c}"/>`;
}
const STERNE = `<svg class="deko" viewBox="0 0 240 130" aria-hidden="true">${stern(48, 28.6, 7, '#E0A63A')}${stern(196.8, 20.8, 5, '#85CED1')}${stern(211.2, 91, 7.5, '#85CED1')}${stern(28.8, 93.6, 4.5, '#85CED1')}${stern(168, 119.6, 3.5, '#E0A63A')}${stern(72, 117, 2.8, '#85CED1')}${stern(228, 54.6, 3, '#E0A63A')}</svg>`;
const KONFETTI = `<svg class="deko" viewBox="0 0 300 180" aria-hidden="true"><rect x="210.7" y="16.6" width="22.7" height="10.1" rx="3" fill="#F2705E" transform="rotate(30 222 21.6)"/><rect x="256.4" y="57.4" width="15.1" height="7.6" rx="2.3" fill="#85CED1" transform="rotate(-20 264 61.2)"/><rect x="49.9" y="35.2" width="20.2" height="8.8" rx="2.6" fill="#8B7FD6" transform="rotate(-35 60 39.6)"/><circle cx="90" cy="14.4" r="4.4" fill="#F2705E"/><rect x="247.9" y="125.2" width="20.2" height="8.8" rx="2.6" fill="#8B7FD6" transform="rotate(55 258 129.6)"/><circle cx="30" cy="104.4" r="6.3" fill="#85CED1"/><circle cx="285" cy="99" r="4.4" fill="#F2705E"/><rect x="37.9" y="154" width="20.2" height="8.8" rx="2.6" fill="#F2705E" transform="rotate(20 48 158.4)"/><circle cx="186" cy="7.2" r="3.8" fill="#8B7FD6"/><circle cx="15" cy="57.6" r="3.8" fill="#F2705E"/><circle cx="216" cy="165.6" r="5" fill="#85CED1"/><rect x="105.2" y="167.2" width="17.6" height="7.6" rx="2.3" fill="#8B7FD6" transform="rotate(-15 114 171)"/><path d="M6 75.6C18 54 36 93.6 48 68.4C60 43.2 75 79.2 81 61.2" fill="none" stroke="#F2705E" stroke-width="3.6" stroke-linecap="round"/><path d="M294 21.6C282 3.6 264 50.4 258 28.8C252 10.8 234 57.6 228 39.6" fill="none" stroke="#8B7FD6" stroke-width="3.6" stroke-linecap="round"/></svg>`;
const TRENNER = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0Q7.68 4.32 12 6Q7.68 7.68 6 12Q4.32 7.68 0 6Q4.32 4.32 6 0z" fill="#F2705E"/></svg>';
const CHEVRON = '<svg class="chev" width="9" height="15" viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2l6 6-6 6" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>';

// ---------- Sitzung: Ziehen ohne Zurücklegen, 12 Stunden lang ----------

const Sitzung = {
  daten: null,
  laden() {
    const s = speicher.get('gussorakel-sitzung', null);
    this.daten = s && Date.now() - s.start < 12 * 3600 * 1000 ? s : { start: Date.now(), verbraucht: {} };
  },
  sichern() { speicher.set('gussorakel-sitzung', this.daten); },
  freie(topf, kandidaten) {
    const benutzt = this.daten.verbraucht[topf] || [];
    return kandidaten.filter(k => !benutzt.includes(k));
  },
  ziehEinmalig(topf, kandidaten) {
    const frei = this.freie(topf, kandidaten);
    if (!frei.length) return null;
    const wahl = zufall(frei);
    (this.daten.verbraucht[topf] = this.daten.verbraucht[topf] || []).push(wahl);
    this.sichern();
    return wahl;
  },
  vergiss(praefix) {
    for (const k of Object.keys(this.daten.verbraucht)) if (k.startsWith(praefix)) delete this.daten.verbraucht[k];
    this.sichern();
  },
  zieh(topf, kandidaten) {
    if (!kandidaten.length) return null;
    let benutzt = this.daten.verbraucht[topf] || [];
    let frei = kandidaten.filter(k => !benutzt.includes(k));
    if (!frei.length) {
      const letzter = benutzt[benutzt.length - 1];
      benutzt = [];
      frei = kandidaten.length > 1 ? kandidaten.filter(k => k !== letzter) : kandidaten;
      if (!frei.length) frei = kandidaten;
    }
    const wahl = zufall(frei);
    benutzt.push(wahl);
    this.daten.verbraucht[topf] = benutzt;
    this.sichern();
    return wahl;
  },
};

// ---------- Jugendschutz ----------

const Jugendschutz = (() => {
  const alkohol = new Set(['alt', 'altbier', 'kölsch', 'bier', 'biergarten', 'pils', 'wein', 'schoppen', 'ebbelwoi', 'äppelwoi',
    'apfelwein', 'bembel', 'sekt', 'kneipe', 'schnaps', 'korn', 'gose', 'köpi', 'glühwein', 'prost',
    'lüttje', 'besenwirtschaft', 'stößchen', 'gezapft', 'pub']);
  const romantik = new Set(['liebe', 'verliebt', 'verlieben', 'verliebst', 'romantik', 'romantisch', 'romantischer', 'amor', 'kuss', 'küsse',
    'geküsst', 'flirt', 'herzklopfen', 'bützchen', 'schwarm']);
  const geld = new Set(['geld', 'konto', 'kontostand', 'finanziell', 'geldsegen', 'aktie', 'aktien', 'gehalt', 'miete',
    'euro', 'betrag', 'geldzeichen', 'monatsende', 'sparsamkeit', 'bankenturm']);
  const woerter = t => t.split(/[^\p{L}]+/u).filter(Boolean);
  const hatAlkohol = t => woerter(t).some(w => w === 'Alt' || (w.toLowerCase() !== 'alt' && alkohol.has(w.toLowerCase())));
  const hatRomantik = t => woerter(t).some(w => romantik.has(w.toLowerCase()));
  const hatGeld = t => woerter(t).some(w => geld.has(w.toLowerCase()));
  return {
    hatAlkohol,
    fuerKinder: t => !hatAlkohol(t) && !hatRomantik(t) && !hatGeld(t),
    fuerJugendliche: t => !hatAlkohol(t) && !hatRomantik(t),
  };
})();
const stufeAus = alter => alter == null ? 'unbekannt' : alter < 13 ? 'kind' : alter < 18 ? 'jugend' : 'erwachsen';
function passt(text, stufe) {
  if (stufe === 'kind') return Jugendschutz.fuerKinder(text);
  if (stufe === 'jugend') return Jugendschutz.fuerJugendliche(text);
  if (stufe === 'unbekannt') return !Jugendschutz.hatAlkohol(text);
  return true;
}

// ---------- Echo: kein tragendes Wort zweimal in einer Deutung ----------

const Echo = (() => {
  const fuell = new Set(('einer einen einem eines diese dieser dieses diesem diesen nicht schon immer etwas wirst werden deine deinen deiner deinem andere anderen ' +
    'gerade genau gegen unter zwischen durch einmal selbst sogar endlich heißt bedeutet steht bringt bleibt kommt macht haben hatte damit ' +
    'dabei dafür davon daran darauf jemand niemand nichts alles allen viele vielen wenig weniger keine keinen keiner öfter wieder jetzt ' +
    'heute morgen später lange länger schnell richtig richtige vielleicht trotzdem außer bevor während nämlich sondern obwohl stadt jahre jahren').split(' '));
  const kern = t => new Set(t.toLowerCase().split(/[^\p{L}]+/u).filter(w => [...w].length >= 5 && !fuell.has(w)).map(w => [...w].slice(0, 6).join('')));
  const klingtNach = (text, bisher) => {
    const eigene = kern(text);
    if (!eigene.size) return false;
    return bisher.some(s => { for (const w of kern(s)) if (eigene.has(w)) return true; return false; });
  };
  return { klingtNach };
})();

// ---------- Vornamen ----------

function namensSchluessel(name, umlauteAufloesen) {
  let s = name.toLowerCase();
  if (umlauteAufloesen) s = s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');
  s = s.replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/đ/g, 'd').replace(/ı/g, 'i').replace(/æ/g, 'ae');
  s = s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ph/g, 'f').replace(/th/g, 't').replace(/y/g, 'i');
  const z = [...s].filter(c => c >= 'a' && c <= 'z');
  return z.map((c, i) => c === 'c' ? (i + 1 < z.length ? ('aoulrk'.includes(z[i + 1]) ? 'k' : 'c') : 'k') : c).join('');
}
function namenLaden() {
  NAMEN = new Map();
  for (const zeile of D.vornamen.split('\n')) {
    const f = zeile.split('|');
    if (f.length < 3) continue;
    const eintrag = { herkunft: f[1].trim(), bedeutung: f[2].trim(), unsicher: f.length > 3 && f[3].includes('?') };
    for (const schreibweise of f[0].split(',')) for (const a of [true, false]) {
      const k = namensSchluessel(schreibweise.trim(), a);
      if (k && !NAMEN.has(k)) NAMEN.set(k, eintrag);
    }
  }
}
function nameFinden(name) {
  const teile = name.split(/[ -]/).filter(Boolean);
  const versuche = teile.length > 1 ? [name, teile[0]] : [name];
  for (const v of versuche) for (const a of [true, false]) {
    const k = namensSchluessel(v, a);
    if (k && NAMEN.has(k)) return NAMEN.get(k);
  }
  return null;
}
function nameAnzeige(eingabe) {
  let s = String(eingabe || '').replace(/[{}]/g, '').replace(/\n/g, ' ').trim();
  if ([...s].length > 24) s = [...s].slice(0, 24).join('').trim();
  if (s === s.toLowerCase()) s = ersterGross(s);
  return s;
}
function sprachformen(herkunft) {
  const erstes = (herkunft.split(',')[0] || '').trim();
  if (!erstes || erstes.includes(' ') || !erstes.endsWith('isch')) return null;
  const klein = erstes.toLowerCase();
  const gross = klein.split('-').map(ersterGross).join('-');
  return { nennform: gross, dativ: gross + 'en', stark: klein + 'er', schwach: klein + 'e' };
}
function herkunftsstadt(herkunft) {
  const i = herkunft.indexOf('Stadt ');
  if (i < 0) return null;
  const m = herkunft.slice(i + 6).match(/^\p{L}+/u);
  return m ? m[0] : null;
}

// ---------- Formen und Suche ----------

const alleFormen = () => D.formen;
const formFinden = id => D.formen.find(f => f.id === id) || (id === D.unklar.id ? D.unklar : null);
const freieForm = wort => ({ id: 'frei', name: wort, mitArtikel: '„' + wort + '“', emoji: '✨', kategorie: 'unklar', bedeutungen: [], kinderBedeutung: '', jugendBedeutungen: [] });

const FUELL = new Set(('sieht aus wie ein eine einen einem einer der die das den dem so mit und oder irgendwie vielleicht bisschen etwas mein meine ist ' +
  'es ich glaube denke fast eher halt nen ne auf im in von').split(' '));
const normalisieren = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '');
const suchWoerter = s => normalisieren(s).split(/[^\p{L}]+/u).filter(Boolean);
function treffer(eingabe) {
  const such = suchWoerter(eingabe).filter(w => !FUELL.has(w));
  if (!such.length) return [];
  const bewertet = [];
  for (const form of [...D.formen, D.unklar]) {
    const begriffe = [form.name, ...(D.begriffe[form.id] || [])].flatMap(suchWoerter);
    const eigen = normalisieren(form.name);
    let punkte = 0;
    for (const w of such) {
      let beste = 0;
      for (const b of begriffe) {
        if (w === b) beste = Math.max(beste, b === eigen ? 4 : 3);
        else if (w.length >= 3 && b.startsWith(w)) beste = Math.max(beste, 2);
        else if (b.length >= 4 && w.includes(b)) beste = Math.max(beste, 2);
        else if (w.length >= 4 && b.includes(w)) beste = Math.max(beste, 1);
      }
      punkte += beste;
    }
    if (punkte > 0) bewertet.push({ form, punkte });
  }
  return bewertet.sort((a, b) => a.punkte !== b.punkte ? b.punkte - a.punkte : a.form.name.localeCompare(b.form.name, 'de')).map(x => x.form);
}

// ---------- Orte ----------

const alleOrte = () => [...D.orte.staedte, ...D.orte.weitere, ...D.orte.chile, ...D.orte.laender, D.anderswo];
const ortFinden = id => alleOrte().find(o => o.id === id) || D.anderswo;
const inOrt = o => o.lokativ || 'in ' + o.name;
const ortName = o => o.id === 'anderswo' ? 'Außerhalb Deutschlands' : o.name;
const fusszeile = o => o.id === 'anderswo' ? 'Bleigießen-Orakel' : 'Gegossen ' + inOrt(o) + ' · Bleigießen-Orakel';
const ortsbilder = id => [...(D.bilder[id] || D.bilder.anderswo || []), ...((D.region[id] && D.bilder[D.region[id]]) || [])];

// ---------- Orakel ----------

let bisher = [];

function werte(ort, jahr, stufe) {
  const w = { jahr: String(jahr), inOrt: inOrt(ort), wahrzeichen: ort.wahrzeichen, verkehr: ort.verkehr, ausflug: ort.ausflug, eigenheit: ort.eigenheit };
  if (!ort.genussMitAlkohol || stufe === 'erwachsen') w.genuss = ort.genuss;
  if (ort.dauerprojekt) w.dauerprojekt = ort.dauerprojekt;
  return w;
}
function einsetzen(vorlage, w) {
  let s = vorlage;
  for (const [k, v] of Object.entries(w)) s = s.split('{' + k + '}').join(v);
  return s.includes('{') ? null : s;
}
function ohneEcho(topf, vorlagen, w) {
  if (!bisher.length) return vorlagen;
  const ohne = vorlagen.filter(v => { const g = einsetzen(v, w); return g !== null && !Echo.klingtNach(g, bisher); });
  if (!ohne.length) return vorlagen;
  const frisch = Sitzung.freie(topf, ohne);
  return frisch.length ? frisch : ohne;
}
function zieh(topf, vorlagen, w) {
  const fuellbar = vorlagen.filter(v => einsetzen(v, w) !== null);
  const wahl = Sitzung.zieh(topf, ohneEcho(topf, fuellbar, w));
  return wahl === null ? null : einsetzen(wahl, w);
}
function geeignet(liste, w, stufe) {
  return liste.filter(v => { const g = einsetzen(v, w); return g !== null && passt(g, stufe); });
}

function namenssatz(name, w) {
  const T = D.deutung;
  if (!name) return zieh('name-ohne', T.ohneName, w);
  const h = nameFinden(name);
  if (!h) return zieh('name-unbekannt', T.nameUnbekannt, w);
  w.gloss = (h.unsicher ? 'vermutlich ' : '') + '‚' + h.bedeutung + '‘';
  const stadt = herkunftsstadt(h.herkunft);
  if (stadt) {
    w.stadt = stadt;
    const s = zieh('name-stadt', T.nameMitStadt, w);
    if (s) return s;
  }
  const sp = sprachformen(h.herkunft);
  if (sp) {
    Object.assign(w, { sprache: sp.nennform, spracheN: sp.dativ, sprachlicher: sp.stark, sprachliche: sp.schwach });
    return zieh('name-sprache', T.nameMitSprache, w);
  }
  return zieh('name-ohne-sprache', T.nameOhneSprache, w);
}

function nennt(text, form) {
  const name = form.name.toLowerCase(), klein = text.toLowerCase();
  if (name.includes(' ') || name.includes('-')) return klein.includes(name);
  const endungen = [...name].length < 4 ? ['', 's', 'er', 'ern'] : ['', 'e', 'n', 'en', 's', 'er', 'es', 'ern', 'nen'];
  return klein.split(/[^\p{L}]+/u).some(w => w.startsWith(name) && endungen.includes(w.slice(name.length)));
}

function formSatz(form, stufe, w) {
  if (form.id === 'frei') return null;
  const wieKind = stufe === 'kind' || (stufe === 'jugend' && form.kategorie === 'liebe');
  const eigene = wieKind ? [form.kinderBedeutung]
    : (stufe !== 'erwachsen' && form.jugendBedeutungen.length ? form.jugendBedeutungen : form.bedeutungen);
  let passend = eigene.filter(v => v && (() => { const g = einsetzen(v, w); return g !== null && passt(g, stufe); })());
  if (!passend.length && form.kinderBedeutung) {
    const g = einsetzen(form.kinderBedeutung, w);
    if (g !== null && passt(g, stufe)) passend = [form.kinderBedeutung];
  }
  return zieh(`form-${form.id}-${wieKind ? 'kind' : 'gross'}`, passend, w);
}

function altersgruppe(a) { return a < 9 ? 4 : a <= 12 ? 9 : a <= 17 ? 13 : a <= 29 ? 18 : a <= 44 ? 30 : a <= 59 ? 45 : 60; }
function alterssatzVorlagen(alter, stufe, w, form) {
  const alle = geeignet(D.gruppe.alterssaetze[String(altersgruppe(alter))] || [], w, stufe);
  if (!form) return alle;
  const ohne = alle.filter(v => !nennt(einsetzen(v, w) || v, form));
  return ohne.length ? ohne : alle;
}
function alterssatz(alter, stufe, w, form) {
  return zieh('alter-' + altersgruppe(alter), alterssatzVorlagen(alter, stufe, w, form), w);
}

// Wie der Fakt zum Ort in die Deutung kommt (Einschub, „wo“, Vorsatz oder Nachsatz)
const NACHSATZ = ['Und das ', 'Wohlgemerkt ', 'Ausgerechnet '];
const NACHSATZ_VIELE = [...NACHSATZ, 'Mitten ', 'Und zwar ', 'So etwas gibt es nur ', 'Kein Wunder '];
function ortsbildMitWo(bild) {
  for (const a of ['einer Stadt, in der ', 'der Stadt, in der ', 'einem Land, in dem ', 'dem Land, in dem ', 'einem Viertel, in dem ', 'einem Stadtteil, in dem ']) {
    if (bild.startsWith(a)) return 'wo ' + bild.slice(a.length);
  }
  return null;
}
function ortsbildEinbau(bild, inOrtText, nachsatzErlaubt, viele) {
  const mitWo = ortsbildMitWo(bild);
  const eigenerSatz = nachsatzErlaubt && ['einer ', 'der ', 'dem ', 'einem ', 'wo '].some(p => bild.startsWith(p));
  const anfaenge = viele ? NACHSATZ_VIELE : NACHSATZ;
  const arten = viele ? ['einschub', 'wo', 'vorsatz', ...anfaenge] : ['einschub', 'wo', 'nachsatz'];
  let art = Sitzung.zieh(viele ? 'ortsbild-einbau-viele' : 'ortsbild-einbau', arten) || 'einschub';
  if (art === 'wo' && !mitWo) art = eigenerSatz ? 'nachsatz' : 'einschub';
  if (art === 'vorsatz' && bild.startsWith('wo ')) art = 'nachsatz';
  if (art !== 'einschub' && art !== 'wo' && !eigenerSatz) art = mitWo ? 'wo' : 'einschub';
  if ((art === 'einschub' || art === 'wo') && [...bild].length > 85 && eigenerSatz) art = 'nachsatz';
  if (art === 'einschub') return { inOrtBild: inOrtText + ', ' + bild + ',' };
  if (art === 'wo' && mitWo) return { inOrtBild: inOrtText + ', ' + mitWo + ',' };
  const punkt = bild.endsWith('.‘') ? '' : '.';
  if (art === 'vorsatz') return { inOrtBild: inOrtText, vorsatz: 'Das Ganze spielt in ' + bild + punkt };
  const anfang = anfaenge.includes(art) ? art : (Sitzung.zieh('ortsbild-nachsatz', anfaenge) || 'Und das ');
  const ort = bild.startsWith('wo ') ? 'dort, ' + bild : 'in ' + bild;
  return { inOrtBild: inOrtText, nachsatz: anfang + ort + punkt };
}

function ausblick(form, alter, stufe, w) {
  const T = D.deutung;
  const kat = form.id === 'frei' ? 'unklar' : form.kategorie;
  let vorlagen, allgemein = [];
  if (stufe === 'kind') { vorlagen = T.ausblickKind[kat] || []; allgemein = T.ausblickKindAllgemein; }
  else if (stufe === 'jugend') { vorlagen = T.ausblick[kat] || []; allgemein = T.ausblickJugend; }
  else {
    vorlagen = T.ausblick[kat] || [];
    if (alter != null) allgemein = alter < 30 ? T.ausblickJung : alter < 60 ? T.ausblickMitte : T.ausblickReif;
  }
  const topfAllgemein = 'ausblick-allgemein-' + stufe;
  const pk = geeignet(vorlagen, w, stufe), pa = geeignet(allgemein, w, stufe);
  const kandidaten = [...pk, ...(pk.length ? Sitzung.freie(topfAllgemein, pa) : pa)];
  const topf = `ausblick-${stufe}-${kat}`;
  const wahl = Sitzung.zieh(topf, ohneEcho(topf, kandidaten, w));
  if (wahl === null) return null;
  if (pa.includes(wahl)) Sitzung.zieh(topfAllgemein, [wahl]);
  return einsetzen(wahl, w);
}

function deuten(form, ort, roh, alter, stern, jahr) {
  const stufe = stufeAus(alter);
  const name = nameAnzeige(roh);
  const w = werte(ort, jahr, stufe);
  w.form = form.mitArtikel;
  w.Form = ersterGross(form.mitArtikel);
  if (name) w.name = name;
  const bilder = ortsbilder(ort.id).filter(b => passt(b, stufe));
  const ohneForm = bilder.filter(b => !nennt(b, form));
  // Sind alle Fakten des Orts verbraucht, kommt keiner mehr statt einer Wiederholung.
  const bild = Sitzung.ziehEinmalig('ortsbild-' + ort.id, ohneForm.length ? ohneForm : bilder);
  w.inOrtBild = bild ? inOrt(ort) + ', ' + bild + ',' : inOrt(ort);
  w.InOrtBild = ersterGross(w.inOrtBild);

  const saetze = [];
  bisher = [];
  try {
    const n = namenssatz(name, w);
    if (n) saetze.push(n);
    bisher = [...saetze];

    const fd = formSatz(form, stufe, w);
    const schonGenannt = fd ? nennt(fd, form) : false;
    const giessVorlagen = schonGenannt ? D.deutung.giessenOhneForm : D.deutung.giessen;
    let nachsatz = null;
    if (bild) {
      const e = ortsbildEinbau(bild, inOrt(ort), true, ort.id === 'berlin');
      w.inOrtBild = e.inOrtBild;
      w.InOrtBild = ersterGross(e.inOrtBild);
      nachsatz = e.nachsatz || null;
      if (e.vorsatz) saetze.push(e.vorsatz);
    }
    bisher = [...saetze, fd || ''];
    let giessWahl = giessVorlagen;
    if (nachsatz) {
      const doppelt = nachsatz.startsWith('Ausgerechnet');
      const passend = giessVorlagen.filter(v => !v.endsWith('?') && !(doppelt && v.toLowerCase().includes('ausgerechnet')));
      if (passend.length) giessWahl = passend;
    }
    const g = zieh(schonGenannt ? 'giessen-ohne-form' : 'giessen', giessWahl, w);
    if (g) {
      saetze.push(g + (g.endsWith('?') || g.endsWith('.') ? '' : '.'));
      if (nachsatz) saetze.push(nachsatz);
    }
    if (fd) saetze.push(fd);
    bisher = [...saetze];

    if (stern) {
      const topf = stufe === 'kind' ? D.sternKind[stern] : D.stern[stern];
      const s = zieh(`stern-${stern}-${stufe === 'kind' ? 'kind' : 'gross'}`, topf || [], w);
      if (s) saetze.push(s);
    }
    bisher = [...saetze];
    let schluss = null;
    if (alter != null) {
      w.alter = String(alter);
      // Sind die Alterssätze dieser Gruppe verbraucht, kommt erst sechsmal der Ausblick, dann beginnen sie von vorn.
      const gruppe = altersgruppe(alter);
      const topfPause = `alterpause-${gruppe}-`;
      const pause = Sitzung.freie(topfPause, ['1', '2', '3', '4', '5', '6']);
      const frische = Sitzung.freie('alter-' + gruppe, alterssatzVorlagen(alter, stufe, w, form));
      const a = !frische.length && pause.length ? ausblick(form, alter, stufe, w) : null;
      if (a) { Sitzung.zieh(topfPause, pause); schluss = a; }
      else {
        if (!frische.length) Sitzung.vergiss(topfPause);
        schluss = alterssatz(alter, stufe, w, form);
      }
    }
    const s = schluss || ausblick(form, alter, stufe, w);
    if (s) saetze.push(s);
  } finally { bisher = []; }
  return satzanfaengeGross(saetze.join(' '));
}

function formenliste(formen) {
  const schluessel = [], anzahl = {}, muster = {};
  for (const f of formen) {
    const k = f.id === 'frei' ? 'frei:' + f.name.toLowerCase() : f.id;
    if (anzahl[k] === undefined) { schluessel.push(k); muster[k] = f; anzahl[k] = 0; }
    anzahl[k]++;
  }
  const sortiert = schluessel.map((k, i) => ({ k, i })).sort((a, b) => anzahl[a.k] !== anzahl[b.k] ? anzahl[b.k] - anzahl[a.k] : a.i - b.i).map(x => x.k);
  const teile = [];
  for (const k of sortiert.slice(0, 4)) {
    const f = muster[k], n = anzahl[k];
    if (n === 1) teile.push(f.mitArtikel);
    else if (f.id !== 'frei' && D.mehrzahl[f.id]) teile.push(`${zahlwort(n)} ${D.mehrzahl[f.id]}`);
    else teile.push(`${zahlwort(n)}mal ${f.id === 'frei' ? f.mitArtikel : f.name}`);
  }
  const rest = sortiert.length - teile.length;
  if (rest === 1) teile.push('eine weitere Form');
  else if (rest > 1) teile.push(`${zahlwort(rest)} weitere Formen`);
  return aufzaehlen(teile);
}

function altersmischung(alterListe, jahr) {
  const bekannt = alterListe.filter(a => a != null);
  if (bekannt.length < 2 || bekannt.length * 2 < alterListe.length) return null;
  const juengste = Math.min(...bekannt), aelteste = Math.max(...bekannt), spanne = aelteste - juengste;
  const w = { jahr: String(jahr), spanne: String(spanne) };
  const satz = art => zieh('gruppe-alter-' + art, D.gruppe.altersmischung[art] || [], w);
  if (bekannt.length !== alterListe.length) return spanne >= 15 ? satz('mindestens') : null;
  const anzahl = bekannt.length;
  const kinder = bekannt.filter(a => a < 13).length, erwachsene = bekannt.filter(a => a >= 18).length;
  if (kinder > 0 && erwachsene > 0 && spanne >= 1) {
    const grosse = anzahl - kinder;
    w.kinder = kinder === 1 ? 'ein Kind' : zahlwort(kinder) + ' Kinder';
    w.kinderGiessen = kinder === 1 ? 'ein Kind gießt' : zahlwort(kinder) + ' Kinder gießen';
    w.grosse = grosse === 1 ? 'eine große Person' : zahlwort(grosse) + ' Große';
    return satz('kinder');
  }
  if (spanne >= 30) {
    w.generationen = zahlwort(Math.max(new Set(bekannt.map(a => Math.floor(a / 25))).size, 2));
    return satz('generationen');
  }
  if (spanne <= 5) {
    const jz = { 2: 'Zwanzigern', 3: 'Dreißigern', 4: 'Vierzigern', 5: 'Fünfzigern', 6: 'Sechzigern', 7: 'Siebzigern', 8: 'Achtzigern' };
    const j = Math.floor(juengste / 10);
    if (j === Math.floor(aelteste / 10) && jz[j] && Math.random() < 0.5) { w.jahrzehnt = jz[j]; return satz('jahrzehnt'); }
    w.liegen = spanne === 0 ? 'liegt kein einziges Jahr' : spanne === 1 ? 'liegt gerade mal ein Jahr' : `liegen gerade mal ${spanne} Jahre`;
    return satz('gleichalt');
  }
  if (anzahl >= 3) {
    const phasen = [[18, 29, 'unter 30'], [30, 44, 'zwischen 30 und 44'], [45, 59, 'zwischen 45 und 59'], [60, 130, 'über 60']];
    for (const [von, bis, text] of phasen) {
      const drin = bekannt.filter(a => a >= von && a <= bis).length;
      if (drin * 2 > anzahl && drin < anzahl) {
        const rest = anzahl - drin;
        w.phase = text;
        w.rest = rest === 1 ? 'nur eine Person tanzt' : 'nur ' + zahlwort(rest) + ' tanzen';
        return satz('mehrheit');
      }
    }
  }
  return satz('spanne');
}

function gruppenSchluss(formen) {
  const z = {};
  for (const f of formen) { const k = f.id === 'frei' ? 'unklar' : f.kategorie; z[k] = (z[k] || 0) + 1; }
  const s = Object.entries(z).sort((a, b) => b[1] - a[1]);
  if (s.length && s[0][1] >= 2 && (s.length === 1 || s[1][1] < s[0][1]) && D.gruppe.gruppeSchluss[s[0][0]]) {
    return ['gruppe-schluss-' + s[0][0], D.gruppe.gruppeSchluss[s[0][0]]];
  }
  const schl = formen.map(f => f.id === 'frei' ? 'frei:' + f.name.toLowerCase() : f.id);
  if (new Set(schl).size === schl.length) return ['gruppe-schluss-verschieden', D.gruppe.gruppeSchlussVerschieden];
  return ['gruppe-schluss-gemischt', D.gruppe.gruppeSchlussGemischt];
}

function gruppenorakel(runde, ort, jahr) {
  if (!runde.length) return '';
  const mitKind = runde.some(p => (p.alter ?? 99) < 13);
  const alleErwachsen = runde.every(p => (p.alter ?? 0) >= 18);
  const w = werte(ort, jahr, mitKind ? 'kind' : alleErwachsen ? 'erwachsen' : 'unbekannt');
  w.formen = formenliste(runde.map(p => p.form));
  const teile = [];
  bisher = [];
  try {
    const s1 = zieh('gruppe-start', D.gruppe.gruppeStart, w);
    if (s1) teile.push(s1);
    bisher = [...teile];
    const lokal = (D.anker.lokal[ort.id] || []).filter(a => !a.ab18 || alleErwachsen).map(a => a.gruppe);
    const allgemein = D.anker.allgemein.map(a => a.gruppe);
    const topf = 'gruppe-anker-' + ort.id;
    const freie = Sitzung.freie(topf, lokal);
    const s2 = zieh(topf, freie.length ? freie : [...lokal, ...allgemein], w);
    if (s2) teile.push(s2);
    bisher = [...teile];
    const s3 = altersmischung(runde.map(p => p.alter ?? null), jahr);
    if (s3) teile.push(s3);
    bisher = [...teile];
    const [t4, v4] = gruppenSchluss(runde.map(p => p.form));
    const s4 = zieh(t4, v4, w);
    if (s4) teile.push(s4);
  } finally { bisher = []; }
  return satzanfaengeGross(teile.join(' '));
}

function spruchZiehen(kind) {
  const topf = kind ? D.sprueche.kind : D.sprueche.erwachsen;
  const gezeigt = new Set(speicher.get('gussorakel-sprueche', []));
  let frei = topf.filter(s => !gezeigt.has(s));
  if (!frei.length) { topf.forEach(s => gezeigt.delete(s)); frei = topf; }
  const wahl = zufall(frei);
  gezeigt.add(wahl);
  speicher.set('gussorakel-sprueche', [...gezeigt]);
  return wahl;
}

// ---------- Zustand ----------

const neuerSpieler = () => ({ name: '', alter: '', stern: '' });
const START = () => ({ schritt: 'start', ortID: speicher.get('gussorakel-ort', 'berlin'), rundenart: speicher.get('gussorakel-rundenart', 'familie'), lex: null, raten: null, anzahl: 3, modus: 'runde', spieler: [], index: 0, gruppe: null, rad: null });
let S = START();
const alterZahl = t => { const n = parseInt(String(t).trim(), 10); return n >= 1 && n <= 120 ? n : null; };
const gegossen = () => S.spieler.filter(p => p.form);
const sichern = () => speicher.set('gussorakel-runde', S);

// ---------- Bausteine der Anzeige ----------

const zeileKnopf = (aktion, icon, titel, unter, haupt = false) =>
  `<button class="zeile${haupt ? ' haupt-zeile' : ''}" data-aktion="${aktion}"><span class="kreis">${symbol(icon, 24)}</span><span class="text"><b>${titel}</b><small>${unter}</small></span>${CHEVRON}</button>`;
const hauptknopf = (aktion, icon, t) => `<button class="haupt" data-aktion="${aktion}">${symbol(icon, 20, 'currentColor', 1.9)}<span>${t}</span></button>`;
const nebenknopf = (aktion, icon, t) => `<button class="neben" data-aktion="${aktion}">${symbol(icon, 18, 'currentColor', 1.9)}<span>${t}</span></button>`;
const kachel = f => `<button class="kachel" data-aktion="form" data-id="${esc(f.id)}"><span class="funkeln" aria-hidden="true"></span>${formBild(f, 32)}<span>${esc(f.name)}</span></button>`;
function leiste(titel, rechts = '') {
  return `<div class="leiste"><button class="pille" data-aktion="beenden">Beenden</button><span class="titel">${titel}</span><span class="rechts">${rechts}</span></div>`;
}
const personZaehler = () => S.modus === 'runde' && S.spieler.length > 1 ? `${S.index + 1} von ${S.spieler.length}` : '';
function heldbild(icon) {
  return `<div class="heldbild" aria-hidden="true">${STERNE}${symbol(icon, 60, 'var(--petrol)', 1.4)}</div>`;
}
function ortWahl() {
  const gruppe = (titel, liste) => `<optgroup label="${esc(titel)}">` + liste.map(o => `<option value="${esc(o.id)}"${o.id === S.ortID ? ' selected' : ''}>${esc(o.name)}</option>`).join('') + '</optgroup>';
  return `<label class="karte ortzeile">${symbol('ort', 22, 'var(--petrol)')}<span class="text"><small>Wo wird gegossen?</small>
    <select id="ort" aria-label="Wo wird gegossen?">${gruppe('Großstädte', D.orte.staedte)}${gruppe('Weitere Orte', D.orte.weitere)}${gruppe('Andere Stadt? Dann dein Bundesland', D.orte.laender)}${gruppe('Chile', D.orte.chile)}<option value="anderswo"${S.ortID === 'anderswo' ? ' selected' : ''}>Außerhalb Deutschlands</option></select></span>${CHEVRON}</label>`;
}

// ---------- Wer gießt mit? (Familie & Kollegen / Gute Freunde) ----------

function rundenartWahl() {
  const k = (id, t) => `<button class="segment${S.rundenart === id ? ' aktiv' : ''}" data-aktion="rundenart" data-id="${id}" aria-pressed="${S.rundenart === id}">${t}</button>`;
  return `<div class="karte rundenart"><small>Wer gießt mit?</small><div class="segmente" role="group" aria-label="Wer gießt mit?">${k('familie', 'Familie &amp; Kollegen')}${k('freunde', 'Gute Freunde')}</div></div>`;
}
const ratespielMoeglich = p => S.modus === 'runde' && S.rundenart !== 'freunde' && !!nameAnzeige(p.name);

// ---------- Ratespiel „Wer war das?“ ----------

const LUECKENFUELLER = ['Das Orakel selbst', 'Der Nachbar von gegenüber', 'Die Katze', 'Der Weihnachtsmann', 'Tante Erna',
  'Der Hund der Familie', 'Das Bleigießen-Set vom letzten Jahr', 'Die Wunderkerze'];

function rateKarten() {
  const namen = S.spieler.map(p => nameAnzeige(p.name)).filter(Boolean);
  const karten = [];
  for (const p of S.spieler) {
    const name = nameAnzeige(p.name), text = (p.geheimnis || '').trim();
    if (!name || !text) continue;
    const andere = [...new Set(mischen(namen).filter(n => n !== name))].slice(0, 2);
    const optionen = [name, ...andere];
    for (const f of mischen(LUECKENFUELLER)) { if (optionen.length >= 3) break; if (!optionen.includes(f)) optionen.push(f); }
    karten.push({ name, geheimnis: text, optionen: mischen(optionen) });
  }
  return mischen(karten);
}

function bonusAngebot(p) {
  if (!ratespielMoeglich(p)) return '';
  if (p.geheimnisEntschieden) return p.geheimnis ? `<div class="karte hinweis">${symbol('schloss', 18, 'var(--petrol)')}<span>Danke! Deine Antwort ist versteckt.</span></div>` : '';
  const name = nameAnzeige(p.name);
  return `<div class="karte bonus"><div class="bonuskopf">${symbol('funkeln', 20, 'var(--koralle)', 1.9)}<b>Bonus: eine geheime Frage</b></div>
    <p>${esc(name)}, dauert nur einen Moment. Deine Antwort sieht erst mal niemand.</p>
    <div class="reihe">${nebenknopf('geheimnis', 'stift', 'Mitmachen')}${nebenknopf('geheimnis-nein', 'ueberspringen', 'Überspringen')}</div></div>`;
}

function ansichtGeheimnis() {
  const p = S.spieler[S.index];
  const name = nameAnzeige(p.name);
  return `<div class="leiste"><button class="pille" data-aktion="geheimnis-zurueck">Abbrechen</button><span class="titel">Bonusfrage</span><span class="rechts"></span></div>
    ${heldbild('frageBlase')}
    <h2 class="mitte">Was weiß hier niemand über dich?</h2>
    <p class="mitte">${name ? esc(name) + ', ein' : 'Ein'} Satz reicht. Später raten die anderen, von wem er ist.</p>
    <form class="personform" data-form="geheimnis">
      <label class="feldzeile"><span>Deine Antwort</span><input name="antwort" type="text" autocomplete="off" maxlength="140" placeholder="Zum Beispiel: Ich kann jonglieren"></label>
      ${hauptknopf('geheimnis-fertig', 'haken', 'Fertig')}
      <div class="karte hinweis">${symbol('schloss', 18, 'var(--petrol)')}<span>Nach „Fertig“ verschwindet deine Antwort vom Bildschirm. Sie bleibt nur bis zum Ende der Runde in diesem Browser.</span></div>
    </form>`;
}

function ratenEinstieg() {
  if (S.rundenart === 'freunde' || !rateKarten().length) return '';
  return `<button class="zeile" data-aktion="raten">${'<span class="kreis">' + symbol('frageBlase', 24) + '</span>'}<span class="text"><b>Bonus: Wer war das?</b><small>Ratet, wer was über sich verraten hat</small></span>${CHEVRON}</button>`;
}

function ansichtRaten() {
  const r = S.raten;
  const kopf = `<div class="leiste"><button class="pille" data-aktion="raten-schliessen">Schließen</button><span class="titel">Wer war das?</span><span class="rechts">${r.phase === 'karte' ? `${r.pos + 1} von ${r.karten.length}` : ''}</span></div>`;
  if (r.phase === 'einleitung') return `${kopf}${heldbild('frageBlase')}
    <h2 class="mitte">Was niemand über euch weiß</h2>
    <p class="mitte">Einer liest vor, alle raten gemeinsam. Tippt auf den Namen, auf den ihr euch einigt.</p>
    <div class="fuellen"></div>${hauptknopf('raten-los', 'start', 'Los geht’s')}`;
  if (r.phase === 'ende') return `${kopf}${heldbild('funkeln')}
    <h2 class="mitte">${r.treffer} von ${r.karten.length} richtig geraten</h2>
    <p class="mitte">Jetzt wisst ihr mehr übereinander. Frohes neues Jahr!</p>
    <div class="fuellen"></div>${hauptknopf('raten-schliessen', 'haken', 'Bonusspiel beenden')}`;
  const k = r.karten[r.pos];
  const optionen = k.optionen.map((o, i) => {
    const kl = r.tipp == null ? '' : (o === k.name ? ' richtig' : (o === r.tipp ? ' falsch' : ' blass'));
    return `<button class="option${kl}" data-aktion="raten-tipp" data-id="${i}"${r.tipp != null ? ' disabled' : ''}>${esc(o)}</button>`;
  }).join('');
  return `${kopf}
    <div class="karte geheimnis"><small>Was hier niemand weiß</small><p>„${esc(k.geheimnis)}“</p></div>
    <div class="optionen">${optionen}</div>
    ${r.tipp != null ? `<h2 class="mitte">${r.tipp === k.name ? 'Richtig!' : 'Daneben!'} Das war ${esc(k.name)}.</h2>
      <div class="fuellen"></div>${hauptknopf('raten-weiter', 'weiter', r.pos + 1 < r.karten.length ? 'Nächste Antwort' : 'Fertig')}` : '<div class="fuellen"></div>'}`;
}

// ---------- Formen-Lexikon ----------

const lexNorm = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

function ansichtLexikon() {
  const l = S.lex;
  const chip = (id, t) => `<button class="chip${l.kategorie === id ? ' aktiv' : ''}" data-aktion="lex-kat" data-id="${id}">${t}</button>`;
  const kats = KATEGORIEN.filter(([k]) => D.formen.some(f => f.kategorie === k));
  return `<div class="leiste"><button class="pille" data-aktion="neu">Zurück</button><span class="titel">Formen-Lexikon</span><span class="rechts"></span></div>
    <small class="radkopf">Alle Formen und ihre Bedeutung</small>
    <label class="suche"><span class="unsichtbar">Form suchen</span><input id="lexsuche" type="search" placeholder="Form suchen, z. B. Drache" autocomplete="off" value="${esc(l.suche)}"></label>
    <div class="chips">${chip('', 'Alle')}${kats.map(([k, t]) => chip(k, t)).join('')}</div>
    <div id="lexliste"></div>`;
}

function lexikonListe() {
  const ziel = $('#lexliste');
  if (!ziel) return;
  const l = S.lex;
  const gesucht = l.suche.trim();
  const passtKat = f => !l.kategorie || f.kategorie === l.kategorie;
  const lk = f => `<button class="kachel" data-aktion="lex-form" data-id="${esc(f.id)}"><span class="funkeln" aria-hidden="true"></span>${formBild(f, 32)}<span>${esc(f.name)}</span></button>`;
  if (gesucht) {
    const t = treffer(gesucht).filter(f => f.id !== 'frei' && passtKat(f));
    ziel.innerHTML = t.length ? `<div class="raster">${t.map(lk).join('')}</div>`
      : '<p class="karte hinweis">Diese Form kennt das Gießbuch nicht. Beim Gießen deutet das Orakel trotzdem jedes Wort.</p>';
    return;
  }
  const formen = D.formen.filter(passtKat).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const gruppen = [];
  for (const f of formen) {
    const b = lexNorm(f.name[0]);
    if (gruppen.length && gruppen[gruppen.length - 1][0] === b) gruppen[gruppen.length - 1][1].push(f); else gruppen.push([b, [f]]);
  }
  ziel.innerHTML = gruppen.map(([b, fs]) => `<h3 class="abschnitt">${b}</h3><div class="raster">${fs.map(lk).join('')}</div>`).join('');
}

function verwandteFormen(form) {
  const gleich = D.formen.filter(f => f.id !== form.id && f.kategorie === form.kategorie);
  // Fest je Form, damit die Auswahl beim Wiederkommen gleich bleibt.
  const h = id => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return gleich.sort((a, b) => (h(a.id + form.id) - h(b.id + form.id))).slice(0, 8);
}

function ansichtLexikonForm() {
  const f = formFinden(S.lex.form);
  const jahr = String(zieljahr());
  const mitJahr = t => esc(t.split('{jahr}').join(jahr));
  const kat = (KATEGORIEN.find(([k]) => k === f.kategorie) || [, ''])[1];
  const satz = t => `<li>${symbol('funkeln', 15, 'var(--koralle)', 1.9)}<span>${mitJahr(t)}</span></li>`;
  return `<div class="leiste"><button class="pille" data-aktion="lexikon-zurueck">Zurück</button><span class="titel">${esc(f.name)}</span><span class="rechts"></span></div>
    <div class="logo-held lexbild" aria-hidden="true">${STERNE}<span class="lexkreis">${formBild(f, 100)}</span></div>
    <h2 class="mitte">${esc(f.name)}</h2>
    <div class="pillen mitte"><span class="marke">${esc(kat)}</span>${D.beliebt.includes(f.id) ? '<span class="marke koralle">Oft gegossen</span>' : ''}</div>
    <div class="karte lexsaetze"><small class="radkopf">Was das Orakel sagt</small>
      ${f.bedeutungen.length ? `<h3>Für Erwachsene</h3><ul>${f.bedeutungen.map(satz).join('')}</ul>` : ''}
      ${f.kinderBedeutung ? `<h3 class="kinder">Für Kinder</h3><ul>${satz(f.kinderBedeutung)}</ul>` : ''}
    </div>
    <small class="radkopf">Auch interessant</small>
    <div class="verwandte">${verwandteFormen(f).map(v => `<button class="kachel" data-aktion="lex-form" data-id="${esc(v.id)}">${formBild(v, 26)}<span>${esc(v.name)}</span></button>`).join('')}</div>
    <p class="klein mitte">Die ganze Deutung mit Spruch gibt es erst nach dem Guss.</p>`;
}

// ---------- Ansichten ----------

function ansichtStart() {
  return `
    <div class="logo-held" aria-hidden="true">${STERNE}<img src="logo.png" alt="" width="90" height="90"></div>
    <h2 class="mitte">Wer gießt heute?</h2>
    ${ortWahl()}
    ${rundenartWahl()}
    ${zeileKnopf('runde', 'gruppe', 'Gießrunde starten', 'Ein Handy für alle, am Ende das Gruppenorakel', true)}
    ${zeileKnopf('allein', 'funkeln', 'Allein gießen', 'Form eintippen, Deutung lesen')}
    ${zeileKnopf('lexikon', 'raster', 'Formen-Lexikon', 'Alle Formen und ihre Bedeutung')}
    <p class="klein mitte">Nur zum Spaß: Das Orakel sagt nichts vorher, es macht Silvester lustiger.</p>`;
}

function ansichtRunde() {
  return `${leiste('Gießrunde')}
    ${heldbild('handyFunken')}
    <h2 class="mitte">Ein Handy für alle</h2>
    <p class="mitte">Das Handy wandert reihum: Vornamen eintippen, gießen, Form eingeben, Deutung lesen, weiterreichen. Am Ende gibt es das Gruppenorakel.</p>
    ${ortWahl()}
    <div class="karte zaehler"><span class="text"><small>Wie viele gießen mit?</small><b>${S.anzahl} Personen</b></span>
      <span class="stepper"><button data-aktion="weniger" aria-label="Eine Person weniger"${S.anzahl <= 2 ? ' disabled' : ''}>−</button><i></i><button data-aktion="mehr" aria-label="Eine Person mehr"${S.anzahl >= 15 ? ' disabled' : ''}>+</button></span></div>
    <div class="karte hinweis">${symbol('schloss', 18, 'var(--petrol)')}<span>Namen und Alter bleiben in diesem Browser. Nichts davon wird gesendet.</span></div>
    <div class="fuellen"></div>
    ${hauptknopf('runde-los', 'start', 'Runde starten')}`;
}

function ansichtPerson() {
  const p = S.spieler[S.index];
  const titel = S.modus === 'runde' ? 'Gießrunde' : 'Allein gießen';
  return `${leiste(titel, personZaehler())}
    ${heldbild('personPlus')}
    <h2 class="mitte">${S.modus === 'runde' ? (S.index === 0 ? 'Wer fängt an?' : 'Wer ist als Nächstes dran?') : 'Wer gießt?'}</h2>
    <form class="personform" data-form="person">
      <label class="feldzeile"><span>Vorname</span><input name="name" type="text" autocomplete="off" maxlength="24" value="${esc(p.name)}" placeholder="zum Beispiel Anna"></label>
      <div class="zwei">
        <label class="feldzeile"><span>Alter <small>(freiwillig)</small></span><input name="alter" type="text" inputmode="numeric" maxlength="3" value="${esc(p.alter)}" placeholder="–"></label>
        <label class="feldzeile"><span>Sternzeichen <small>(freiwillig)</small></span><select name="stern"><option value="">Keins</option>${STERNZEICHEN.map(([id, n, z]) => `<option value="${id}"${p.stern === id ? ' selected' : ''}>${n} (${z})</option>`).join('')}</select></label>
      </div>
      <p class="klein">Mit Alter wird die Deutung persönlicher. Unter 13 bleibt alles kindgerecht.</p>
      <div class="fuellen"></div>
      ${hauptknopf('person-weiter', 'weiter', S.rad ? 'Rad drehen' : 'Weiter zum Gießen')}
    </form>`;
}

function ansichtForm() {
  const p = S.spieler[S.index];
  const name = nameAnzeige(p.name);
  return `${leiste(S.modus === 'runde' ? 'Gießrunde' : 'Allein gießen', personZaehler())}
    ${heldbild('frageBlase')}
    <h2 class="mitte">${name ? esc(name) + ', was erkennst du?' : 'Was erkennst du?'}</h2>
    <p class="mitte klein">Wachs oder Zinn schmelzen, ins kalte Wasser gießen, die Figur gegen das Licht halten. Dann eintippen, was du siehst.</p>
    <label class="suche"><span class="unsichtbar">Form</span><input id="formsuche" type="search" placeholder="Form eintippen, z. B. Segelboot" autocomplete="off" enterkeyhint="search"></label>
    <div id="treffer"></div>
    <div class="reihe">${nebenknopf('alle', 'raster', 'Alle Formen')}${nebenknopf('rad', 'walzen', 'Rad drehen')}</div>
    <button class="textknopf" data-aktion="unklar">Ich erkenne nichts – das Orakel entscheidet</button>`;
}

function trefferZeigen(wort) {
  const ziel = $('#treffer');
  if (!ziel) return;
  wort = wort.trim();
  if (!wort) {
    ziel.innerHTML = `<h3 class="abschnitt">Oft gegossen</h3><div class="raster">${D.beliebt.map(formFinden).filter(Boolean).map(kachel).join('')}</div>`;
    return;
  }
  const t = treffer(wort);
  const frei = [...wort].length >= 2 && !t.some(f => normalisieren(f.name) === normalisieren(wort));
  let h = t.length ? `<h3 class="abschnitt">Meinst du das?</h3><div class="raster">${t.slice(0, 12).map(kachel).join('')}</div>`
    : '<p class="karte hinweis">Dazu kennt das Orakel keine Form aus dem Gießbuch. Es deutet dein Wort trotzdem – oder du probierst ein anderes.</p>';
  if (frei) h += `<button class="neben breit" data-aktion="frei">${symbol('funkeln', 18, 'currentColor', 1.9)}<span>„${esc(wort)}“ genau so deuten</span></button>`;
  ziel.innerHTML = h;
}

function alleFormenZeigen() {
  const ziel = $('#treffer');
  ziel.innerHTML = KATEGORIEN.map(([k, t]) => {
    const liste = D.formen.filter(f => f.kategorie === k).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    return liste.length ? `<h3 class="abschnitt">${t}</h3><div class="raster">${liste.map(kachel).join('')}</div>` : '';
  }).join('');
}

const RAD_ZEILE = 84;
function ansichtRad() {
  const r = S.rad;
  const ziel = formFinden(r.zielId);
  const alleStehen = r.stehen.every(Boolean);
  const jackpot = alleStehen && !r.knapp;
  const p = S.spieler[S.index];
  const name = p ? nameAnzeige(p.name) : '';
  const kopf = jackpot ? 'Jackpot! Drei gleiche' : (r.knapp && alleStehen ? 'Knapp daneben' : 'Kein Gießset? Kein Problem');
  const titel = jackpot ? 'Es ist ' + ziel.mitArtikel + '!' : (r.knapp && alleStehen ? 'Fast! Das Orakel ziert sich noch'
    : (name ? esc(name) + ', das Orakel zieht deine Form' : 'Das Orakel zieht deine Form'));
  let lauf = 'Ratter, ratter … die Walzen laufen';
  if (r.knapp && alleStehen) lauf = 'Gleich nochmal …';
  else if (r.stehen[0] && r.stehen[1]) lauf = (D.mehrzahl[ziel.id] ? 'Zwei ' + D.mehrzahl[ziel.id] : 'Zweimal ' + ziel.name) + ' … und die dritte Walze?';
  const walzen = r.baender.map((band, i) => `<div class="walze${r.stehen[i] ? ' steht' : ''}"><div class="band" data-walze="${i}" style="transform:translateY(${RAD_ZEILE - (r.stehen[i] || r.fertig ? band.length - 2 : 1) * RAD_ZEILE}px)">${
    band.map((id, j) => `<div class="radzeile${j === band.length - 2 ? ' ziel' : ''}">${formBild(formFinden(id), 52)}</div>`).join('')}</div></div>`).join('');
  return `${leiste('Kein Gießset?', personZaehler())}
    <div class="mitte"><small class="radkopf${jackpot ? ' gold' : ''}">${kopf}</small></div>
    <h2 class="mitte">${esc(titel)}</h2>
    <div class="rad${jackpot ? ' jackpot' : ''}" role="img" aria-label="${jackpot ? 'Jackpot, drei Mal ' + esc(ziel.name) : 'Die Walzen laufen'}">
      ${STERNE}
      <span class="zeiger links"></span><span class="zeiger rechts"></span>
      <div class="automat">${walzen}<span class="rahmen"></span></div>
    </div>
    ${jackpot ? '' : `<div class="ergebnis mitte" aria-live="polite"><b class="rattert">${esc(lauf)}</b></div>`}
    <div class="fuellen"></div>
    ${jackpot ? `${hauptknopf('rad-deutung', 'weiter', 'Zur Deutung')}<div class="reihe">${nebenknopf('rad', 'neu', 'Nochmal')}${nebenknopf('rad-selbst', 'stift', 'Selbst eintippen')}</div>` : ''}`;
}

let radTimer = [];
function radDrehen(beinaheErlaubt = true) {
  radTimer.forEach(clearTimeout); radTimer = [];
  const formen = D.formen.filter(f => f.id !== 'frei');
  const ziel = zufall(formen);
  const andere = formen.filter(f => f.id !== ziel.id);
  const ruhig = wenigBewegung();
  const beinahe = beinaheErlaubt && !ruhig && Math.random() < 1 / 3;
  const daneben = zufall(andere);
  const schritte = [12, 18, 25];
  const baender = schritte.map((n, i) => {
    const endet = (beinahe && i === 2) ? daneben : ziel;
    const pool = formen.filter(f => f.id !== endet.id);
    const band = mischen(pool).slice(0, n + 1);
    if (beinahe && i === 2) band[band.length - 1] = ziel;
    band.push(endet, ...mischen(pool).slice(0, 1));
    return band.map(f => f.id);
  });
  S.rad = { baender, zielId: ziel.id, knapp: beinahe, stehen: [false, false, false], fertig: false };
  S.schritt = 'rad';
  render();
  const dauern = ruhig ? [0, 0, 0] : [1300, 2000, 2800];
  requestAnimationFrame(() => requestAnimationFrame(() => {
    document.querySelectorAll('.band[data-walze]').forEach(el => {
      const i = +el.dataset.walze;
      el.style.transition = dauern[i] ? `transform ${dauern[i]}ms cubic-bezier(.12,.7,.15,1)` : 'none';
      el.style.transform = `translateY(${RAD_ZEILE - (baender[i].length - 2) * RAD_ZEILE}px)`;
    });
  }));
  const r = S.rad;
  dauern.forEach((d, i) => radTimer.push(setTimeout(() => {
    if (S.rad !== r || S.schritt !== 'rad') return;
    r.stehen[i] = true;
    if (r.stehen.every(Boolean) && !r.knapp) r.fertig = true;
    render();
    if (r.stehen.every(Boolean) && r.knapp) radTimer.push(setTimeout(() => { if (S.rad === r && S.schritt === 'rad') radDrehen(false); }, 1100));
  }, d + 60)));
}

function karteDeutung(p) {
  const name = nameAnzeige(p.name);
  return `<article class="orakelkarte">
      <div class="konfetti">${KONFETTI}<span class="mitte-bild">${formBild(p.form, 96)}</span></div>
      <div class="ueber">Dein Orakel für ${zieljahr()}</div>
      <h2>${name ? 'Orakel für ' + esc(name) : 'Dein Orakel'}</h2>
      <p class="zeile-form">${esc(ersterGross(p.form.mitArtikel))}</p>
      <p>${esc(p.deutung)}</p>
      <div class="trenner"><i></i>${TRENNER}<i></i></div>
      <p class="spruch">${esc(p.spruch)}</p>
      <footer>${esc(fusszeile(ortFinden(S.ortID)))}</footer>
    </article>`;
}

function ansichtDeutung() {
  const p = S.spieler[S.index];
  const naechster = S.spieler.findIndex((q, i) => i > S.index && !q.form);
  let haupt;
  if (S.modus === 'runde' && naechster >= 0) {
    const n = nameAnzeige(S.spieler[naechster].name);
    haupt = hauptknopf('weiter', 'weiter', n ? 'Weiterreichen an ' + esc(n) : 'Weiterreichen');
  } else if (S.modus === 'runde') haupt = hauptknopf('gruppe', 'gruppe', 'Zum Gruppenorakel');
  else haupt = hauptknopf('nochmal-allein', 'neu', 'Noch einmal gießen');
  return `${leiste(S.modus === 'runde' ? 'Gießrunde' : 'Allein gießen', personZaehler())}
    ${karteDeutung(p)}
    ${bonusAngebot(p)}
    ${S.modus !== 'runde' ? appHinweis() : ''}
    <div class="fuellen"></div>
    ${haupt}
    <div class="reihe">${nebenknopf('teilen', 'teilen', 'Teilen')}${nebenknopf('form-aendern', 'stift', 'Form ändern')}</div>`;
}

function appHinweis() {
  return `<div class="apphinweis"><span class="kreis weiss">${symbol('glocke', 22, 'var(--petrol)')}</span><span>Nächstes Silvester nachprüfen, was eingetroffen ist? Das kann die iPhone-App.</span><a class="appknopf klein" href="${APP_STORE_URL}" rel="noopener">${symbol('handy', 16, '#fff')}App</a></div>`;
}

function ansichtGruppe() {
  return `${leiste('Gruppenorakel')}
    <article class="orakelkarte">
      <div class="konfetti">${KONFETTI}<span class="mitte-bild"><img src="logo.png" alt="Zauberer des Orakels" width="96" height="96"></span></div>
      <h2>Gruppenorakel ${zieljahr()}</h2>
      <p>${esc(S.gruppe)}</p>
      <footer>${esc(fusszeile(ortFinden(S.ortID)))}</footer>
    </article>
    <ul class="runde-liste">${gegossen().map(p => `<li>${formBild(p.form, 26)}<b>${esc(nameAnzeige(p.name) || 'Ohne Namen')}</b><span>${esc(p.form.mitArtikel)}</span></li>`).join('')}</ul>
    ${ratenEinstieg()}
    ${appHinweis()}
    <div class="fuellen"></div>
    <div class="reihe">${nebenknopf('teilen-gruppe', 'teilen', 'Teilen')}${nebenknopf('neu', 'neu', 'Neue Runde')}</div>`;
}

// ---------- Ablauf ----------

// Anonymer Zähler (GoatCounter, ohne Cookies): zählt nur, wie oft etwas passiert, nie was eingegeben wurde.
function zaehlen(pfad, titel) {
  try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: pfad, title: titel, event: true }); } catch (e) {}
}
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (a && a.href.indexOf('apps.apple.com') !== -1) zaehlen('app-store', 'Klick zum App Store');
});

const buehne = () => $('#buehne');

function render() {
  sichern();
  document.body.classList.toggle('im-spiel', S.schritt !== 'start');
  const ansicht = { start: ansichtStart, runde: ansichtRunde, person: ansichtPerson, form: ansichtForm, rad: ansichtRad, deutung: ansichtDeutung, gruppe: ansichtGruppe, geheimnis: ansichtGeheimnis, raten: ansichtRaten, lexikon: ansichtLexikon, lexform: ansichtLexikonForm }[S.schritt] || ansichtStart;
  buehne().innerHTML = ansicht();
  buehne().dataset.schritt = S.schritt;
  binden();
}

function zeigen() {
  const b = buehne();
  const oben = b.getBoundingClientRect().top;
  if (oben < 0 || oben > window.innerHeight * 0.4) b.scrollIntoView({ behavior: wenigBewegung() ? 'auto' : 'smooth', block: 'start' });
  const ziel = b.querySelector('h2');
  if (ziel) { ziel.setAttribute('tabindex', '-1'); ziel.focus({ preventScroll: true }); }
}

function weiter(schritt) { S.schritt = schritt; render(); zeigen(); }

function deutungErzeugen(form) {
  zaehlen('deutung', 'Deutung erstellt');
  const p = S.spieler[S.index];
  const alter = alterZahl(p.alter);
  p.form = form;
  p.alterZahl = alter;
  p.deutung = deuten(form, ortFinden(S.ortID), p.name, alter, p.stern || null, zieljahr());
  p.spruch = spruchZiehen((alter ?? 99) < 13);
  S.rad = null;
  weiter('deutung');
}

function rundeStarten(modus, anzahl, mitRad = false) {
  zaehlen(mitRad ? 'start-zufallsrad' : 'start-' + modus, mitRad ? 'Start: Zufallsrad' : modus === 'runde' ? 'Start: Runde' : 'Start: Allein');
  S.modus = modus;
  S.spieler = Array.from({ length: anzahl }, neuerSpieler);
  S.index = 0;
  S.gruppe = null;
  S.rad = mitRad ? { baender: [], zielId: null, knapp: false, stehen: [false, false, false], fertig: false } : null;
  weiter('person');
}

function zumGruppenorakel() {
  const runde = gegossen().map(p => ({ name: p.name, form: p.form, alter: p.alterZahl ?? null }));
  if (runde.length < 2) { S = START(); render(); zeigen(); return; }
  S.gruppe = gruppenorakel(runde, ortFinden(S.ortID), zieljahr());
  zaehlen('gruppenorakel', 'Gruppenorakel');
  weiter('gruppe');
}

async function teilen(text) {
  zaehlen('teilen', 'Teilen getippt');
  const url = location.href.split('#')[0];
  const daten = { title: 'Bleigießen-Orakel', text: text + '\n\nSelbst gießen:', url };
  try { if (navigator.share) { await navigator.share(daten); return; } }
  catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(daten.text + ' ' + url); meldung('Kopiert – jetzt einfügen und verschicken.'); }
  catch { meldung('Teilen klappt hier leider nicht.'); }
}
function meldung(t) {
  const m = $('#meldung'); m.textContent = t; m.classList.add('da');
  clearTimeout(meldung.z); meldung.z = setTimeout(() => m.classList.remove('da'), 2600);
}

function personUebernehmen() {
  const f = $('form[data-form="person"]');
  if (!f) return;
  const p = S.spieler[S.index];
  p.name = f.elements.name.value;
  p.alter = f.elements.alter.value;
  p.stern = f.elements.stern.value;
}

function binden() {
  const o = $('#ort');
  if (o) o.addEventListener('change', () => { S.ortID = o.value; speicher.set('gussorakel-ort', o.value); sichern(); });
  const f = $('form[data-form="person"]');
  if (f) {
    f.addEventListener('submit', e => { e.preventDefault(); aktion('person-weiter'); });
    f.addEventListener('input', () => { personUebernehmen(); sichern(); });
  }
  const g = $('form[data-form="geheimnis"]');
  if (g) {
    g.addEventListener('submit', e => { e.preventDefault(); aktion('geheimnis-fertig'); });
    setTimeout(() => g.elements.antwort.focus(), 50);
  }
  const ls = $('#lexsuche');
  if (ls) {
    lexikonListe();
    ls.addEventListener('input', () => { S.lex.suche = ls.value; lexikonListe(); });
  }
  const suche = $('#formsuche');
  if (suche) {
    trefferZeigen('');
    suche.addEventListener('input', () => trefferZeigen(suche.value));
    suche.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const t = treffer(suche.value);
      if (t.length) deutungErzeugen(t[0]);
      else if (suche.value.trim().length >= 2) deutungErzeugen(freieForm(suche.value.trim()));
    });
  }
}

function aktion(a, k) {
  switch (a) {
    case 'runde': S.anzahl = S.anzahl || 3; weiter('runde'); break;
    case 'allein': rundeStarten('allein', 1); break;
    case 'rad-allein': rundeStarten('allein', 1, true); break;
    case 'weniger': S.anzahl = Math.max(2, S.anzahl - 1); render(); break;
    case 'mehr': S.anzahl = Math.min(15, S.anzahl + 1); render(); break;
    case 'runde-los': rundeStarten('runde', S.anzahl); break;
    case 'person-weiter':
      personUebernehmen();
      if (S.rad) radDrehen(); else weiter('form');
      break;
    case 'form': deutungErzeugen(formFinden(k.dataset.id)); break;
    case 'frei': deutungErzeugen(freieForm($('#formsuche').value.trim())); break;
    case 'unklar': deutungErzeugen(D.unklar); break;
    case 'alle': alleFormenZeigen(); break;
    case 'rad': radDrehen(); zeigen(); break;
    case 'rad-deutung': deutungErzeugen(formFinden(S.rad.zielId)); break;
    case 'rad-selbst': S.rad = null; weiter('form'); break;
    case 'form-aendern': {
      const p = S.spieler[S.index]; delete p.form; delete p.deutung; weiter('form'); break;
    }
    case 'weiter': S.index = S.spieler.findIndex((q, i) => i > S.index && !q.form); weiter('person'); break;
    case 'gruppe': zumGruppenorakel(); break;
    case 'nochmal-allein': rundeStarten('allein', 1); S.spieler[0] = { ...S.spieler[0], name: '' }; break;
    case 'beenden':
      if (S.modus === 'runde' && gegossen().length >= 2 && S.schritt !== 'gruppe') zumGruppenorakel();
      else { S = { ...START(), ortID: S.ortID }; render(); zeigen(); }
      break;
    case 'neu': S = { ...START(), ortID: S.ortID }; render(); zeigen(); break;
    case 'teilen': { const p = S.spieler[S.index]; teilen((nameAnzeige(p.name) ? nameAnzeige(p.name) + ': ' : '') + ersterGross(p.form.mitArtikel) + '\n' + p.deutung); break; }
    case 'rundenart': S.rundenart = k.dataset.id; speicher.set('gussorakel-rundenart', S.rundenart); render(); break;
    case 'geheimnis': weiter('geheimnis'); break;
    case 'geheimnis-nein': { const p = S.spieler[S.index]; p.geheimnisEntschieden = true; p.geheimnis = null; render(); break; }
    case 'geheimnis-zurueck': weiter('deutung'); break;
    case 'geheimnis-fertig': {
      const f = $('form[data-form="geheimnis"]'); const t = f ? f.elements.antwort.value.trim() : '';
      const p = S.spieler[S.index]; p.geheimnisEntschieden = true; p.geheimnis = t || null; weiter('deutung'); break;
    }
    case 'raten': S.raten = { karten: rateKarten(), phase: 'einleitung', pos: 0, tipp: null, treffer: 0 }; weiter('raten'); break;
    case 'raten-los': S.raten.phase = S.raten.karten.length ? 'karte' : 'ende'; weiter('raten'); break;
    case 'raten-tipp': {
      const r = S.raten; const kk = r.karten[r.pos]; if (r.tipp != null) break;
      r.tipp = kk.optionen[+k.dataset.id]; if (r.tipp === kk.name) r.treffer++; render(); break;
    }
    case 'raten-weiter': { const r = S.raten; r.tipp = null; if (r.pos + 1 < r.karten.length) r.pos++; else r.phase = 'ende'; weiter('raten'); break; }
    case 'raten-schliessen': S.raten = null; weiter('gruppe'); break;
    case 'lexikon': zaehlen('lexikon', 'Formen-Lexikon'); S.lex = { suche: '', kategorie: '', form: null }; weiter('lexikon'); break;
    case 'lex-kat': S.lex.kategorie = k.dataset.id; render(); break;
    case 'lex-form': S.lex.form = k.dataset.id; weiter('lexform'); break;
    case 'lexikon-zurueck': S.lex.form = null; weiter('lexikon'); break;
    case 'teilen-gruppe': teilen('Unser Gruppenorakel ' + zieljahr() + ':\n' + S.gruppe); break;
  }
}

function klick(e) {
  const k = e.target.closest('[data-aktion]');
  if (!k || k.disabled) return;
  if (k.tagName === 'BUTTON' && k.form && k.dataset.aktion === 'person-weiter') return; // Formular übernimmt
  e.preventDefault();
  aktion(k.dataset.aktion, k);
}

async function start() {
  document.querySelectorAll('.jahr').forEach(e => { e.textContent = zieljahr(); });
  document.querySelectorAll('a.appstore').forEach(e => { e.href = APP_STORE_URL; });
  try {
    D = await (await fetch('daten.json')).json();
  } catch {
    buehne().innerHTML = '<p class="karte hinweis">Das Orakel konnte seine Bücher nicht laden. Bitte die Seite neu laden.</p>';
    return;
  }
  namenLaden();
  Sitzung.laden();
  const alt = speicher.get('gussorakel-runde', null);
  if (alt && typeof alt === 'object' && alt.schritt && Array.isArray(alt.spieler)) {
    S = { ...START(), ...alt };
    if (S.schritt === 'rad') S.rad ? (S.rad.fertig = true) : (S.schritt = 'start');
    if ((S.schritt === 'person' || S.schritt === 'form' || S.schritt === 'deutung') && !S.spieler[S.index]) S = START();
    if (S.schritt === 'deutung' && !S.spieler[S.index].form) S.schritt = 'form';
    if (S.schritt === 'geheimnis') S.schritt = S.spieler[S.index] && S.spieler[S.index].form ? 'deutung' : 'start';
    if (S.schritt === 'raten' && !(S.raten && S.raten.karten)) S.schritt = S.gruppe ? 'gruppe' : 'start';
    if ((S.schritt === 'lexikon' || S.schritt === 'lexform') && !S.lex) S.schritt = 'start';
    if (S.schritt === 'lexform' && !formFinden(S.lex.form)) S.schritt = 'lexikon';
    S.rundenart = speicher.get('gussorakel-rundenart', 'familie');
  }
  // Oft gegossen auf der Startseite
  const leiste = $('#oft');
  if (leiste) leiste.innerHTML = D.beliebt.map(formFinden).filter(Boolean)
    .map(f => `<div class="kachel ruhig"><span class="funkeln" aria-hidden="true"></span>${formBild(f, 34)}<span>${esc(f.name)}</span></div>`).join('');
  document.querySelectorAll('.anzahl-formen').forEach(e => { e.textContent = D.formen.length; });
  document.addEventListener('click', klick);
  render();
}

window.Orakel = { deuten, gruppenorakel, treffer, formenliste, altersmischung, nameFinden, get daten() { return D; } };
start();
