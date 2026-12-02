'use strict';
/* Pisteklaar: voeding, training en gewicht. Alle gegevens blijven op dit toestel (localStorage). */

/* ---------- Hulpjes ---------- */
const KEY = 'pisteklaar.v1';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, min, max, def = 0) => { v = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(v) ? Math.min(max, Math.max(min, v)) : def; };
const txt = (v, max = 80) => String(v ?? '').trim().slice(0, max);
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const today = () => iso(new Date());
const dt = s => new Date(s + 'T12:00:00');
const addDays = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((dt(b) - dt(a)) / 864e5);
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(dt(s));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const nf0 = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const k = n => nf0.format(Math.round(n));
const kg = n => nf1.format(n);
const r50 = n => Math.round(n / 50) * 50;
const r5 = n => Math.round(n / 5) * 5;
const dayLabel = (s, long) => dt(s).toLocaleDateString('nl-NL', long ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' });
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ---------- Vaste gegevens ---------- */
const MEALS = [['ontbijt', 'Ontbijt'], ['lunch', 'Lunch'], ['avond', 'Avondeten'], ['snack', 'Tussendoor']];

// Basisproducten, richtwaarden per 100 g: [naam, kcal, eiwit, koolhydraten, vet, portie in g, portienaam]
const STAPLES = [
  ['Volkorenbrood', 240, 11, 40, 3, 35, 'snee'], ['Bruinbrood', 245, 10, 43, 3, 35, 'snee'], ['Witbrood', 255, 9, 49, 2.5, 35, 'snee'],
  ['Krentenbol', 270, 8, 52, 2.5, 50, 'stuk'], ['Volkoren wrap', 290, 9, 48, 6, 60, 'wrap'], ['Rijstwafel', 385, 8, 81, 3, 8, 'stuk'],
  ['Ontbijtkoek', 300, 3, 68, 1, 25, 'plak'], ['Havermout', 370, 13, 60, 7, 40, 'portie'], ['Muesli ongezoet', 365, 10, 62, 7, 45, 'portie'],
  ['Magere kwark', 55, 9, 4, 0.3, 200, 'schaaltje'], ['Skyr naturel', 62, 11, 4, 0.2, 150, 'bakje'], ['Griekse yoghurt 0%', 55, 10, 3.5, 0.2, 150, 'schaaltje'],
  ['Griekse yoghurt 10%', 125, 4, 4, 10, 150, 'schaaltje'], ['Halfvolle yoghurt', 50, 4, 5, 1.5, 150, 'schaaltje'], ['Halfvolle melk', 46, 3.4, 4.6, 1.5, 200, 'glas'],
  ['Hüttenkäse', 95, 12, 2, 4.3, 100, 'portie'], ['Kaas 48+', 370, 23, 0, 31, 20, 'plak'], ['Kaas 30+', 290, 29, 0, 19, 20, 'plak'],
  ['Mozzarella', 250, 18, 1, 19, 60, 'halve bol'], ['Feta', 265, 15, 1, 22, 40, 'portie'], ['Ei, gekookt', 143, 12.5, 0.7, 10, 50, 'ei'],
  ['Kipfilet, rauw gewogen', 110, 23, 0, 1.5, 150, 'stuk'], ['Kipdijfilet, rauw gewogen', 150, 19, 0, 8, 150, 'portie'], ['Kipfilet vleeswaren', 105, 20, 1.5, 2, 15, 'plak'],
  ['Mager rundergehakt, rauw', 175, 20, 0, 10.5, 125, 'portie'], ['Half-om-half gehakt, rauw', 240, 18, 0, 19, 125, 'portie'], ['Biefstuk, rauw', 120, 22, 0, 3.5, 125, 'stuk'],
  ['Zalm, rauw', 200, 20, 0, 13, 125, 'moot'], ['Kabeljauw, rauw', 80, 18, 0, 0.7, 150, 'filet'], ['Tonijn in water (blik)', 110, 25, 0, 1, 110, 'blikje'],
  ['Tofu', 120, 12, 1, 7.5, 100, 'portie'], ['Witte rijst, gekookt', 135, 2.7, 29, 0.3, 150, 'portie'], ['Zilvervliesrijst, gekookt', 125, 2.8, 25, 1, 150, 'portie'],
  ['Pasta, gekookt', 150, 5, 30, 0.8, 180, 'portie'], ['Volkoren pasta, gekookt', 140, 5.5, 26, 1, 180, 'portie'], ['Couscous, bereid', 112, 3.8, 23, 0.2, 150, 'portie'],
  ['Aardappelen, gekookt', 85, 2, 18, 0.1, 200, 'portie'], ['Zoete aardappel, gekookt', 86, 1.5, 19, 0.1, 200, 'portie'], ['Friet', 290, 3.5, 36, 14, 150, 'portie'],
  ['Linzen, gekookt', 115, 9, 17, 0.5, 120, 'portie'], ['Kikkererwten (blik)', 125, 7, 17, 2.5, 120, 'portie'], ['Kidneybonen (blik)', 105, 7.5, 14, 0.6, 120, 'portie'],
  ['Banaan', 93, 1.1, 21, 0.2, 120, 'stuk'], ['Appel', 54, 0.3, 12, 0.2, 150, 'stuk'], ['Sinaasappel', 47, 0.9, 9, 0.1, 150, 'stuk'],
  ['Mandarijn', 45, 0.8, 9.5, 0.2, 70, 'stuk'], ['Blauwe bessen', 57, 0.7, 12, 0.3, 100, 'handje'], ['Aardbeien', 30, 0.7, 5.5, 0.3, 150, 'schaaltje'],
  ['Avocado', 190, 2, 2, 19, 70, 'halve'], ['Broccoli', 30, 3, 3, 0.4, 200, 'portie'], ['Sperziebonen', 30, 1.8, 4.5, 0.2, 200, 'portie'],
  ['Spinazie', 20, 2.5, 0.8, 0.4, 200, 'portie'], ['Bloemkool', 25, 2, 3, 0.2, 200, 'portie'], ['Paprika', 28, 1, 5, 0.3, 150, 'stuk'],
  ['Tomaat', 18, 0.9, 3, 0.2, 100, 'stuk'], ['Komkommer', 13, 0.7, 2, 0.1, 100, 'stuk'], ['Wortel', 35, 0.8, 6.5, 0.2, 100, 'portie'],
  ['Courgette', 17, 1.2, 2.2, 0.3, 150, 'halve'], ['Champignons', 22, 3, 0.5, 0.3, 125, 'portie'], ['Sla', 14, 1.3, 1.3, 0.2, 50, 'portie'],
  ['Ui', 37, 1.2, 7, 0.2, 80, 'stuk'], ['Pindakaas', 620, 23, 13, 52, 15, 'besmeerd'], ['Hummus', 290, 7, 11, 23, 30, 'lepel'],
  ['Halvarine', 360, 0, 0, 40, 5, 'besmeerd'], ['Roomboter', 740, 0.6, 0.6, 82, 5, 'besmeerd'], ['Olijfolie', 900, 0, 0, 100, 10, 'eetlepel'],
  ['Gemengde noten, ongezouten', 620, 20, 12, 54, 25, 'handje'], ['Amandelen', 600, 21, 7, 52, 25, 'handje'], ['Whey eiwitpoeder', 380, 78, 6, 6, 30, 'schep'],
  ['Pure chocolade', 540, 7, 40, 38, 20, 'blokjes'], ['Melkchocolade', 540, 7, 57, 31, 20, 'blokjes'], ['Chips naturel', 540, 6, 50, 34, 30, 'handje'],
  ['Pizza margherita', 250, 10, 31, 9, 350, 'pizza'], ['Bier (pils)', 44, 0.4, 3.2, 0, 250, 'glas'], ['Rode wijn', 82, 0.1, 2.5, 0, 150, 'glas'],
  ['Witte wijn', 75, 0.1, 2, 0, 150, 'glas'], ['Cola', 42, 0, 10.5, 0, 250, 'glas'], ['Cappuccino', 35, 2, 3, 1.2, 150, 'kop'],
  ['Koffie zwart', 1, 0.1, 0, 0, 150, 'kop'], ['Sinaasappelsap', 42, 0.6, 9, 0.1, 200, 'glas'],
].map(a => ({ name: a[0], brand: '', kcal: a[1], p: a[2], c: a[3], f: a[4], unit: 'g', serving: a[5], servingLabel: a[6], src: 'basis' }));

// Voorbeeldgerechten per portie. Bedoeld als startpunt; de echte lijst bouwen we samen op.
const EXAMPLE_DISHES = [
  ['Kip-teriyaki bowl met rijst en broccoli', 550, 45, 65, 9, '150 g kipfilet, 75 g rijst (droog), 200 g broccoli, teriyakisaus'],
  ['Zalm uit de oven met krieltjes en sperziebonen', 525, 34, 40, 23, '125 g zalm, 200 g krieltjes, 200 g sperziebonen, 1 tl olie'],
  ['Chili con carne met mager gehakt', 600, 42, 62, 16, '125 g mager gehakt, 120 g bonen, tomaat en paprika, 50 g rijst (droog)'],
  ['Volkoren wraps met kip en groente', 580, 44, 62, 14, '2 wraps, 125 g kip, paprika, sla, yoghurtsaus'],
  ['Pasta bolognese met extra groente', 570, 38, 62, 16, '75 g volkoren pasta (droog), 100 g mager gehakt, courgette, wortel, 10 g kaas'],
  ['Roerbak met biefstukreepjes en noedels', 530, 40, 55, 14, '125 g biefstuk, 60 g noedels (droog), 250 g roerbakgroente, sojasaus'],
].map((a, i) => ({ id: 'vb' + i, name: a[0], kcal: a[1], p: a[2], c: a[3], f: a[4], note: a[5], example: true }));

// Hardloopopbouw: per stap een lijst [soort, seconden]. Elke sessie start en eindigt met 5 min wandelen.
const rep = (n, run, walk) => Array.from({ length: n }, () => [['run', run], ['walk', walk]]).flat().slice(0, -1);
const RUN = [
  rep(8, 60, 120), rep(8, 90, 120), rep(7, 120, 120), rep(6, 180, 120), rep(5, 240, 120), rep(4, 300, 120), rep(3, 420, 120),
  rep(3, 480, 120), rep(2, 600, 120), rep(2, 720, 120), [['run', 900], ['walk', 120], ['run', 600]], [['run', 1200]], [['run', 1500]], [['run', 1800]],
];
const runMin = lvl => RUN[lvl].filter(s => s[0] === 'run').reduce((t, s) => t + s[1], 0) / 60;
const runTotalMin = lvl => RUN[lvl].reduce((t, s) => t + s[1], 0) / 60 + 10;
function runLabel(lvl) {
  const segs = RUN[lvl], runs = segs.filter(s => s[0] === 'run'), walks = segs.filter(s => s[0] === 'walk');
  const m = s => (s / 60) % 1 ? kg(s / 60) : s / 60;
  if (runs.length === 1) return `${m(runs[0][1])} min aan één stuk hardlopen` + (lvl === RUN.length - 1 ? ' (ongeveer 5 km)' : '');
  if (runs.every(r => r[1] === runs[0][1])) return `${runs.length} × ${m(runs[0][1])} min hardlopen, ${m(walks[0][1])} min wandelen ertussen`;
  return runs.map(r => m(r[1]) + ' min').join(' + ') + ` hardlopen, ${m(walks[0][1])} min wandelen ertussen`;
}

/* ---------- Opslag ---------- */
function fresh() {
  return {
    v: 1, onboarded: false,
    profile: { sex: 'm', age: 0, height: 0, activity: 1.45, startWeight: 0, startDate: today(), goalWeight: 0, goalDate: addDays(today(), 90), endGoal: 0 },
    plan: null, weights: {}, days: {}, foods: [], dishes: EXAMPLE_DISHES.map(d => ({ ...d })), workouts: [], runLevel: 0,
  };
}
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && raw.v === 1 && raw.profile) return { ...fresh(), ...raw };
  } catch (e) { /* beschadigde opslag: opnieuw beginnen */ }
  return fresh();
}
let S = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('Opslaan lukte niet. Maak een back-up via Voortgang.'); }
}
const UI = { tab: 'vandaag', date: today() };
let CTX = {};        // context van de open sheet
let LIST = [];       // producten die nu in de zoeklijst staan
let cleanup = null;  // opruimfunctie van de open sheet (camera, timer)

/* ---------- Rekenwerk ---------- */
const mult = i => (i.unit === 'g' ? i.amount / 100 : i.amount);
const dayItems = d => (S.days[d] && S.days[d].items) || [];
const totals = d => dayItems(d).reduce((t, i) => { const m = mult(i); t.kcal += i.kcal * m; t.p += i.p * m; t.c += i.c * m; t.f += i.f * m; return t; }, { kcal: 0, p: 0, c: 0, f: 0 });

function trend() { // voortschrijdend gemiddelde over de wegingen, dempt dagschommelingen
  const rows = Object.entries(S.weights).filter(([d]) => isDate(d)).sort((a, b) => a[0] < b[0] ? -1 : 1);
  let t = null;
  return rows.map(([d, w]) => { t = t === null ? w : t + 0.4 * (w - t); return { d, w, t }; });
}
function progress() {
  const tr = trend(), p = S.profile, last = tr[tr.length - 1];
  const now = last ? last.t : p.startWeight;
  const daysLeft = Math.max(0, daysBetween(today(), p.goalDate));
  let rate = null;
  if (tr.length > 1) {
    const refs = tr.filter(r => daysBetween(r.d, last.d) >= 7);
    const ref = refs.length ? refs[refs.length - 1] : tr[0];
    const span = daysBetween(ref.d, last.d);
    if (span >= 4) rate = (last.t - ref.t) / span * 7;
  }
  const needed = daysLeft > 0 ? (p.goalWeight - now) / daysLeft * 7 : 0;
  const forecast = rate === null ? null : now + rate / 7 * daysLeft;
  return { tr, last, now, daysLeft, rate, needed, forecast, lost: p.startWeight - now, toGo: now - p.goalWeight };
}
function calcPlan(weight) {
  const p = S.profile;
  const bmr = 10 * weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161);
  const tdee = bmr * p.activity;
  const daysLeft = Math.max(14, daysBetween(today(), p.goalDate));
  const toLose = weight - p.goalWeight;
  const floor = p.sex === 'm' ? 1700 : 1400;
  let deficit = toLose > 0.3 ? toLose * 7700 / daysLeft : (weight > p.endGoal ? 400 : 0);
  const maxDef = Math.min(1000, tdee - floor);
  const capped = deficit > maxDef;
  deficit = Math.max(0, Math.min(deficit, maxDef));
  const kcal = r50(tdee - deficit);
  const protein = r5(1.9 * p.endGoal), fat = r5(0.8 * p.endGoal);
  return { kcal, protein, fat, carbs: Math.max(0, r5((kcal - protein * 4 - fat * 9) / 4)), bmr, tdee, deficit, capped, expected: deficit * daysLeft / 7700, setOn: today() };
}

/* ---------- Basis-UI ---------- */
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 2600);
}
function sheet(html, opts = {}) {
  if (cleanup) { cleanup(); cleanup = null; }
  const s = $('#sheet');
  s.className = opts.full ? 'full' : '';
  s.innerHTML = (opts.full ? '' : '<div class="grab"></div>') + html;
  s.hidden = false; s.scrollTop = 0;
  $('#backdrop').hidden = false;
  CTX.locked = !!opts.locked;
  document.body.style.overflow = 'hidden';
}
function closeSheet(force) {
  if (CTX.locked && !force) return;
  if (cleanup) { cleanup(); cleanup = null; }
  $('#sheet').hidden = true; $('#backdrop').hidden = true; $('#sheet').innerHTML = '';
  document.body.style.overflow = '';
  CTX = {};
}
const head = (title, sub) => `<div class="sheet-head"><div><h2>${esc(title)}</h2>${sub ? `<div class="muted small">${esc(sub)}</div>` : ''}</div><button class="x" data-act="close" aria-label="Sluiten">✕</button></div>`;
function render() {
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === UI.tab));
  $('#view').innerHTML = ({ vandaag: vToday, avondeten: vDishes, training: vTraining, voortgang: vProgress })[UI.tab]();
}

/* ---------- Vandaag ---------- */
function vToday() {
  const d = UI.date, t = totals(d), P = S.plan, isToday = d === today();
  const left = P.kcal - t.kcal, C = 2 * Math.PI * 52, ratio = Math.min(1, t.kcal / P.kcal);
  const pr = progress();
  const yItems = dayItems(addDays(d, -1));
  const meals = MEALS.map(([id, name]) => {
    const items = dayItems(d).filter(i => i.meal === id);
    const sum = items.reduce((a, i) => a + i.kcal * mult(i), 0);
    const rows = items.map(i => `<button class="item" data-act="edit" data-id="${esc(i.id)}"><div><div class="nm">${esc(i.name)}</div><div class="dt">${i.unit === 'g' ? k(i.amount) + ' g' : kg(i.amount).replace(',0', '') + (i.amount === 1 ? ' portie' : ' porties')}${i.brand ? ' · ' + esc(i.brand) : ''}</div></div><div class="kc num">${k(i.kcal * mult(i))}</div></button>`).join('');
    let empty = '';
    if (!items.length) {
      const parts = [];
      if (id === 'avond') parts.push(`<button class="link" data-act="add" data-meal="avond" data-mode="dishes">Kies een gerecht</button>`);
      if (yItems.some(i => i.meal === id)) parts.push(`<button class="link" data-act="copy" data-meal="${id}">Zelfde als ${isToday ? 'gisteren' : 'de dag ervoor'}</button>`);
      empty = `<div class="empty">${parts.join('<span>·</span>') || 'Nog niets ingevuld'}</div>`;
    }
    return `<div class="card"><div class="meal-head"><div><h2>${name}</h2>${items.length ? `<div class="kc num">${k(sum)} kcal</div>` : ''}</div><button class="add" data-act="add" data-meal="${id}" aria-label="${name} toevoegen">+</button></div>${rows}${empty}</div>`;
  }).join('');

  return `
  <div class="top">
    <div><h1>${isToday ? 'Vandaag' : esc(dayLabel(d))}</h1><div class="sub">${isToday ? esc(dayLabel(d, true)) : 'Terugkijken'}</div></div>
    <div class="datebar"><button class="icon-btn" data-act="day" data-n="-1" aria-label="Vorige dag">‹</button><button class="icon-btn" data-act="day" data-n="1" aria-label="Volgende dag" ${isToday ? 'disabled' : ''}>›</button></div>
  </div>
  <div class="card hero">
    <div class="ring"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg ${left < 0 ? 'over' : ''}" cx="60" cy="60" r="52" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - ratio)).toFixed(1)}"/></svg>
      <div class="mid"><div class="big num">${k(Math.abs(left))}</div><div class="lbl">${left < 0 ? 'kcal te veel' : 'kcal over'}</div></div></div>
    <div class="facts">
      <div class="fact"><span>Gegeten</span><b class="num">${k(t.kcal)} / ${k(P.kcal)}</b></div>
      <div><div class="fact" style="margin-bottom:5px"><span>Eiwit</span><b class="num">${k(t.p)} / ${k(P.protein)} g</b></div><div class="bar"><i style="width:${Math.min(100, t.p / P.protein * 100).toFixed(0)}%"></i></div></div>
      <div class="macros num"><span>Koolh. ${k(t.c)} g</span><span>Vet ${k(t.f)} g</span></div>
    </div>
  </div>
  <div class="chips">
    <span class="chip accent">⛷ nog ${pr.daysLeft} ${pr.daysLeft === 1 ? 'dag' : 'dagen'}</span>
    ${S.weights[d] ? `<button class="chip ok num" data-act="weigh">${kg(S.weights[d])} kg gewogen</button>` : `<button class="chip" data-act="weigh">+ Gewicht invullen</button>`}
  </div>
  ${meals}`;
}

function openAdd(meal, mode) {
  CTX = { meal, off: [], offState: '' };
  sheet(`${head('Toevoegen', MEALS.find(m => m[0] === meal)[1] + ' · ' + dayLabel(UI.date))}
    <input class="inp" id="q" type="search" placeholder="Zoek product, bv. kwark" autocomplete="off" enterkeyhint="search" maxlength="60">
    <div class="chips" style="margin:10px 0 0">
      <button class="chip sm" data-act="scan">▮▯▮ Barcode</button>
      <button class="chip sm" data-act="quick">Snel invoeren</button>
      <button class="chip sm" data-act="dishlist">Gerechten</button>
    </div>
    <div id="results"></div>`);
  const q = $('#q');
  q.addEventListener('input', () => { CTX.off = []; CTX.offState = ''; renderResults(); });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); q.blur(); searchOFF(); } });
  if (mode === 'dishes') renderDishPick(); else renderResults();
}
const foodRow = (f, i) => `<button class="item" data-act="pick" data-i="${i}"><div><div class="nm">${esc(f.name)}</div><div class="dt">${f.brand ? esc(f.brand) + ' · ' : ''}${f.unit === 'g' ? k(f.kcal) + ' kcal per 100 g' : 'per portie'}</div></div><div class="kc num">${f.unit === 'g' ? k(f.kcal * (f.lastAmount || f.serving || 100) / 100) : k(f.kcal)}</div></button>`;
function renderResults() {
  const box = $('#results'); if (!box) return;
  const q = txt($('#q').value, 60).toLowerCase(), words = q.split(/\s+/).filter(Boolean);
  const match = f => words.every(w => (f.name + ' ' + (f.brand || '')).toLowerCase().includes(w));
  const recent = S.foods.filter(match).sort((a, b) => (b.lastUsed || 0) - (a.lastUsed || 0)).slice(0, q ? 8 : 15);
  const basis = q ? STAPLES.filter(match).slice(0, 8) : [];
  LIST = []; let html = '';
  const section = (title, arr) => { if (!arr.length) return; html += `<div class="list-title">${title}</div><div class="list">` + arr.map(f => { LIST.push(f); return foodRow(f, LIST.length - 1); }).join('') + '</div>'; };
  section(q ? 'Eerder gebruikt' : 'Laatst gebruikt', recent);
  section('Basisproducten', basis);
  section('Productdatabase', CTX.off);
  if (!q && !recent.length) html += `<div class="note" style="margin-top:14px">Typ wat je hebt gegeten. Alles wat je invult, staat hier de volgende keer bovenaan: één tik en het staat erin.</div>`;
  if (q.length >= 2) {
    if (CTX.offState === 'laden') html += `<div class="note" style="margin-top:14px">Zoeken in de productdatabase…</div>`;
    else if (CTX.offState === 'fout') html += `<div class="note warn" style="margin-top:14px">De productdatabase reageert niet. Probeer het zo nog eens of gebruik Snel invoeren.</div>`;
    else if (CTX.offState === 'leeg') html += `<div class="note" style="margin-top:14px">Niets gevonden in de productdatabase. Gebruik Snel invoeren.</div>`;
    else if (!CTX.off.length) html += `<button class="btn ghost" data-act="off" style="margin-top:14px">Zoek “${esc(q)}” bij supermarktproducten</button>`;
  }
  box.innerHTML = html;
}
function offFood(p) {
  const n = p.nutriments || {};
  let kcal = n['energy-kcal_100g'];
  if (kcal == null && n['energy_100g'] != null) kcal = n['energy_100g'] / 4.184;
  const name = txt(p.product_name_nl || p.product_name, 80);
  if (kcal == null || !name) return null;
  const serving = num(p.serving_quantity, 0, 2000, 0);
  return { code: String(p.code || '').replace(/\D/g, '').slice(0, 14), name, brand: txt((p.brands || '').split(',')[0], 40), kcal: num(kcal, 0, 950), p: num(n.proteins_100g, 0, 100), c: num(n.carbohydrates_100g, 0, 100), f: num(n.fat_100g, 0, 100), unit: 'g', serving: serving >= 5 ? serving : 0, src: 'off' };
}
const OFF = 'https://world.openfoodfacts.org';
const OFF_FIELDS = 'code,product_name,product_name_nl,brands,serving_quantity,nutriments';
async function searchOFF() {
  const q = txt($('#q') && $('#q').value, 60);
  if (q.length < 2 || CTX.offState === 'laden') return;
  CTX.offState = 'laden'; renderResults();
  try {
    const res = await fetch(`${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=24&cc=nl&lc=nl&fields=${OFF_FIELDS}`);
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    if (!$('#q') || txt($('#q').value, 60) !== q) return;
    CTX.off = (data.products || []).map(offFood).filter(Boolean).slice(0, 15);
    CTX.offState = CTX.off.length ? 'klaar' : 'leeg';
  } catch (e) { CTX.offState = 'fout'; }
  renderResults();
}
async function lookupBarcode(code) {
  code = String(code || '').replace(/\D/g, '');
  if (code.length < 6 || code.length > 14) { toast('Dat is geen geldige barcode'); return; }
  const meal = CTX.meal;
  toast('Product opzoeken…');
  try {
    const res = await fetch(`${OFF}/api/v2/product/${code}?fields=${OFF_FIELDS}`);
    const data = await res.json();
    const f = data && data.product ? offFood({ ...data.product, code }) : null;
    if (!f) { toast('Product niet gevonden. Gebruik Snel invoeren.'); return; }
    openPortion(f, { meal });
  } catch (e) { toast('Opzoeken lukte niet. Heb je internet?'); }
}

function openPortion(food, o) {
  const item = o.item, isG = food.unit === 'g';
  const amount = item ? item.amount : (food.lastAmount || food.serving || (isG ? 100 : 1));
  const presets = isG ? [...new Set([food.serving, 50, 100, 150, 200].filter(Boolean))].sort((a, b) => a - b) : [0.5, 1, 1.5, 2];
  CTX = { ...CTX, food, item, meal: o.meal };
  sheet(`${head(food.name, food.brand || (isG ? 'Waarden per 100 g: ' + k(food.kcal) + ' kcal' : 'Per portie'))}
    <div class="tot num"><div><b id="tK"></b><span>kcal</span></div><div><b id="tP"></b><span>eiwit</span></div><div><b id="tC"></b><span>koolh.</span></div><div><b id="tF"></b><span>vet</span></div></div>
    <div class="stack" style="margin-top:14px">
      <label class="f">${isG ? 'Hoeveelheid in gram' : 'Aantal porties'}<input id="amt" type="text" inputmode="decimal" value="${esc(String(amount).replace('.', ','))}" maxlength="6"></label>
      <div class="chips" style="margin:0">${presets.map(v => `<button class="chip sm" data-act="preset" data-v="${v}">${isG ? v + ' g' + (v === food.serving && food.servingLabel ? ' (' + esc(food.servingLabel) + ')' : '') : String(v).replace('.', ',') + ' ×'}</button>`).join('')}</div>
      ${item ? '' : `<label class="f">Maaltijd<select id="meal">${MEALS.map(m => `<option value="${m[0]}" ${m[0] === o.meal ? 'selected' : ''}>${m[1]}</option>`).join('')}</select></label>`}
      ${food.note ? `<div class="note small">${esc(food.note)}</div>` : ''}
      <button class="btn" data-act="saveItem">${item ? 'Opslaan' : 'Toevoegen'}</button>
      ${item ? '<button class="btn danger" data-act="delItem">Verwijderen</button>' : ''}
    </div>`);
  const upd = () => {
    const a = num($('#amt').value, 0, 5000, 0), m = isG ? a / 100 : a;
    $('#tK').textContent = k(food.kcal * m); $('#tP').textContent = k(food.p * m) + ' g'; $('#tC').textContent = k(food.c * m) + ' g'; $('#tF').textContent = k(food.f * m) + ' g';
  };
  $('#amt').addEventListener('input', upd); upd();
}
function remember(food, amount) {
  if (food.dishId) return;
  const key = f => f.code || (f.name + '|' + (f.brand || '')).toLowerCase();
  const kf = key(food), i = S.foods.findIndex(f => key(f) === kf);
  const rec = { code: food.code || '', name: food.name, brand: food.brand || '', kcal: food.kcal, p: food.p, c: food.c, f: food.f, unit: food.unit, serving: food.serving || 0, servingLabel: food.servingLabel || '', lastAmount: amount, lastUsed: Date.now() };
  if (i >= 0) S.foods.splice(i, 1);
  S.foods.unshift(rec); S.foods.length = Math.min(S.foods.length, 300);
}
function addItem(date, meal, food, amount) {
  if (!S.days[date]) S.days[date] = { items: [] };
  S.days[date].items.push({ id: uid(), meal, name: food.name, brand: food.brand || '', unit: food.unit, amount, kcal: food.kcal, p: food.p, c: food.c, f: food.f });
}

function openQuick() {
  const meal = CTX.meal;
  CTX = { meal };
  sheet(`${head('Snel invoeren', 'Voor iets zonder etiket of als je de waarden al weet')}
    <div class="stack">
      <label class="f">Wat was het?<input id="qn" type="text" maxlength="60" placeholder="bv. Broodje bij de bakker"></label>
      <div class="grid2"><label class="f">Calorieën (kcal)<input id="qk" type="text" inputmode="decimal" maxlength="5"></label><label class="f">Eiwit (g)<input id="qp" type="text" inputmode="decimal" maxlength="4" placeholder="optioneel"></label></div>
      <div class="grid2"><label class="f">Koolhydraten (g)<input id="qc" type="text" inputmode="decimal" maxlength="4" placeholder="optioneel"></label><label class="f">Vet (g)<input id="qf" type="text" inputmode="decimal" maxlength="4" placeholder="optioneel"></label></div>
      <button class="btn" data-act="saveQuick">Toevoegen</button>
    </div>`);
}
function renderDishPick() {
  const box = $('#results'); if (!box) return;
  const left = S.plan.kcal - totals(UI.date).kcal;
  LIST = S.dishes.map(d => ({ dishId: d.id, name: d.name, brand: '', kcal: d.kcal, p: d.p, c: d.c, f: d.f, unit: 'portie', note: d.note }));
  box.innerHTML = `<div class="list-title">Jouw gerechten · nog ${k(Math.max(0, left))} kcal over vandaag</div><div class="list">` +
    (LIST.map((f, i) => `<button class="item" data-act="pick" data-i="${i}"><div><div class="nm">${esc(f.name)}</div><div class="dt">${k(f.p)} g eiwit · ${f.kcal <= left ? 'past in je dag' : k(f.kcal - left) + ' kcal boven je budget'}</div></div><div class="kc num">${k(f.kcal)}</div></button>`).join('') || '<div class="empty">Nog geen gerechten. Voeg ze toe via het tabblad Avondeten.</div>') + '</div>';
}

/* ---------- Barcode scannen ---------- */
function openScan() {
  const meal = CTX.meal;
  CTX = { meal };
  sheet(`${head('Barcode scannen', 'Richt de camera op de streepjescode')}
    <video id="cam" playsinline muted></video>
    <div id="scanMsg" class="muted small" style="margin:8px 0 14px">Camera starten…</div>
    <div class="grid2" style="grid-template-columns:1fr auto;align-items:end">
      <label class="f">Of typ de cijfers onder de streepjescode<input id="bc" type="text" inputmode="numeric" maxlength="14" placeholder="8718…"></label>
      <button class="btn sm dark" data-act="bcGo" style="min-height:50px">Zoek</button>
    </div>`);
  startScan();
}
async function startScan() {
  const video = $('#cam'), msg = $('#scanMsg');
  let stream = null, stopped = false, timer = null, controls = null;
  cleanup = () => { stopped = true; clearInterval(timer); if (controls) try { controls.stop(); } catch (e) { /* al gestopt */ } if (stream) stream.getTracks().forEach(t => t.stop()); };
  const found = code => { if (stopped) return; cleanup(); cleanup = null; if (navigator.vibrate) navigator.vibrate(60); lookupBarcode(code); };
  if (!navigator.mediaDevices || !window.isSecureContext) { video.hidden = true; msg.textContent = 'De camera werkt alleen via een beveiligde verbinding (https). Typ de barcode hieronder.'; return; }
  try {
    if ('BarcodeDetector' in window) {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (stopped) { stream.getTracks().forEach(t => t.stop()); return; }
      video.srcObject = stream; await video.play();
      const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
      msg.textContent = 'Zoeken naar een barcode…';
      timer = setInterval(async () => { try { const r = await det.detect(video); if (r.length) found(r[0].rawValue); } catch (e) { /* frame overslaan */ } }, 300);
    } else {
      await new Promise((ok, no) => { if (window.ZXingBrowser) return ok(); const s = document.createElement('script'); s.src = 'vendor/zxing-browser.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
      if (stopped) return;
      const reader = new window.ZXingBrowser.BrowserMultiFormatReader();
      msg.textContent = 'Zoeken naar een barcode…';
      controls = await reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, video, result => { if (result) found(result.getText()); });
      if (stopped) controls.stop();
    }
  } catch (e) { video.hidden = true; msg.textContent = 'Geen toegang tot de camera. Geef toestemming in je browser of typ de barcode hieronder.'; }
}

/* ---------- Avondeten ---------- */
function vDishes() {
  const left = S.plan.kcal - totals(today()).kcal;
  return `
  <div class="top"><div><h1>Avondeten</h1><div class="sub">Gerechten die bij jouw plan passen</div></div><button class="add" data-act="dishNew" aria-label="Nieuw gerecht">+</button></div>
  <div class="note" style="margin-bottom:12px">Richtlijn voor je avondeten: <b>500 tot 650 kcal</b> met minstens <b>35 g eiwit</b>. Vandaag heb je nog <b class="num">${k(Math.max(0, left))} kcal</b> over. De voorbeelden hieronder vervangen we stap voor stap door jouw eigen gerechten.</div>
  ${S.dishes.map(d => `<div class="card"><div class="row" style="align-items:flex-start"><div style="min-width:0"><h2>${esc(d.name)} ${d.example ? '<span class="tag">voorbeeld</span>' : ''}</h2><div class="muted small num" style="margin-top:3px">${k(d.kcal)} kcal · ${k(d.p)} g eiwit · ${k(d.c)} g koolh. · ${k(d.f)} g vet</div></div><button class="link" data-act="dishEdit" data-id="${esc(d.id)}">Wijzig</button></div>${d.note ? `<div class="small muted" style="margin-top:8px">${esc(d.note)}</div>` : ''}<button class="btn ghost sm" style="width:100%;margin-top:12px" data-act="dishEat" data-id="${esc(d.id)}">Vandaag eten</button></div>`).join('') || '<div class="card muted">Nog geen gerechten. Tik op + om er een toe te voegen.</div>'}`;
}
function openDish(id) {
  const d = S.dishes.find(x => x.id === id) || { name: '', kcal: '', p: '', c: '', f: '', note: '' };
  CTX = { dishId: id || null };
  const v = x => esc(String(x).replace('.', ','));
  sheet(`${head(id ? 'Gerecht wijzigen' : 'Nieuw gerecht', 'Waarden per portie')}
    <div class="stack">
      <label class="f">Naam<input id="dn" type="text" maxlength="70" value="${esc(d.name)}"></label>
      <div class="grid2"><label class="f">Calorieën (kcal)<input id="dk" type="text" inputmode="decimal" maxlength="5" value="${v(d.kcal)}"></label><label class="f">Eiwit (g)<input id="dp" type="text" inputmode="decimal" maxlength="4" value="${v(d.p)}"></label></div>
      <div class="grid2"><label class="f">Koolhydraten (g)<input id="dc" type="text" inputmode="decimal" maxlength="4" value="${v(d.c)}"></label><label class="f">Vet (g)<input id="df" type="text" inputmode="decimal" maxlength="4" value="${v(d.f)}"></label></div>
      <label class="f">Ingrediënten of notitie<textarea id="dnote" rows="3" maxlength="300">${esc(d.note)}</textarea></label>
      <button class="btn" data-act="dishSave">Opslaan</button>
      ${id ? '<button class="btn danger" data-act="dishDel">Verwijderen</button>' : ''}
    </div>`);
}

/* ---------- Training ---------- */
const weekStart = s => addDays(s, -((dt(s).getDay() + 6) % 7));
const TYPES = { crossfit: 'CrossFit', padel: 'Padel', run: 'Hardlopen' };
function vTraining() {
  const ws = weekStart(today()), we = addDays(ws, 6);
  const wk = S.workouts.filter(w => w.date >= ws && w.date <= we);
  const cf = wk.filter(w => w.type === 'crossfit').length, other = wk.filter(w => w.type !== 'crossfit');
  const done = Math.min(cf, 2) + Math.min(other.length, 1);
  const lvl = Math.min(S.runLevel, RUN.length - 1), finished = S.runLevel >= RUN.length;
  const slot = (ok, label, sub) => `<div class="slot ${ok ? 'done' : ''}"><b>${ok ? '✓' : '○'}</b>${label}${sub ? `<span class="small">${sub}</span>` : ''}</div>`;
  const hist = [...S.workouts].sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 12);
  return `
  <div class="top"><div><h1>Training</h1><div class="sub">2 × CrossFit en 1 × padel of hardlopen</div></div></div>
  <div class="card">
    <div class="row"><h2>Deze week</h2><span class="chip sm ${done >= 3 ? 'ok' : 'accent'} num">${done} / 3</span></div>
    <div class="slots">${slot(cf >= 1, 'CrossFit')}${slot(cf >= 2, 'CrossFit')}${slot(other.length >= 1, other.length ? TYPES[other[0].type] : 'Padel', other.length ? '' : 'of hardlopen')}</div>
    <div class="btns three" style="margin-top:12px"><button class="btn ghost sm" data-act="wo" data-type="crossfit">+ CrossFit</button><button class="btn ghost sm" data-act="wo" data-type="padel">+ Padel</button><button class="btn ghost sm" data-act="wo" data-type="run">+ Lopen</button></div>
  </div>
  <div class="card">
    <h3>Hardloopopbouw naar 5 km</h3>
    ${finished ? `<h2>Opbouw afgerond: 30 minuten aan één stuk 🎉</h2><div class="muted small" style="margin-top:4px">Blijf deze afstand lopen of ga voor tempo.</div>` : `
    <div class="row"><h2>Stap ${lvl + 1} van ${RUN.length}</h2><span class="muted small num">± ${k(runTotalMin(lvl))} min totaal</span></div>
    <div style="margin:6px 0 10px">${esc(runLabel(lvl))}. Eerst 5 min inwandelen, na afloop 5 min uitwandelen.</div>
    <div class="bar light"><i style="width:${(lvl / RUN.length * 100).toFixed(0)}%"></i></div>
    <div class="btns" style="margin-top:12px"><button class="btn" data-act="timer">Start timer</button><button class="btn ghost" data-act="wo" data-type="run">Afvinken</button></div>`}
    <details><summary>Bekijk alle stappen</summary><ul class="steps">${RUN.map((_, i) => `<li class="${i < S.runLevel ? 'done' : i === S.runLevel ? 'cur' : ''}"><span class="n">${i < S.runLevel ? '✓' : i + 1}</span><span>${esc(runLabel(i))}</span></li>`).join('')}</ul>
    <div class="muted small" style="margin-top:8px">Ging een sessie goed, dan schuif je een stap op. Was het zwaar, dan herhaal je hem. Tempo: je moet nog kunnen praten.</div></details>
  </div>
  <div class="card"><h3>Logboek</h3>${hist.map(w => `<div class="item" style="cursor:default"><div><div class="nm">${TYPES[w.type] || 'Training'}${w.type === 'run' && w.level != null ? ' · stap ' + (w.level + 1) : ''}</div><div class="dt">${esc(dayLabel(w.date))}${w.note ? ' · ' + esc(w.note) : ''}</div></div><button class="link" data-act="woDel" data-id="${esc(w.id)}">Wis</button></div>`).join('') || '<div class="empty">Nog geen trainingen gelogd. De eerste is de zwaarste.</div>'}</div>`;
}
function openWorkout(type, fromTimer) {
  const isRun = type === 'run', lvl = Math.min(S.runLevel, RUN.length - 1), canLevel = isRun && S.runLevel < RUN.length;
  CTX = { woType: type };
  sheet(`${head(isRun ? (fromTimer ? 'Lekker gelopen!' : 'Hardlopen loggen') : TYPES[type] + ' loggen', canLevel ? 'Stap ' + (lvl + 1) + ': ' + runLabel(lvl) : '')}
    <div class="stack">
      <label class="f">Datum<input id="wd" type="date" value="${today()}" max="${today()}"></label>
      <label class="f">Notitie<input id="wn" type="text" maxlength="80" placeholder="optioneel, bv. hoe het ging"></label>
      ${canLevel ? `<div class="list-title" style="margin-top:4px">Hoe ging het?</div>
        <button class="btn" data-act="woSave" data-feel="good">Ging goed, door naar de volgende stap</button>
        <button class="btn ghost" data-act="woSave" data-feel="hard">Zwaar, deze stap nog een keer</button>
        <button class="btn ghost" data-act="woSave" data-feel="free">Vrij gelopen, telt niet voor de opbouw</button>` : `<button class="btn" data-act="woSave">Opslaan</button>`}
    </div>`);
}

/* Timer voor de hardloopintervallen */
function openTimer() {
  const lvl = Math.min(S.runLevel, RUN.length - 1);
  const phases = [['walk', 300, 'Inwandelen'], ...RUN[lvl].map(s => [s[0], s[1], s[0] === 'run' ? 'Hardlopen' : 'Wandelen']), ['walk', 300, 'Uitwandelen']];
  const T = { i: 0, left: phases[0][1], running: false, last: 0, iv: null, ac: null, lock: null };
  CTX = {};
  sheet(`${head('Stap ' + (lvl + 1), runLabel(lvl))}
    <div class="timer"><div class="phase" id="tPhase"></div><div class="clock" id="tClock"></div><div class="muted" id="tNext"></div></div>
    <div class="bar light" style="margin:14px 0"><i id="tBar" style="width:0"></i></div>
    <div class="stack"><button class="btn" id="tGo" data-act="tToggle">Start</button><button class="btn ghost" data-act="tSkip">Volgende blok</button><button class="btn danger" data-act="tDone">Sessie afronden</button></div>
    <div class="muted small" style="margin-top:12px;text-align:center">Laat dit scherm open tijdens het lopen. Je hoort een piep en voelt een trilling bij elke wissel.</div>`, { full: true });
  const total = phases.reduce((a, p) => a + p[1], 0);
  const beep = n => {
    if (navigator.vibrate) navigator.vibrate(n > 1 ? [200, 100, 200] : 300);
    if (!T.ac) return;
    for (let j = 0; j < n; j++) { const o = T.ac.createOscillator(), g = T.ac.createGain(); o.frequency.value = n > 1 ? 880 : 520; g.gain.value = 0.25; o.connect(g); g.connect(T.ac.destination); o.start(T.ac.currentTime + j * 0.28); o.stop(T.ac.currentTime + j * 0.28 + 0.18); }
  };
  const draw = () => {
    const p = phases[T.i], done = phases.slice(0, T.i).reduce((a, x) => a + x[1], 0) + (p[1] - T.left);
    $('#tPhase').textContent = p[2]; $('#tPhase').className = 'phase ' + p[0];
    $('#tClock').textContent = mmss(T.left);
    $('#tNext').textContent = T.i + 1 < phases.length ? 'Daarna: ' + phases[T.i + 1][2].toLowerCase() + ' ' + mmss(phases[T.i + 1][1]) : 'Laatste blok';
    $('#tBar').style.width = (done / total * 100).toFixed(1) + '%';
    $('#tGo').textContent = T.running ? 'Pauze' : (done > 0 ? 'Verder' : 'Start');
  };
  const next = () => { if (T.i + 1 >= phases.length) { finish(); return false; } T.i++; T.left = phases[T.i][1]; beep(phases[T.i][0] === 'run' ? 2 : 1); return true; };
  const tick = () => { const now = Date.now(); T.left -= (now - T.last) / 1000; T.last = now; while (T.left <= 0) { const over = T.left; if (!next()) return; T.left += over; } draw(); };
  const lock = async () => { try { if (navigator.wakeLock) T.lock = await navigator.wakeLock.request('screen'); } catch (e) { /* niet ondersteund */ } };
  const vis = () => { if (document.visibilityState === 'visible' && T.running) lock(); };
  const stop = () => { T.running = false; clearInterval(T.iv); if (T.lock) { T.lock.release().catch(() => {}); T.lock = null; } };
  const finish = () => { stop(); beep(2); openWorkout('run', true); };
  document.addEventListener('visibilitychange', vis);
  cleanup = () => { stop(); document.removeEventListener('visibilitychange', vis); if (T.ac) T.ac.close().catch(() => {}); };
  CTX.timer = {
    toggle() {
      if (T.running) { stop(); draw(); return; }
      if (!T.ac) { try { T.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* geen geluid */ } }
      T.running = true; T.last = Date.now(); T.iv = setInterval(tick, 250); lock(); draw();
    },
    skip() { if (next()) { T.last = Date.now(); draw(); } },
    done: finish,
  };
  draw();
}

/* ---------- Voortgang ---------- */
function chart(pr) {
  const p = S.profile, W = 340, H = 190, L = 34, R = 10, T = 12, B = 24;
  const ws = pr.tr.map(r => r.w);
  const lastD = pr.last ? pr.last.d : p.startDate;
  const span = Math.max(1, daysBetween(p.startDate, p.goalDate), daysBetween(p.startDate, lastD));
  const yMin = Math.floor(Math.min(p.goalWeight, ...ws) - 1); let yMax = Math.ceil(Math.max(p.startWeight, ...ws) + 1);
  while ((yMax - yMin) % 4) yMax++;
  const x = d => L + Math.max(0, daysBetween(p.startDate, d)) / span * (W - L - R);
  const y = w => T + (yMax - w) / (yMax - yMin) * (H - T - B);
  let grid = '';
  for (let i = 0; i <= 4; i++) { const w = yMin + (yMax - yMin) * i / 4; grid += `<line x1="${L}" x2="${W - R}" y1="${y(w).toFixed(1)}" y2="${y(w).toFixed(1)}" stroke="var(--line)"/><text x="${L - 6}" y="${(y(w) + 4).toFixed(1)}" text-anchor="end">${k(w)}</text>`; }
  const line = pr.tr.map(r => `${x(r.d).toFixed(1)},${y(r.t).toFixed(1)}`).join(' ');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gewichtsverloop">${grid}
    <line x1="${x(p.startDate)}" y1="${y(p.startWeight).toFixed(1)}" x2="${x(p.goalDate).toFixed(1)}" y2="${y(p.goalWeight).toFixed(1)}" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 4"/>
    ${pr.tr.length > 1 ? `<polyline points="${line}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
    ${pr.tr.map(r => `<circle cx="${x(r.d).toFixed(1)}" cy="${y(r.w).toFixed(1)}" r="3" fill="var(--card)" stroke="var(--blue)" stroke-width="1.6"/>`).join('')}
    <text x="${L}" y="${H - 6}">${esc(dt(p.startDate).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }))}</text>
    <text x="${W - R}" y="${H - 6}" text-anchor="end">⛷ ${esc(dt(p.goalDate).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }))}</text></svg>
    <div class="legend"><span><i style="background:var(--accent)"></i>Trend</span><span><i style="background:var(--blue)"></i>Wegingen</span><span><i style="background:var(--muted)"></i>Route naar ${kg(p.goalWeight)} kg</span></div>`;
}
function vProgress() {
  const p = S.profile, P = S.plan, pr = progress(), np = calcPlan(pr.now);
  let koers;
  if (pr.rate === null) koers = `<div class="note">Weeg je een paar keer per week, het liefst 's ochtends na het toilet. Na ongeveer een week zie je hier je tempo en een prognose. Eén weging zegt weinig, de trend zegt alles.</div>`;
  else {
    const ok = pr.forecast <= p.goalWeight + 0.5;
    koers = `<div class="note ${ok ? 'ok' : 'warn'}"><b>${ok ? 'Je ligt op koers.' : 'Je loopt iets achter op het schema.'}</b> Je tempo is ${kg(Math.abs(pr.rate))} kg per week ${pr.rate <= 0 ? 'eraf' : 'erbij'}; nodig is ${kg(Math.abs(pr.needed))} kg per week. In dit tempo sta je op ${esc(dt(p.goalDate).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' }))} op ongeveer <b>${kg(pr.forecast)} kg</b>.</div>`;
  }
  const adjust = Math.abs(np.kcal - P.kcal) >= 100 ? `<div class="note" style="margin-top:10px">Met je huidige gewicht en de resterende tijd komt je dagbudget uit op <b>${k(np.kcal)} kcal</b>. <button class="btn sm dark" style="margin-top:10px;width:100%" data-act="planAdjust">Stel bij naar ${k(np.kcal)} kcal</button></div>` : '';
  const cap = np.capped ? `<div class="note warn" style="margin-top:10px">Voor ${kg(p.goalWeight)} kg op de einddatum zou je onder een gezonde ondergrens moeten eten. Het plan gaat daarom niet lager; reken op ongeveer ${kg(pr.now - np.expected)} kg op de einddatum.</div>` : '';
  const rows = [...pr.tr].reverse().slice(0, 8).map(r => `<div class="item" style="cursor:default"><div><div class="nm num">${kg(r.w)} kg</div><div class="dt">${esc(dayLabel(r.d))}</div></div><button class="link" data-act="wDel" data-d="${r.d}">Wis</button></div>`).join('');
  return `
  <div class="top"><div><h1>Voortgang</h1><div class="sub">Nog ${pr.daysLeft} dagen tot de wintersport</div></div><button class="add" data-act="weigh" aria-label="Weging toevoegen">+</button></div>
  <div class="stats">
    <div class="stat"><div class="v num">${kg(pr.now)}</div><div class="l">kg nu (trend)</div></div>
    <div class="stat"><div class="v num" style="color:var(--ok)">${pr.lost > 0.05 ? '−' + kg(pr.lost) : kg(0)}</div><div class="l">kg kwijt sinds ${kg(p.startWeight)}</div></div>
    <div class="stat"><div class="v num">${kg(Math.max(0, pr.toGo))}</div><div class="l">kg tot ${kg(p.goalWeight)} (wintersport)</div></div>
    <div class="stat"><div class="v num">${kg(Math.max(0, pr.now - p.endGoal))}</div><div class="l">kg tot streefgewicht ${kg(p.endGoal)}</div></div>
  </div>
  <div class="card"><h3>Gewicht</h3>${chart(pr)}<div style="margin-top:12px">${koers}</div></div>
  <div class="card"><h3>Jouw plan</h3>
    <div class="tot num"><div><b>${k(P.kcal)}</b><span>kcal</span></div><div><b>${k(P.protein)} g</b><span>eiwit</span></div><div><b>${k(P.carbs)} g</b><span>koolh.</span></div><div><b>${k(P.fat)} g</b><span>vet</span></div></div>
    <div class="muted small" style="margin-top:10px">Je lichaam verbruikt naar schatting ${k(np.tdee)} kcal per dag (rust ${k(np.bmr)} kcal plus beweging). Je plan zit daar ${k(Math.max(0, np.tdee - P.kcal))} kcal onder. Eiwit is het belangrijkste getal na je calorieën: het houdt je spieren op peil en je honger weg.</div>
    ${adjust}${cap}
    <button class="btn ghost sm" style="width:100%;margin-top:12px" data-act="profile">Gegevens en doel aanpassen</button>
  </div>
  <div class="card"><h3>Wegingen</h3>${rows || '<div class="empty">Nog geen wegingen.</div>'}</div>
  <div class="card"><h3>Jouw gegevens</h3>
    <div class="muted small" style="margin-bottom:12px">Alles staat alleen op dit toestel. Maak af en toe een back-up, dan ben je niets kwijt als je van telefoon wisselt of je browsergegevens wist.</div>
    <div class="btns"><button class="btn ghost sm" data-act="export">Back-up maken</button><button class="btn ghost sm" data-act="import">Back-up terugzetten</button></div>
    <input type="file" id="importFile" accept="application/json,.json" hidden>
    <button class="btn danger" data-act="reset" style="margin-top:6px">Alles wissen</button>
  </div>`;
}
function openWeigh() {
  const d = UI.tab === 'vandaag' ? UI.date : today(), cur = S.weights[d];
  CTX = {};
  sheet(`${head('Gewicht', 'Het liefst op hetzelfde moment van de dag')}
    <div class="stack">
      <label class="f">Datum<input id="wgD" type="date" value="${d}" max="${today()}"></label>
      <label class="f">Gewicht in kg<input id="wgV" type="text" inputmode="decimal" maxlength="5" value="${cur ? esc(String(cur).replace('.', ',')) : ''}" placeholder="bv. 96,2"></label>
      <button class="btn" data-act="wSave">Opslaan</button>
    </div>`);
}
function openProfile(first) {
  const p = S.profile, v = x => esc(String(x || '').replace('.', ','));
  CTX = {};
  sheet(`${first ? `<div style="margin:6px 0 18px"><h1 style="font-size:30px;font-weight:800;letter-spacing:-.02em">Pisteklaar ⛷</h1><div class="muted" style="margin-top:6px">Even je gegevens checken, dan reken ik je dagbudget uit. Dit blijft op je telefoon.</div></div>` : head('Gegevens en doel')}
    <div class="stack">
      <div class="grid2"><label class="f">Lengte (cm)<input id="pH" type="text" inputmode="numeric" maxlength="3" value="${v(p.height)}" placeholder="bv. 183"></label><label class="f">Leeftijd<input id="pA" type="text" inputmode="numeric" maxlength="2" value="${v(p.age)}"></label></div>
      <div class="grid2"><label class="f">Geslacht<select id="pS"><option value="m" ${p.sex === 'm' ? 'selected' : ''}>Man</option><option value="v" ${p.sex === 'v' ? 'selected' : ''}>Vrouw</option></select></label><label class="f">Startgewicht (kg)<input id="pW" type="text" inputmode="decimal" maxlength="5" value="${v(p.startWeight)}" placeholder="bv. 90,5"></label></div>
      <div class="grid2"><label class="f">Datum wintersport<input id="pD" type="date" value="${esc(p.goalDate)}" min="${addDays(today(), 1)}"></label><label class="f">Doel op die datum (kg)<input id="pG" type="text" inputmode="decimal" maxlength="5" value="${v(p.goalWeight)}"></label></div>
      <div class="grid2"><label class="f">Streefgewicht (kg)<input id="pE" type="text" inputmode="decimal" maxlength="5" value="${v(p.endGoal)}"></label><label class="f">Dagelijks leven<select id="pAct"><option value="1.35" ${p.activity == 1.35 ? 'selected' : ''}>Zittend werk, weinig lopen</option><option value="1.45" ${p.activity == 1.45 ? 'selected' : ''}>Zittend werk + 3 × sport</option><option value="1.55" ${p.activity == 1.55 ? 'selected' : ''}>Veel op de been + sport</option></select></label></div>
      <button class="btn" data-act="pSave" data-first="${first ? 1 : ''}">${first ? 'Reken mijn plan uit' : 'Opslaan en plan herberekenen'}</button>
    </div>`, first ? { full: true, locked: true } : {});
}

/* ---------- Acties ---------- */
const A = {
  tab: d => { UI.tab = d.tab; UI.date = today(); render(); window.scrollTo(0, 0); },
  close: () => closeSheet(),
  day: d => { const n = addDays(UI.date, +d.n); if (n <= today()) { UI.date = n; render(); } },
  add: d => openAdd(d.meal, d.mode),
  copy: d => {
    const src = dayItems(addDays(UI.date, -1)).filter(i => i.meal === d.meal);
    if (!S.days[UI.date]) S.days[UI.date] = { items: [] };
    src.forEach(i => S.days[UI.date].items.push({ ...i, id: uid() }));
    save(); render(); toast('Overgenomen');
  },
  off: () => searchOFF(),
  pick: d => { const f = LIST[+d.i]; if (f) openPortion(f, { meal: CTX.meal }); },
  preset: d => { const a = $('#amt'); a.value = String(d.v).replace('.', ','); a.dispatchEvent(new Event('input')); },
  edit: d => {
    const item = dayItems(UI.date).find(i => i.id === d.id); if (!item) return;
    openPortion({ name: item.name, brand: item.brand, kcal: item.kcal, p: item.p, c: item.c, f: item.f, unit: item.unit }, { item, meal: item.meal });
  },
  saveItem: () => {
    const { food, item } = CTX, isG = food.unit === 'g';
    const amount = num($('#amt').value, 0, isG ? 5000 : 20, 0);
    if (amount <= 0) { toast('Vul een hoeveelheid in'); return; }
    if (item) item.amount = amount;
    else { const meal = MEALS.some(m => m[0] === $('#meal').value) ? $('#meal').value : 'snack'; addItem(UI.date, meal, food, amount); remember(food, amount); }
    save(); closeSheet(); render(); toast(item ? 'Aangepast' : 'Toegevoegd');
  },
  delItem: () => { const day = S.days[UI.date]; day.items = day.items.filter(i => i.id !== CTX.item.id); save(); closeSheet(); render(); },
  quick: () => openQuick(),
  saveQuick: () => {
    const name = txt($('#qn').value, 60) || 'Snelle invoer', kcal = num($('#qk').value, 0, 5000, -1);
    if (kcal < 0) { toast('Vul de calorieën in'); return; }
    const food = { name, brand: '', kcal, p: num($('#qp').value, 0, 500), c: num($('#qc').value, 0, 1000), f: num($('#qf').value, 0, 500), unit: 'portie' };
    addItem(UI.date, CTX.meal, food, 1); remember(food, 1);
    save(); closeSheet(); render(); toast('Toegevoegd');
  },
  dishlist: () => renderDishPick(),
  scan: () => openScan(),
  bcGo: () => lookupBarcode($('#bc').value),
  dishNew: () => openDish(null),
  dishEdit: d => openDish(d.id),
  dishEat: d => {
    const x = S.dishes.find(y => y.id === d.id); if (!x) return;
    UI.date = today();
    openPortion({ dishId: x.id, name: x.name, brand: '', kcal: x.kcal, p: x.p, c: x.c, f: x.f, unit: 'portie', note: x.note }, { meal: 'avond' });
  },
  dishSave: () => {
    const name = txt($('#dn').value, 70), kcal = num($('#dk').value, 0, 3000, -1);
    if (!name || kcal < 0) { toast('Vul een naam en de calorieën in'); return; }
    const rec = { name, kcal, p: num($('#dp').value, 0, 300), c: num($('#dc').value, 0, 500), f: num($('#df').value, 0, 300), note: txt($('#dnote').value, 300), example: false };
    const cur = S.dishes.find(x => x.id === CTX.dishId);
    if (cur) Object.assign(cur, rec); else S.dishes.unshift({ id: uid(), ...rec });
    save(); closeSheet(); render(); toast('Gerecht opgeslagen');
  },
  dishDel: () => { S.dishes = S.dishes.filter(x => x.id !== CTX.dishId); save(); closeSheet(); render(); },
  wo: d => openWorkout(d.type),
  woSave: d => {
    const type = TYPES[CTX.woType] ? CTX.woType : 'crossfit';
    let date = $('#wd').value; if (!isDate(date) || date > today()) date = today();
    const w = { id: uid(), date, type, note: txt($('#wn').value, 80) };
    if (type === 'run' && d.feel && d.feel !== 'free') { w.level = Math.min(S.runLevel, RUN.length - 1); if (d.feel === 'good') S.runLevel = Math.min(RUN.length, S.runLevel + 1); }
    S.workouts.push(w); save(); closeSheet(true); UI.tab = 'training'; render();
    toast(d.feel === 'good' ? 'Top! Volgende keer een stap verder.' : 'Training gelogd');
  },
  woDel: d => { S.workouts = S.workouts.filter(w => w.id !== d.id); save(); render(); },
  timer: () => openTimer(),
  tToggle: () => CTX.timer && CTX.timer.toggle(),
  tSkip: () => CTX.timer && CTX.timer.skip(),
  tDone: () => CTX.timer && CTX.timer.done(),
  weigh: () => openWeigh(),
  wSave: () => {
    const w = num($('#wgV').value, 30, 300, 0); let d = $('#wgD').value;
    if (!w) { toast('Vul je gewicht in'); return; }
    if (!isDate(d) || d > today()) d = today();
    S.weights[d] = Math.round(w * 10) / 10; save(); closeSheet(); render(); toast('Weging opgeslagen');
  },
  wDel: d => { delete S.weights[d.d]; save(); render(); },
  planAdjust: () => { S.plan = calcPlan(progress().now); save(); render(); toast('Plan bijgesteld'); },
  profile: () => openProfile(false),
  pSave: d => {
    const p = S.profile, height = num($('#pH').value, 120, 230, 0), start = num($('#pW').value, 40, 300, 0);
    if (!height) { toast('Vul je lengte in centimeters in'); return; }
    if (!start) { toast('Vul je startgewicht in'); return; }
    const age = num($('#pA').value, 16, 99, 0), goal = num($('#pG').value, 40, 300, 0), end = num($('#pE').value, 40, 300, 0);
    if (!age) { toast('Vul je leeftijd in'); return; }
    if (!goal || !end) { toast('Vul je doel en je streefgewicht in'); return; }
    p.height = height; p.age = age; p.sex = $('#pS').value === 'v' ? 'v' : 'm';
    p.startWeight = Math.round(start * 10) / 10; p.goalWeight = goal; p.endGoal = end;
    if (isDate($('#pD').value) && $('#pD').value > today()) p.goalDate = $('#pD').value;
    p.activity = [1.35, 1.45, 1.55].includes(+$('#pAct').value) ? +$('#pAct').value : 1.45;
    if (d.first) { p.startDate = today(); S.weights[today()] = p.startWeight; S.onboarded = true; }
    S.plan = calcPlan(progress().now);
    save(); closeSheet(true); render(); toast(d.first ? 'Je plan staat klaar' : 'Plan herberekend');
  },
  export: () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }));
    a.download = `pisteklaar-backup-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  import: () => $('#importFile').click(),
  reset: (d, b) => {
    if (b.dataset.sure) { localStorage.removeItem(KEY); S = fresh(); UI.tab = 'vandaag'; render(); openProfile(true); return; }
    b.dataset.sure = 1; b.textContent = 'Zeker weten? Tik nog een keer om alles te wissen';
  },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b && A[b.dataset.act]) A[b.dataset.act](b.dataset, b);
});
document.addEventListener('change', e => {
  if (e.target.id !== 'importFile' || !e.target.files[0]) return;
  const file = e.target.files[0];
  if (file.size > 5e6) { toast('Dat bestand is te groot voor een back-up'); return; }
  file.text().then(t => {
    const raw = JSON.parse(t);
    if (!raw || raw.v !== 1 || !raw.profile || typeof raw.days !== 'object') throw new Error('vorm');
    S = { ...fresh(), ...raw }; if (!S.plan) S.plan = calcPlan(progress().now);
    save(); render(); toast('Back-up teruggezet');
  }).catch(() => toast('Dit is geen geldige Pisteklaar-back-up'));
});

/* ---------- Start ---------- */
if (!S.plan) S.plan = calcPlan(S.profile.startWeight);
render();
if (!S.onboarded) openProfile(true);
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
