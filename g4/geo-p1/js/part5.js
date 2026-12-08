// ===== כיתה ד' ספר גאומטריה חלק 1 – "בונים עיר בחלל!" : the 3D station, free build mode, rooms, the engineer cat, drones, finale =====
// Every right answer earns ⚙️ building parts (CFG.reward). The station is a real 3D model (station3d.js): drag to turn it
// all the way around and up/down. Each finished stage adds its part to the station AND opens new modules in the build catalog.

// ---------- the station's saved state (inside the part's progress object P) ----------
const START_GEARS = 30;
function ST() {
  if (!P.station) P.station = { gears: START_GEARS, mods: [], rooms: {}, partied: false };
  return P.station;
}
const stageDone = (i) => hasContent(STATIONS[i]) && complete(STATIONS[i]);

// ---------- the catalog: modules, unlocked stage by stage ----------
const MOD_COLORS = ['#e9eef7', '#ff8a3d', '#22a6b3', '#f05478', '#7c5cd6', '#ffc83c', '#3cb371'];
const MODULES = [
  { id: 'hab', name: 'מגורים', emoji: '🏠', cost: 10, stage: 0, room: true, people: 2 },
  { id: 'solar', name: 'כנף סולרית', emoji: '🔋', cost: 6, stage: 0 },
  { id: 'lab', name: 'מעבדה', emoji: '🔬', cost: 12, stage: 1, room: true, people: 1 },
  { id: 'dock', name: 'תחנת עגינה', emoji: '🚀', cost: 12, stage: 1 },
  { id: 'green', name: 'חממה', emoji: '🌱', cost: 12, stage: 2, room: true, happy: 2 },
  { id: 'dome', name: 'כיפת תצפית', emoji: '🔭', cost: 14, stage: 2, room: true, happy: 2 },
  { id: 'antenna', name: 'אנטנה', emoji: '📡', cost: 8, stage: 3 },
  { id: 'bigsolar', name: 'כנף ענקית', emoji: '☀️', cost: 10, stage: 3 },
  { id: 'cargo', name: 'מחסן משא', emoji: '📦', cost: 8, stage: 4, room: true },
  { id: 'tank', name: 'מכל', emoji: '🧪', cost: 10, stage: 5 },
  { id: 'ring', name: 'טבעת מסתובבת', emoji: '🎡', cost: 25, stage: 5, happy: 3 }
];
const modInfo = (id) => MODULES.find(m => m.id === id);
const modOpen = (m) => m.stage === 0 || stageDone(m.stage - 1);   // stage k (1-based) opens the modules with stage: k

// ---------- furniture for the rooms (2D) ----------
const FURN = [
  { id: 'bed', e: '🛏️', name: 'מיטה', cost: 3 }, { id: 'sofa', e: '🛋️', name: 'ספה', cost: 3 }, { id: 'lamp', e: '💡', name: 'מנורה', cost: 1 },
  { id: 'plant', e: '🪴', name: 'עציץ', cost: 2 }, { id: 'pc', e: '🖥️', name: 'מחשב', cost: 3 }, { id: 'books', e: '📚', name: 'ספרים', cost: 1 },
  { id: 'game', e: '🎮', name: 'משחקים', cost: 2 }, { id: 'tele', e: '🔭', name: 'טלסקופ', cost: 3 }, { id: 'pic', e: '🖼️', name: 'תמונה', cost: 1 },
  { id: 'fridge', e: '🧊', name: 'מקרר', cost: 2 }, { id: 'cake', e: '🎂', name: 'עוגה', cost: 2 }, { id: 'basket', e: '🧺', name: 'סל לחתולה', cost: 2 },
  { id: 'rocket', e: '🚀', name: 'טיל צעצוע', cost: 2 }, { id: 'guitar', e: '🎸', name: 'גיטרה', cost: 2 }, { id: 'robot', e: '🤖', name: 'רובוט', cost: 3 }, { id: 'apple', e: '🍎', name: 'תפוחים', cost: 1 }
];
const ROOM_SPOTS = 8;
const furnInfo = (id) => FURN.find(f => f.id === id);

// ---------- the slots: 5 rings of 4 docking ports along the station's spine ----------
const SLOT_X = [-5, -2.5, 0, 2.5, 5];
const SLOT_DIRS = [[0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const SLOTS = SLOT_X.flatMap(x => SLOT_DIRS.map(d => ({ x, d })));
const SPINE_R = 1.15;
function slotFrame(i) {   // origin + local axes (A along the spine, B outward, C sideways)
  const { x, d } = SLOTS[i], B = d, A = [1, 0, 0], C = S3.cross(A, B);
  return { o: [x + 0, d[1] * SPINE_R, d[2] * SPINE_R], A, B, C };
}

// ---------- meshes ----------
const GLOW = '#ffe58a', GLASS = '#9fe3ff';
function moduleMesh(m, tag) {
  const c = m.c || '#e9eef7', o = { tag }, B = S3.box, Y = S3.cyl, SP = S3.sphere, CO = S3.cone;
  if (m.t === 'ring') {    // a big spinning ring around the spine, held by four spokes
    const x = SLOTS[m.s].x;
    return [...S3.torus([x, 0, 0], 4.3, 0.42, c, { ...o, band: GLOW, n: 24 }),
      ...[0, 1, 2, 3].flatMap(k => { const a = k * Math.PI / 2 + Math.PI / 4, cy = Math.cos(a), sz = Math.sin(a);
        return S3.place(B([0, 2.6, 0], [0.18, 3.4, 0.18], '#9aa6c2', o), [x, 0, 0], [1, 0, 0], [0, cy, sz], [0, -sz, cy]); })];
  }
  const f = slotFrame(m.s);
  let L = [];
  switch (m.t) {
    case 'hab': L = [...Y([0, 0.35, 0], 0.45, 0.7, 1, '#9aa6c2', o), ...Y([0, 1.2, 0], 0.95, 1.1, 1, c, o), ...Y([0, 2.05, 0], 0.95, 0.6, 1, '#cfd6e4', { ...o, band: GLOW, glow: 1, open: true }), ...Y([0, 2.85, 0], 0.95, 1.0, 1, c, { ...o, cap: '#cfd6e4' })]; break;
    case 'lab': L = [...Y([0, 0.3, 0], 0.4, 0.6, 1, '#9aa6c2', o), ...B([0, 1.55, 0], [2.0, 1.9, 1.7], c, o), ...B([0, 1.55, 0.86], [1.5, 0.5, 0.04], GLOW, { ...o, glow: 1 }), ...B([0, 2.6, 0], [0.5, 0.2, 0.5], '#f05478', o)]; break;
    case 'dock': L = [...Y([0, 0.9, 0], 0.55, 1.8, 1, c, o), ...Y([0, 1.85, 0], 0.95, 0.25, 1, '#ffc83c', o), ...CO([0, 2.0, 0], 0.55, 0.5, 1, '#2d3454', o)]; break;
    case 'green': L = [...Y([0, 0.3, 0], 1.05, 0.6, 1, c, o), ...SP([0, 0.6, 0], 1.05, '#8ff0b0', { ...o, half: true, alpha: 0.55, la: 4, base: '#7a5230' }),
      ...[[-0.45, 0.3], [0.4, -0.35], [0.1, 0.45], [-0.2, -0.4]].flatMap(([a, z]) => SP([a, 0.95, z], 0.28, '#3cb371', { ...o, la: 3, lo: 6 }))]; break;
    case 'dome': L = [...Y([0, 0.5, 0], 0.35, 1, 1, '#9aa6c2', o), ...SP([0, 1.85, 0], 1.0, GLASS, { ...o, alpha: 0.5, la: 6, lo: 12 }), ...Y([0.1, 2.0, 0], 0.18, 1.1, 0, '#2d3454', o)]; break;
    case 'solar': L = [...B([0, 1.4, 0], [0.18, 2.8, 0.18], '#9aa6c2', o), ...B([0, 2.4, 0], [2.0, 2.6, 0.06], '#1f4fb0', o), ...B([0, 2.4, 0], [0.08, 2.6, 0.08], c, o)]; break;
    case 'bigsolar': L = [...B([0, 1.9, 0], [0.2, 3.8, 0.2], '#9aa6c2', o), ...B([0, 3.2, 1.25], [2.2, 3.0, 0.06], '#1f4fb0', { ...o, two: true }), ...B([0, 3.2, -1.25], [2.2, 3.0, 0.06], '#1f4fb0', o), ...B([0, 3.2, 0], [0.12, 3.0, 2.5], c, o)]; break;
    case 'antenna': L = [...Y([0, 1.2, 0], 0.12, 2.4, 1, '#9aa6c2', o), ...CO([0, 2.6, 0], 1.05, -0.5, 1, c, o), ...SP([0, 2.9, 0], 0.16, '#f05478', { ...o, la: 3, lo: 6 })]; break;
    case 'cargo': L = [[-0.55, 0.55, -0.5], [0.55, 0.55, -0.5], [-0.55, 0.55, 0.55], [0.55, 0.55, 0.55], [0, 1.6, 0]].flatMap(([a, b, z], k) => B([a, b, z], [1, 1, 1], k % 2 ? c : '#c98545', o)); break;
    case 'tank': L = [...Y([0, 0.35, 0], 0.3, 0.7, 1, '#9aa6c2', o), ...SP([0, 1.6, 0], 1.0, c, { ...o, alt: '#cfd6e4', la: 6, lo: 10 })]; break;
  }
  return S3.place(L, f.o, f.A, f.B, f.C);
}
// the station's own parts, one per finished stage (the story of the construction)
function coreMesh() {
  const out = [], lit = stageDone(5);
  out.push(...S3.cyl([0, 0, 0], SPINE_R, 13, 0, '#e9eef7', { cap: '#9aa6c2', n: 16 }));
  SLOT_X.forEach(x => out.push(...S3.cyl([x, 0, 0], SPINE_R + 0.12, 0.5, 0, '#9aa6c2', { n: 16 })));
  if (lit) [-3.75, -1.25, 1.25, 3.75].forEach(x => out.push(...S3.cyl([x, 0, 0], SPINE_R + 0.03, 0.35, 0, '#cfd6e4', { band: GLOW, glow: 1, open: true, n: 16 })));   // all the lights are on
  if (stageDone(0)) {   // 1. time: the command capsule with a blinking beacon
    out.push(...S3.cone([-6.5, 0, 0], SPINE_R, -1.8, 0, '#ff8a3d'), ...S3.sphere([-8.4, 0, 0], 0.25, GLOW, { glow: 1, la: 3, lo: 6 }));
  }
  if (stageDone(1)) {   // 2. polygons: hexagon frames around the spine
    [-3.75, 3.75].forEach(x => { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6, r = 2.0;
      out.push(...S3.place(S3.box([0, 0, 0], [0.16, 0.16, r * 1.02], '#7c5cd6'), [x, r * Math.cos(a) * 0.87, r * Math.sin(a) * 0.87], [1, 0, 0], [0, Math.cos(a), Math.sin(a)], [0, -Math.sin(a), Math.cos(a)])); } });
  }
  if (stageDone(2)) {   // 3. area: a tiled landing deck at the front
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) out.push(...S3.box([7.6 + i * 0.9, -0.1, -1.35 + j * 0.9], [0.86, 0.12, 0.86], (i + j) % 2 ? '#ffc83c' : '#e09a00'));
    out.push(...S3.cyl([6.9, 0, 0], 0.5, 0.8, 0, '#9aa6c2'));
  }
  if (stageDone(3)) {   // 4. symmetry: two mirror-image solar wings on a mast
    out.push(...S3.box([-7.2, 0, 0], [0.2, 0.2, 9.4], '#9aa6c2'));
    [-1, 1].forEach(s => out.push(...S3.box([-7.2, 0, s * 3.1], [2.4, 0.06, 2.8], '#1f4fb0', { two: true }), ...S3.box([-7.2, 0, s * 3.1], [0.06, 0.08, 2.8], '#ffc83c')));
  }
  if (stageDone(4)) [[8.0, 0.45, -0.9], [8.9, 0.45, -0.9], [8.45, 1.35, -0.9]].forEach(([x, y, z], k) => out.push(...S3.box([x, y, z], [0.85, 0.85, 0.85], k % 2 ? '#ff8a3d' : '#c98545')));   // 5. boxes
  if (stageDone(5)) [[9.2, 0.75, 0.9], [8.1, 0.65, 0.95]].forEach(([x, y, z], k) => out.push(...S3.sphere([x, y, z], 0.6 - k * 0.1, k ? '#3cb371' : '#22a6b3', { alt: '#e9eef7', la: 5, lo: 8 })));   // 6. volume
  return out;
}
function stationFaces() {
  const s = ST();
  return [...coreMesh(), ...s.mods.flatMap((m, i) => moduleMesh(m, i))];
}

// ---------- rewards: building parts for every right answer ----------
CFG.reward = (kind, v, fb) => {
  const s = ST();
  const n = kind === 'round' ? 3 + (v === 0 ? 2 : 0) : v * 5;
  s.gears += n; save();
  if (kind === 'round' && fb) fb.insertAdjacentHTML('beforeend', `<div class="gear-gain">+${n} ⚙️ חלקי בנייה${v === 0 ? ' (בונוס בלי טעויות!)' : ''}</div>`);
  if (kind === 'quiz' && n) setTimeout(() => showToast(`🛠️ קיבלתם ${n} ⚙️ חלקי בנייה לתחנה!`), 600);
};

// ---------- residents and happiness ----------
function stats() {
  const s = ST(); let people = 0, happy = 20;
  s.mods.forEach((m, i) => { const mi = modInfo(m.t); people += mi.people || 0; happy += (mi.happy || 0) * 6; });
  const furn = Object.values(s.rooms).reduce((a, r) => a + r.filter(Boolean).length, 0);
  happy += furn * 4 + (s.mods.some(m => m.t === 'solar' || m.t === 'bigsolar') ? 10 : 0);
  if (!people) happy = 0;
  return { people, happy: Math.min(100, happy), furn };
}
function statsHTML() {
  const s = ST(), t = stats();
  return `<div class="st-stats"><span class="gears">⚙️ <b>${s.gears}</b></span><span>👩‍🚀 <b>${t.people}</b> תושבים</span>
    <span class="happy" title="שמחה"><i style="width:${t.happy}%"></i><em>😊 ${t.happy}%</em></span></div>`;
}

// ---------- the map (home of the part) ----------
let viewer3d = null;
function stopViewer() { if (viewer3d) { viewer3d.stop(); viewer3d = null; } }
function viewMap() {
  activeStation = null; stopViewer();
  const done = STATIONS.map((_, i) => stageDone(i)), doneCount = done.filter(Boolean).length;
  const stages = STATIONS.map((st, i) => {
    const ok = unlocked(i) && hasContent(st), p = sp(st.id), stars = (p.game.stars || 0) + (p.quiz.stars || 0);
    const state = done[i] ? 'done' : ok ? 'current' : 'locked';
    const status = done[i] ? `נבנה! ${stars} ⭐` : ok ? (stars ? `בבנייה… ${stars} ⭐` : 'לחצו להתחיל') : '🔒 נעול';
    return `<button class="stage-card ${state}" ${ok ? `data-go="#/s/${st.id}"` : 'disabled'} style="--c:${st.color}" aria-label="שלב ${i + 1}: ${st.mission}">
      <span class="dot">${done[i] ? '✓' : ok ? st.emoji : '🔒'}</span>
      <span class="txt"><b>שלב ${i + 1}</b><span>${st.mission}</span><small>${st.title} · ${status}</small></span></button>`;
  }).join('<i class="stage-link"></i>');
  h(`<div class="map-head">
      <h1>${partInfo(CFG.id).title}</h1>
      <p class="sub">${partInfo(CFG.id).sub}<br><b>${doneCount} מתוך ${STATIONS.length}</b> שלבי בנייה</p>
    </div>
    <div class="st-wrap">
      <canvas class="st3d" aria-label="תחנת החלל שלכם בתלת־ממד"></canvas>
      ${dronesHTML()}
      <div class="st-hint">👆 גררו כדי לסובב את התחנה לכל הכיוונים</div>
    </div>
    ${statsHTML()}
    <div class="row"><button class="btn green big-build" data-go="#/build">🛠️ מצב בנייה – בנו את התחנה שלכם!</button></div>
    ${doneCount === STATIONS.length ? '<div class="all-done st-done">העיר בחלל מוכנה! 🏙️</div>' : ''}
    <h2 class="stages-title">שלבי הבנייה</h2>
    <div class="stages">${stages}</div>
    <div class="row">
      ${skinButtonHTML('drones')}
      <button class="btn ghost" id="muteBtn">${Sound.muted ? '🔇 צלילים כבויים' : '🔊 צלילים פועלים'}</button>
      <a class="btn ghost" href="${partURL('g4-b12-p1')}">⬅ לחלק ד׳: כורים אבני חן בשביטים!</a>
    </div>
    <button class="parents-link" data-go="#/parents">לוח ההורים</button>
    ${catHTML()}`);
  $('#muteBtn').onclick = (e) => { const m = Sound.toggleMute(); e.target.textContent = m ? '🔇 צלילים כבויים' : '🔊 צלילים פועלים'; };
  viewer3d = S3.viewer($('.st3d'), { dist: 25, spin: 0.004 });
  viewer3d.setFaces(stationFaces());
  viewer3d.onTap = (hit) => { if (hit.tag != null) { location.hash = '#/build'; } };
  $('.st3d').addEventListener('pointerdown', () => { const t = $('.st-hint'); if (t) t.classList.add('gone'); }, { once: true });
  startDrones(); startCat();
  const cur = $('.stage-card.current');
  if (cur && doneCount) setTimeout(() => scrollTo({ top: cur.getBoundingClientRect().top + scrollY - innerHeight / 2, behavior: 'smooth' }), 200);
}

// ---------- build mode: completely free – any module, any port, any color ----------
let buildSel = null;   // the module type chosen in the catalog
function viewBuild() {
  activeStation = null; stopViewer();
  const s = ST();
  h(`<div class="build-top"><h1>🛠️ מצב בנייה</h1>${statsHTML()}</div>
    <div class="st-wrap build">
      <canvas class="st3d" aria-label="התחנה – לחצו על נקודה צהובה כדי לחבר מודול"></canvas>
      <div class="view-btns"><button class="vb" data-v="front">⬅️➡️</button><button class="vb" data-v="top">⬇️ מלמעלה</button><button class="vb" data-v="side">🔄 מהצד</button></div>
      <div class="build-msg" id="buildMsg"></div>
    </div>
    <div class="mod-sheet" id="sheet" hidden></div>
    <div class="catalog">${MODULES.map(m => { const open = modOpen(m);
      return `<button class="cat-item ${open ? '' : 'locked'} ${buildSel === m.id ? 'sel' : ''}" data-t="${m.id}" ${open ? '' : 'disabled'}>
        <span class="ce">${open ? m.emoji : '🔒'}</span><b>${m.name}</b><small>${open ? m.cost + ' ⚙️' : 'נפתח אחרי שלב ' + m.stage}</small></button>`; }).join('')}</div>
    <p class="sub small-note">אין צורך לחסוך: פירוק מודול מחזיר את כל חלקי הבנייה שלו. עוד ⚙️ מקבלים על כל תשובה נכונה במשחקים ובחידונים.</p>
    <div class="row"><button class="btn" data-go="#/">חזרה לתחנה 🛰️</button></div>`);
  const v = viewer3d = S3.viewer($('.st3d'), { dist: 28, spin: 0, minDist: 9 });
  const refresh = () => {
    v.setFaces(stationFaces());
    const used = new Set(ST().mods.map(m => m.s));
    v.setMarks(buildSel ? SLOTS.map((sl, i) => ({ i, pos: S3.add(slotFrame(i).o, S3.mul(sl.d, 0.35)) })).filter(m => !used.has(m.i)) : []);
    $$('.cat-item').forEach(b => b.classList.toggle('sel', b.dataset.t === buildSel));
    const msg = $('#buildMsg');
    if (buildSel) { const mi = modInfo(buildSel); msg.innerHTML = s.gears >= mi.cost ? `לחצו על נקודה ➕ כדי לחבר <b>${mi.name}</b>` : `חסרים ${mi.cost - s.gears} ⚙️ ל${mi.name}. ענו על עוד שאלות!`; msg.hidden = false; }
    else msg.innerHTML = s.mods.length ? 'לחצו על מודול כדי לצבוע, להזיז או להיכנס · או בחרו מודול חדש למטה 👇' : 'בחרו מודול מהקטלוג למטה 👇 ואז לחצו על נקודה ➕ בתחנה';
    const stl = $('.st-stats'); if (stl) stl.outerHTML = statsHTML();
  };
  const toStation = () => { const r = $('.st-wrap').getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) scrollTo({ top: r.top + scrollY - 70, behavior: 'smooth' }); };
  $$('.cat-item').forEach(b => b.onclick = () => { buildSel = buildSel === b.dataset.t ? null : b.dataset.t; closeSheet(); Sound.pop(); refresh(); if (buildSel) toStation(); });
  $$('.vb').forEach(b => b.onclick = () => { const k = b.dataset.v; v.view(k === 'top' ? 0 : k === 'side' ? Math.PI / 2 : 0, k === 'top' ? 1.45 : k === 'side' ? 0.15 : 0.05); });
  const closeSheet = () => { $('#sheet').hidden = true; };
  v.onTap = (hit) => {
    if (hit.mark) {
      const mi = modInfo(buildSel);
      if (s.gears < mi.cost) { Sound.bad(); showToast(`חסרים ${mi.cost - s.gears} ⚙️. שחקו עוד משימות כדי לאסוף חלקי בנייה!`); return; }
      s.gears -= mi.cost; s.mods.push({ s: hit.mark.i, t: buildSel, c: buildColor[buildSel] || MOD_COLORS[0] }); save();
      Sound.good(); track('build_place', { module: buildSel });
      if (s.mods.length === 1) confetti(40);
      refresh(); checkParty(); return;
    }
    if (hit.tag != null) { openSheet(hit.tag); return; }
    closeSheet();
  };
  function openSheet(idx) {
    const m = s.mods[idx], mi = modInfo(m.t), sh = $('#sheet');
    sh.innerHTML = `<div class="sheet-head"><b>${mi.emoji} ${mi.name}</b><button class="x" aria-label="סגירה">✕</button></div>
      <div class="swatches">${MOD_COLORS.map(c => `<button class="sw ${c === m.c ? 'on' : ''}" style="background:${c}" data-c="${c}" aria-label="צבע"></button>`).join('')}</div>
      <div class="row">${mi.room ? `<button class="btn green" data-go="#/room/${idx}">🚪 להיכנס פנימה</button>` : ''}
        <button class="btn" id="mvBtn">↔️ להזיז</button><button class="btn ghost" id="rmBtn">🗑️ לפרק (+${mi.cost} ⚙️)</button></div>`;
    sh.hidden = false; showBelow(sh);
    $('.x', sh).onclick = closeSheet;
    $$('.sw', sh).forEach(b => b.onclick = () => { m.c = b.dataset.c; buildColor[m.t] = m.c; save(); Sound.pop(); $$('.sw', sh).forEach(x => x.classList.toggle('on', x === b)); refresh(); });
    const takeOff = () => { s.gears += mi.cost; s.mods.splice(idx, 1); remapRooms(idx); save(); };
    $('#rmBtn').onclick = () => { takeOff(); Sound.pop(); closeSheet(); refresh(); };
    $('#mvBtn').onclick = () => { buildColor[m.t] = m.c; takeOff(); buildSel = m.t; closeSheet(); refresh(); toStation(); };
  }
  refresh();
}
const buildColor = {};
function remapRooms(removed) {   // rooms are keyed by module index; shift them after a module is removed
  const s = ST(), out = {};
  Object.entries(s.rooms).forEach(([k, v]) => { k = +k; if (k < removed) out[k] = v; else if (k > removed) out[k - 1] = v; else s.gears += v.filter(Boolean).reduce((a, id) => a + furnInfo(id).cost, 0); });
  s.rooms = out;
}

// ---------- inside a room (2D): place furniture on 8 spots ----------
let furnSel = null;
function viewRoom(args) {
  activeStation = null; stopViewer();
  const s = ST(), idx = +args[0], m = s.mods[idx];
  if (!m || !modInfo(m.t).room) { location.hash = '#/build'; return; }
  const mi = modInfo(m.t), room = s.rooms[idx] || (s.rooms[idx] = Array(ROOM_SPOTS).fill(null));
  const render = () => {
    h(`<div class="build-top"><h1>${mi.emoji} בתוך ה${mi.name}</h1>${statsHTML()}</div>
      <div class="room" style="--wall:${m.c}">
        <div class="room-window"><span>🌍</span></div>
        <div class="room-spots">${room.map((id, k) => `<button class="spot ${id ? 'full' : ''}" data-k="${k}" aria-label="מקום ${k + 1}">${id ? furnInfo(id).e : '＋'}</button>`).join('')}</div>
      </div>
      <p class="sub">${furnSel ? `לחצו על ＋ כדי לשים <b>${furnInfo(furnSel).name}</b>` : 'בחרו רהיט, ואז לחצו על ＋ בחדר. לחיצה על רהיט בחדר מחזירה אותו.'}</p>
      <div class="furn">${FURN.map(f => `<button class="fi ${furnSel === f.id ? 'sel' : ''}" data-f="${f.id}"><span>${f.e}</span><small>${f.name} · ${f.cost} ⚙️</small></button>`).join('')}</div>
      <div class="row"><button class="btn" data-go="#/build">חזרה למצב בנייה 🛠️</button><button class="btn ghost" data-go="#/">לתחנה 🛰️</button></div>`);
    $$('.fi').forEach(b => b.onclick = () => { furnSel = furnSel === b.dataset.f ? null : b.dataset.f; Sound.pop(); render(); });
    $$('.spot').forEach(b => b.onclick = () => {
      const k = +b.dataset.k;
      if (room[k]) { s.gears += furnInfo(room[k]).cost; room[k] = null; save(); Sound.pop(); render(); return; }
      if (!furnSel) { showToast('קודם בחרו רהיט מהרשימה 👇'); return; }
      const f = furnInfo(furnSel);
      if (s.gears < f.cost) { Sound.bad(); showToast(`חסרים ${f.cost - s.gears} ⚙️`); return; }
      s.gears -= f.cost; room[k] = furnSel; save(); Sound.good(); track('build_furnish', { item: furnSel }); render(); checkParty();
    });
  };
  render();
}
function checkParty() {
  const s = ST(), t = stats();
  if (t.happy >= 100 && !s.partied) {
    s.partied = true; save(); Sound.win(); confetti(160); track('station_party', {});
    showToast('🎉 התושבים מאושרים ב־100%! יש מסיבה בתחנת החלל! 🎉', 5000);
  }
}
CFG.routes.build = viewBuild;
CFG.routes.room = viewRoom;

// ---------- three helper drones: tap = a fast flip; all three within 1.5 s = combo -> new skin ----------
const DRONE_COLORS = [['#ff8a3d', '#ffe58a'], ['#22a6b3', '#bfe9ff'], ['#f05478', '#ffd0dc']];
function dronesHTML() {
  return DRONE_COLORS.map(([c1, c2], i) => `<button class="drone" data-i="${i}" aria-label="רחפן">
    <svg viewBox="0 0 90 60" aria-hidden="true">
      <g class="props"><ellipse cx="14" cy="12" rx="13" ry="3" fill="#bfe9ff" opacity=".8"/><ellipse cx="76" cy="12" rx="13" ry="3" fill="#bfe9ff" opacity=".8"/></g>
      <path d="M14,14 L30,26 M76,14 L60,26" stroke="#2d3454" stroke-width="4" stroke-linecap="round"/>
      <rect x="24" y="20" width="42" height="26" rx="12" class="skin" fill="${c1}" stroke="#2d3454" stroke-width="3.5"/>
      <rect x="30" y="38" width="30" height="5" rx="2.5" class="skin2" fill="${c2}"/>
      <circle cx="45" cy="31" r="7" fill="#2d3454"/><circle cx="47" cy="29" r="2.5" fill="#7fe0ff"/>
      <path d="M38,46 l-4,8 M52,46 l4,8" stroke="#2d3454" stroke-width="3" stroke-linecap="round"/>
    </svg></button>`).join('');
}
let droneLoop = 0;
function startDrones() {
  const els = $$('.drone'); if (!els.length) return;
  applySkin('drones', els, skinState('drones').cur);
  bindSkinButton('drones', () => $$('.drone'), 'רחפנים');
  const myLoop = ++droneLoop, st = els.map((el, i) => ({ el, ph: i * 2.1, flip: 0 }));
  els.forEach((el, i) => el.onclick = (e) => {
    e.stopPropagation(); const s = st[i]; if (s.flip > 0) return;
    s.flip = 70; el.classList.add('flip'); Sound.pop();
    creatureActivated('drones', els, st.every(x => x.flip > 0), 'רחפנים', el);
  });
  const t0 = performance.now();
  const step = (now) => {
    if (myLoop !== droneLoop || !document.body.contains(els[0])) return;
    const t = (now - t0) / 1000;
    st.forEach((s, i) => {
      const x = 50 + Math.sin(t * 0.35 + s.ph) * 38, y = 18 + i * 22 + Math.sin(t * 0.9 + s.ph) * 6;
      if (s.flip > 0 && --s.flip === 0) s.el.classList.remove('flip');
      s.el.style.left = x + '%'; s.el.style.top = y + '%';
      s.el.style.transform = `translate(-50%,-50%) rotate(${s.flip > 0 ? (70 - s.flip) * 10.3 : Math.sin(t * 2 + s.ph) * 6}deg)`;
    });
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------- the engineer cat (walks along the bottom of the screen, tells jokes, wears accessories) ----------
function catHTML() {
  return `<button class="robot cat-eng" aria-label="החתולה המהנדסת – לחצו לבדיחה">
    <svg viewBox="0 0 140 160" aria-hidden="true">
      <path class="ctail" d="M104,128 q34,-6 28,-40 q-3,-12 -10,-8" stroke="#ff9f43" stroke-width="10" fill="none" stroke-linecap="round"/>
      <ellipse cx="70" cy="122" rx="36" ry="30" fill="#ff9f43" stroke="#2d3454" stroke-width="4"/>
      <ellipse cx="70" cy="128" rx="20" ry="18" fill="#ffe0bd"/>
      <rect x="44" y="96" width="52" height="26" rx="6" fill="#2d6bd6" stroke="#2d3454" stroke-width="3"/><rect x="62" y="102" width="16" height="10" rx="2" fill="#ffc83c" stroke="#2d3454" stroke-width="2"/>
      <path d="M48,96 L56,82 M92,96 L84,82" stroke="#2d6bd6" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="50" cy="150" rx="13" ry="8" fill="#ff9f43" stroke="#2d3454" stroke-width="3"/><ellipse cx="90" cy="150" rx="13" ry="8" fill="#ff9f43" stroke="#2d3454" stroke-width="3"/>
      <g class="carm"><path d="M104,112 q18,-6 20,-24" stroke="#ff9f43" stroke-width="9" fill="none" stroke-linecap="round"/>
        <g transform="translate(124,86) rotate(20)"><rect x="-3" y="-2" width="6" height="26" rx="2" fill="#9aa6c2" stroke="#2d3454" stroke-width="2"/><path d="M-9,-14 h18 v10 l-5,2 v-6 h-8 v6 l-5,-2 Z" fill="#9aa6c2" stroke="#2d3454" stroke-width="2"/></g></g>
      <path d="M36,44 L30,8 L58,28 Z M104,44 L110,8 L82,28 Z" fill="#ff9f43" stroke="#2d3454" stroke-width="4" stroke-linejoin="round"/>
      <path d="M38,36 L35,18 L50,30 Z M102,36 L105,18 L90,30 Z" fill="#ffc2d1"/>
      <circle cx="70" cy="60" r="36" fill="#ff9f43" stroke="#2d3454" stroke-width="4"/>
      <path d="M58,28 q12,-6 24,0 M54,36 q16,-8 32,0" stroke="#e07b1f" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <g class="ceyes"><ellipse cx="56" cy="58" rx="7" ry="9" fill="#3cb371"/><ellipse cx="84" cy="58" rx="7" ry="9" fill="#3cb371"/>
        <ellipse cx="56" cy="59" rx="2.5" ry="7" fill="#2d3454"/><ellipse cx="84" cy="59" rx="2.5" ry="7" fill="#2d3454"/><circle cx="58" cy="54" r="2" fill="#fff"/><circle cx="86" cy="54" r="2" fill="#fff"/></g>
      <path d="M66,70 h8 l-4,5 Z" fill="#f05478"/>
      <path d="M70,75 q-5,6 -10,2 M70,75 q5,6 10,2" stroke="#2d3454" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <path d="M44,70 h-18 M44,76 h-16 M96,70 h18 M96,76 h16" stroke="#2d3454" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M34,40 Q70,8 106,40 L102,44 Q70,26 38,44 Z" fill="#ffc83c" stroke="#2d3454" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="64" y="18" width="12" height="8" rx="3" fill="#fff6c4" stroke="#2d3454" stroke-width="2"/>
      <g class="acc"></g>
    </svg></button>
    <div class="bunny-hint robot-hint">לחצו עליי! 🐱</div>
    <div class="mole-bubble space-bubble" hidden><div class="mb-setup"></div><div class="mb-punch"></div></div>`;
}
function availableJokes() {
  const out = [];
  STATIONS.forEach((st, i) => { if (hasContent(st) && unlocked(i) && JOKES[st.id]) JOKES[st.id].forEach((j, k) => out.push({ id: `${st.id}:${k}`, j })); });
  return out;
}
let catLoop = 0;
function startCat() {
  const a = $('.cat-eng'), bubble = $('.space-bubble'), hint = $('.robot-hint'); if (!a) return;
  applyAcc('cat', a);
  const myLoop = ++catLoop;
  let x = innerWidth * 0.3, dir = 1, pause = 0, t = 0;
  const step = () => {
    if (myLoop !== catLoop || !document.body.contains(a)) return;
    const r = a.getBoundingClientRect(), maxX = innerWidth - r.width;
    const ground = (bubble.hidden ? innerHeight - 8 : bubble.getBoundingClientRect().top - 6) - r.height;
    t++;
    if (pause > 0) pause--; else { x += dir * 1.1; if (x < 0) { x = 0; dir = 1; pause = 70; } if (x > maxX) { x = maxX; dir = -1; pause = 70; } if (Math.random() < 0.005) pause = 100; }
    a.style.transform = `translate(${x}px, ${ground + (pause ? 0 : Math.abs(Math.sin(t / 5)) * -4)}px) scaleX(${-dir})`;
    if (hint && !hint.hidden) hint.style.transform = `translate(${x + r.width / 2}px, ${ground - 18}px) translateX(-50%)`;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  if (!P.jokes) P.jokes = [];
  if (P.jokes.length) hint.hidden = true;
  let timer = null;
  const say = (setup, punch, cls = '') => {
    clearTimeout(timer); bubble.hidden = false; bubble.className = 'mole-bubble space-bubble ' + cls;
    $('.mb-setup', bubble).textContent = setup;
    const pEl = $('.mb-punch', bubble); pEl.textContent = ''; pEl.classList.remove('show');
    if (punch) timer = setTimeout(() => { pEl.textContent = punch; pEl.classList.add('show'); Sound.good(); a.classList.add('laugh'); setTimeout(() => a.classList.remove('laugh'), 1200); }, 2300);
  };
  a.onclick = () => {
    hint.hidden = true;
    if (accTap('cat', a, 'החתולה', 'קיבלה')) return;
    Sound.pop(); a.classList.remove('boing'); void a.offsetWidth; a.classList.add('boing');
    const avail = availableJokes(), next = avail.find(j => !P.jokes.includes(j.id));
    if (next) { P.jokes.push(next.id); save(); say(next.j[0], next.j[1]); accHint('cat', P.jokes.length, 'החתולה'); }
    else if (avail.length < Object.values(JOKES).flat().length) say('שמעתם את כל הבדיחות שלי בינתיים! 😸', 'יש לי עוד – סיימו את השלב הבא ואספר לכם! 🛠️', 'more');
    else { P.jokes = []; save(); say('מיאו! שמעתם את כל 60 הבדיחות שלי! 🏆', 'לחצו שוב – ואתחיל מההתחלה 🐱', 'more'); }
  };
  bubble.onclick = () => { bubble.hidden = true; clearTimeout(timer); };
}

// ---------- finale ----------
function finale(score, n, stars) {
  stopViewer();
  Sound.win(); setTimeout(() => Sound.win(), 700); confetti(200);
  const t = stats();
  h(`<div class="finale">
      <div class="st-wrap fin"><canvas class="st3d" aria-label="התחנה שבניתם"></canvas></div>
      <h1>העיר בחלל מוכנה! 🏙️</h1>
      <p class="sub" style="font-size:1.25rem">תכננתם את השיגורים, הרכבתם שלד, ריצפתם, עיצבתם חלונות סימטריים, קיפלתם ארגזים ומילאתם מכלים –<br>ועכשיו יש עיר שלמה בחלל!</p>
      <div class="result-stars">${starsHTML(stars)}</div>
      <p class="sub">${score} תשובות נכונות מתוך ${n} בבדיקה האחרונה · סה״כ ${totalStars()} ⭐ · ${ST().mods.length} מודולים · ${t.people} תושבים</p>
      <div class="row"><button class="btn green" data-go="#/build">🛠️ להמשיך לבנות</button><button class="btn" data-go="#/">לתחנה שלי 🛰️</button></div>
      ${donateLine()}
    </div>`);
  viewer3d = S3.viewer($('.st3d'), { dist: 30, spin: 0.008 });
  viewer3d.setFaces(stationFaces());
}
