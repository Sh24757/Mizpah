{
const A = Astronomy, $ = id => document.getElementById(id), D = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const wrap = a => ((a + 180) % 360 + 360) % 360 - 180;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const vecOf = (ra, de) => [Math.cos(de * D) * Math.cos(ra * D), Math.cos(de * D) * Math.sin(ra * D), Math.sin(de * D)];
// Language: L picks the wording, nm an object's name
let lang = 'en';
const L = (en, zh) => lang === 'zh' ? zh : en, nm = o => lang === 'zh' && o.zh || o.name;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const MIN = 6e4, HOUR = 36e5, DAY = 864e5;

// ---------- catalogue ----------
// Star colour from the B-V index, exaggerated a little so it can be seen
const tint = bv => {
  const s = [[-.3, [.62, .74, 1]], [0, [.80, .88, 1]], [.4, [1, .98, .95]], [.8, [1, .91, .74]], [1.2, [1, .80, .56]], [1.8, [1, .62, .40]]];
  let i = 1; while (i < s.length - 1 && bv > s[i][0]) i++;
  const t = clamp((bv - s[i - 1][0]) / (s[i][0] - s[i - 1][0]), 0, 1);
  return s[i][1].map((c, j) => lerp(s[i - 1][1][j], c, t));
};
const stars = SKY.stars.trim().split('\n').map(r => {
  const [hip, ra, de, mag, bv, des, con, name, zh] = r.split('|');
  return {kind: 'star', hip, mag: +mag, bv: +bv, des, con, name: name || (des && con ? `${des} ${SKY.con[con]?.gen || con}` : `HIP ${hip}`), proper: name, zh: zh || (!name && des && con ? `${ZH.con[con]} ${des}` : ''), known: !!zh, vec: vecOf(+ra, +de), rgb: tint(+bv)};
});
const byName = {}; for (const s of stars) if (s.proper && !byName[s.proper]) byName[s.proper] = s;
const cons = Object.entries(SKY.con).map(([id, c]) => ({kind: 'con', id, name: c.n, zh: ZH.con[id], en: c.en, rank: c.r, vec: vecOf(...c.at[0]), at: c.at.map(p => vecOf(...p)), lines: (c.l || []).map(l => l.map(p => vecOf(...p)))}));
const conOf = Object.fromEntries(cons.map(c => [c.id, c]));
const TYPES = {gc: 'Globular star cluster', oc: 'Open star cluster', pn: 'Planetary nebula', snr: 'Supernova remnant', s: 'Spiral galaxy', e: 'Elliptical galaxy', i: 'Irregular galaxy', sfr: 'Star-forming nebula', rn: 'Reflection nebula', pos: 'Group of stars'};
const deep = SKY.messier.map(([id, alt, type, mag, ra, de]) => ({kind: 'deep', id, name: alt ? `${alt} (${id})` : id, short: alt || id, zh: ZH.deep[id] ? `${ZH.deep[id]} (${id})` : '', zhShort: ZH.deep[id], type, mag, vec: vecOf(ra, de)}));
for (const [name, type, mag, ra, de] of [['Double Cluster', 'oc', 3.7, 34.9, 57.13], ['Omega Centauri', 'gc', 3.9, 201.7, -47.48], ['Carina Nebula', 'sfr', 1, 161.26, -59.87], ['Large Magellanic Cloud', 'i', .9, 80.9, -69.76], ['Small Magellanic Cloud', 'i', 2.7, 13.16, -72.8]])
  deep.push({kind: 'deep', name, short: name, zh: ZH.deep[name], zhShort: ZH.deep[name], type, mag, vec: vecOf(ra, de)});
const bodies = [['Sun', '#fff1c9'], ['Moon', '#efece2'], ['Mercury', '#d9c7b0'], ['Venus', '#fff8e2'], ['Mars', '#ff9a6b'], ['Jupiter', '#ffe6c4'], ['Saturn', '#f4d99a'], ['Uranus', '#a9e4e4'], ['Neptune', '#7fa8f0']]
  .map(([name, colour]) => ({kind: 'body', name, zh: ZH.body[name], colour, vec: [1, 0, 0], mag: 0}));
const body = Object.fromEntries(bodies.map(b => [b.name, b]));
const NAKED = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
for (const s of STOPS) {
  [s.zh, s.zhTool, s.zhText, s.zhTip] = ZH.stops[s.id];
  s.vec = s.at ? vecOf(...s.at) : byName[s.star].vec;
  s.lines = (s.shape || []).map(l => l.map(n => byName[n].vec));
}

// ---------- state ----------
const saved = (() => { try { return JSON.parse(localStorage.getItem('planetarium') || '{}'); } catch { return {}; } })();
const layers = Object.assign({lines: true, names: true, deep: true, milky: true, ground: true, grid: false, red: false, dark: '6.6'}, saved.layers);
let place = saved.place, mode = saved.mode === 'all' ? 'all' : 'evening', night, stops = [], observer, dateKey = null;
let t = Date.now(), cam = {az: 180, alt: 27, fov: 100}, sel = null, stopAt = -1, live = false, running = false, tween = null;
let W = 0, H = 0, dpr = 1, mid = [0, 0], half = 1, view = {}, rot, dirty = true, meteors = [], autoplay = false, speaking = false, autoTimer = 0;
lang = saved.lang || (/^zh/i.test(navigator.language || '') ? 'zh' : 'en');
const save = () => { try { localStorage.setItem('planetarium', JSON.stringify({place, layers, mode, lang})); } catch {} };

function guessPlace() {
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
  const all = Object.values(CITIES).flat(), prefer = {'Asia/Shanghai': 'Shanghai', 'America/New_York': 'New York', 'America/Los_Angeles': 'Los Angeles', 'America/Chicago': 'Chicago', 'Europe/Oslo': 'Oslo', 'America/Sao_Paulo': 'São Paulo', 'Asia/Kolkata': 'Delhi', 'Asia/Calcutta': 'Delhi', 'Africa/Johannesburg': 'Johannesburg', 'America/Toronto': 'Toronto', 'Asia/Saigon': 'Hanoi', 'Asia/Katmandu': 'Kathmandu'};
  let c = all.find(c => c[0] === prefer[tz]) || all.find(c => c[3] === tz);
  if (!c) { // same clock and same part of the world, else the same clock
    const off = -new Date().getTimezoneOffset() * MIN, same = all.filter(c => Math.abs(offset(Date.now(), c[3]) - off) < MIN);
    c = same.find(c => c[3].split('/')[0] === tz.split('/')[0]) || same[0] || all.find(c => c[0] === 'London');
  }
  return {name: c[0], lat: c[1], lon: c[2], tz: c[3], guess: true};
}

// ---------- clock ----------
const parts = (ms, tz) => Object.fromEntries(new Intl.DateTimeFormat('en-GB', {timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23'}).formatToParts(ms).map(p => [p.type, +p.value]));
function offset(ms, tz) { const p = parts(ms, tz); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000; }
const local = (y, m, d, h) => { const u = Date.UTC(y, m - 1, d, h); let x = u - offset(u, place.tz); return u - offset(x, place.tz); };
const hm = ms => new Intl.DateTimeFormat('en-GB', {timeZone: place.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(ms);
const day = (ms, o = {weekday: 'short', day: 'numeric', month: 'short'}) => new Intl.DateTimeFormat(L('en-GB', 'zh-CN'), {timeZone: place.tz, ...o}).format(ms);
const keyOf = ms => { const p = parts(ms, place.tz); return `${p.year}-${String(p.month).padStart(2, 0)}-${String(p.day).padStart(2, 0)}`; };

// ---------- astronomy ----------
const eqVec = (name, date) => { const v = A.Equator(name, date, observer, false, true).vec; return unit([v.x, v.y, v.z]); };
const rotation = date => A.Rotation_EQJ_HOR(date, observer).rot;
const apply = (m, v) => [0, 1, 2].map(i => m[0][i] * v[0] + m[1][i] * v[1] + m[2][i] * v[2]);
const hor = v => apply(rot, v);
const altOf = h => Math.asin(clamp(h[2], -1, 1)) / D, azOf = h => (Math.atan2(-h[1], h[0]) / D + 360) % 360;
const sunAlt = ms => altOf(apply(rotation(new Date(ms)), eqVec('Sun', new Date(ms))));

function findNight(noon) {
  const ms = x => x && x.date.getTime();
  // Lowest Sun of the night, then the crossings either side of it
  const mid = A.SearchHourAngle('Sun', observer, 12, new Date(noon), 1).time.date.getTime();
  const before = (alt, rs) => { const x = ms(rs ? A.SearchRiseSet('Sun', observer, -1, new Date(mid - DAY / 2), .5) : A.SearchAltitude('Sun', observer, -1, new Date(mid - DAY / 2), .5, alt)); return x; };
  const after = (alt, rs) => ms(rs ? A.SearchRiseSet('Sun', observer, 1, new Date(mid), .5) : A.SearchAltitude('Sun', observer, 1, new Date(mid), .5, alt));
  const n = {mid, low: sunAlt(mid), set: before(0, 1), rise: after(0, 1), dusk: before(-12), dawn: after(-12)};
  n.kind = n.set && n.rise ? 'normal' : n.low > -.8 ? 'sunny' : 'polar';
  if (n.kind !== 'normal') { n.set = mid - DAY / 2; n.rise = mid + DAY / 2; }
  if (n.low > -12) n.dusk = n.dawn = mid;           // never fully dark
  n.dusk ||= n.set; n.dawn ||= n.rise;              // dark right through
  n.from = n.kind === 'normal' ? n.set - HOUR : n.set; n.to = n.kind === 'normal' ? n.rise + HOUR : n.rise;
  n.samples = [];
  for (let x = n.from; x <= n.to; x += 10 * MIN) {
    const d = new Date(x), r = rotation(d);
    n.samples.push({ms: x, r, sun: altOf(apply(r, eqVec('Sun', d))), moon: altOf(apply(r, eqVec('Moon', d))), pos: Object.fromEntries(NAKED.concat('Moon').map(b => [b, eqVec(b, d)]))});
  }
  return n;
}
const path = o => night.samples.map(s => ({ms: s.ms, sun: s.sun, alt: altOf(apply(s.r, o.kind === 'body' ? s.pos[o.name] || o.vec : o.vec))}));

function setTime(ms) {
  t = ms;
  const d = new Date(t); rot = rotation(d);
  for (const b of bodies) b.vec = eqVec(b.name, d);
  dirty = true;
}
let illumAt = -1e15, moonLit = 0, moonPhase = 0;
function setBrightness() {
  if (Math.abs(t - illumAt) < HOUR) return; illumAt = t;
  for (const b of bodies) { const i = A.Illumination(b.name, new Date(t)); b.mag = i.mag; b.lit = i.phase_fraction; b.angle = i.phase_angle; b.dist = i.geo_dist; }
  moonLit = body.Moon.lit; moonPhase = A.MoonPhase(new Date(t));
}

// ---------- words ----------
const compass = az => L(['north', 'north-northeast', 'northeast', 'east-northeast', 'east', 'east-southeast', 'southeast', 'south-southeast', 'south', 'south-southwest', 'southwest', 'west-southwest', 'west', 'west-northwest', 'northwest', 'north-northwest'], ['北', '东北偏北', '东北', '东北偏东', '东', '东南偏东', '东南', '东南偏南', '南', '西南偏南', '西南', '西南偏西', '西', '西北偏西', '西北', '西北偏北'])[Math.round(az / 22.5) % 16];
const height = a => lang === 'zh' ? (a < 13 ? '很低，离地平线约一拳高' : a < 60 ? `离地平线约${'零一两三四五六'[Math.round(a / 10)]}拳高` : '很高，过了半空') : a < 0 ? 'below the horizon' : a > 72 ? 'almost overhead' : a < 13 ? 'very low, about a fist above the horizon' : a < 60 ? `about ${['', 'one fist', 'two fists', 'three fists', 'four fists', 'five fists', 'six fists'][Math.round(a / 10)]} above the horizon` : 'high up, more than halfway to overhead';
const whereIs = v => { const h = hor(v), a = altOf(h); return a > 72 ? L('Almost overhead', '几乎就在头顶') : a < 0 ? L('Below the horizon', '在地平线以下') : L(`Look ${compass(azOf(h))}, ${height(a)}`, `朝${compass(azOf(h))}看，${height(a)}`); };
const phaseName = p => lang === 'zh' ? (p < 7 || p > 353 ? '新月' : p < 83 ? '蛾眉月' : p < 97 ? '上弦月' : p < 173 ? '盈凸月' : p < 187 ? '满月' : p < 263 ? '亏凸月' : p < 277 ? '下弦月' : '残月') : p < 7 || p > 353 ? 'new Moon' : p < 83 ? 'waxing crescent' : p < 97 ? 'first quarter' : p < 173 ? 'waxing gibbous' : p < 187 ? 'full Moon' : p < 263 ? 'waning gibbous' : p < 277 ? 'last quarter' : 'waning crescent';
const conAt = v => { const ra = (Math.atan2(v[1], v[0]) / D + 360) % 360 / 15; const c = A.Constellation(ra, Math.asin(v[2]) / D); return {name: c.name, zh: ZH.con[c.symbol]}; };
const light = au => { const m = au * 499.005 / 60; return m < 90 ? `${Math.round(m)} ${L('minutes', '分钟')}` : `${(m / 60).toFixed(1)} ${L('hours', '小时')}`; };
const near = (v, w) => Math.acos(clamp(dot(v, w), -1, 1)) / D;

function planetText(name) {
  const b = body[name], c = nm(conAt(b.vec)), pc = Math.round(b.lit * 100);
  const closing = name === 'Mars' && A.Illumination('Mars', new Date(t + 5 * DAY)).geo_dist < b.dist, tilt = Math.abs(ringTilt());
  if (lang === 'zh') return {
    Mercury: `五颗亮行星里最难看到的一颗。它从不离开太阳太远，只在曙暮光中露面一小会儿。现在朝向我们的一面有 ${pc}% 被照亮。`,
    Venus: `夜空中除了月亮，没有什么比金星更亮。它的云层把照上去的阳光大部分都反射了出来。它和月亮一样有圆缺，今晚被照亮 ${pc}%。古人傍晚见到它叫“长庚”，清晨见到它叫“启明”。`,
    Mars: `锈红色来自富含铁的尘土，古人叫它“荧惑”。${b.dist < .8 ? '它现在离我们很近，正是观赏的好季节。' : b.dist < 1.5 ? '它现在离我们不远不近。' : '它现在离我们很远，在望远镜里又小又不起眼。'}它和地球的距离正在${closing ? '缩短，接下来几周会越来越亮' : '拉大，接下来几周会慢慢变暗'}。`,
    Jupiter: '最大的行星，质量超过其他所有行星的总和。上面圆形视野里的四颗卫星，就在它们今晚真实的位置上。1610 年，伽利略发现这几个小点每晚都在挪动，由此明白它们绕着木星转，而不是绕着我们。',
    Saturn: `一颗稳定的淡金色光点。放大 25 倍左右的望远镜就能看出它不是圆的。这段时间土星环${tilt < 3 ? '几乎侧对着我们，像一条细线横穿圆盘' : `朝我们倾斜 ${tilt.toFixed(0)}°`}。`
  }[name] + `它现在在${c}，光走到这里用了 ${light(b.dist)}。`;
  const s = {
    Mercury: `The hardest of the bright planets to catch. It never strays far from the Sun, so it only shows for a short while in twilight. Right now ${pc}% of the side facing us is lit.`,
    Venus: `Nothing in the night sky but the Moon outshines Venus. Its clouds reflect most of the sunlight that lands on them. It goes through phases like the Moon, and tonight it is ${pc}% lit.`,
    Mars: `Its rusty colour comes from iron-rich dust. ${b.dist < .8 ? 'It is near us at the moment, so this is a good season to look.' : b.dist < 1.5 ? 'It is a middling distance away at the moment.' : 'It is far away at the moment, so it is small and modest in a telescope.'} The gap between us is ${A.Illumination('Mars', new Date(t + 5 * DAY)).geo_dist < b.dist ? 'shrinking, so it will brighten' : 'growing, so it will fade'} over the coming weeks.`,
    Jupiter: `The largest planet, with more mass than all the others together. The four moons in the view above are where they really are tonight; Galileo saw the same dots shift from night to night in 1610 and realised they were circling Jupiter, not us.`,
    Saturn: `A steady, pale gold light. Any telescope from about 25× shows that it is not round. The rings are ${Math.abs(ringTilt()) < 3 ? 'almost edge-on to us, a thin line across the disc' : `tipped ${Math.abs(ringTilt()).toFixed(0)}° toward us`} this season.`
  }[name];
  return `${s} It is in ${c}, and its light took ${light(b.dist)} to get here.`;
}
const zhTip = {
  Mercury: '要找一处平坦开阔的地平线。太阳完全落下之前，千万不要用望远镜去扫。',
  Venus: '它亮得常被当成飞机。如果它一动不动，那就是金星。',
  Mars: '恒星会眨眼，行星的光很稳。这是分辨火星和橙色恒星最快的办法。',
  Jupiter: '把胳膊肘撑在结实的东西上，普通双筒望远镜就能看到它的卫星。',
  Saturn: '双筒望远镜看土星环还差一点，值得为它借一台天文望远镜。'
};
const planetTip = {
  Mercury: 'You need a flat, clear horizon. Never sweep with binoculars until the Sun has fully set.',
  Venus: 'It is bright enough to be mistaken for an aircraft. If it does not move, it is Venus.',
  Mars: 'Planets shine steadily while stars twinkle. That is the quickest way to tell Mars from an orange star.',
  Jupiter: 'Ordinary binoculars show the moons if you brace your elbows on something solid.',
  Saturn: 'Binoculars are not quite enough for the rings, so this is the one to borrow a telescope for.'
};
function moonText() {
  const d = new Date(t), full = A.SearchMoonPhase(180, new Date(t - 1.2 * DAY), 31).date.getTime(), neu = A.SearchMoonPhase(0, d, 31).date.getTime();
  const gap = keyOf(full) === keyOf(t) ? 'It is exactly full tonight' : full < t ? `It was full on ${day(full)}` : `It is next full on ${day(full)}`;
  const close = NAKED.map(n => [n, near(body[n].vec, body.Moon.vec)]).sort((a, b) => a[1] - b[1])[0];
  const lit = Math.round(moonLit * 100);
  if (lang === 'zh') return `${phaseName(moonPhase)}，照亮了 ${lit}%。${keyOf(full) === keyOf(t) ? '今晚正好是满月' : full < t ? `${day(full)}刚满月` : `下次满月是${day(full)}`}，下次新月是${day(neu)}。${lit > 85 ? '阳光几乎正对着照下来，影子很少，适合看暗色的“月海”，还有南边第谷环形山向四周射出的亮纹。' : '最好看的是明暗交界的地方，太阳正在那里升起或落下，每座环形山都拖着长长的影子。'}${close[1] < 9 ? `${close[1] < 1.5 ? '紧挨着它' : `离它约 ${Math.round(close[1])}°`}的那颗亮星是${nm(body[close[0]])}。` : ''}`;
  return `A ${phaseName(moonPhase).replace(/ Moon$/, '')} Moon, ${lit}% lit. ${gap}, and new on ${day(neu)}. ${lit > 85 ? 'With the Sun shining straight down on it there are few shadows, so look for the dark lava plains and the bright rays around the crater Tycho in the south.' : 'The best detail is along the line between light and dark, where the Sun is rising or setting and every crater throws a long shadow.'}${close[1] < 9 ? ` The bright light ${close[1] < 1.5 ? 'right beside it' : `${Math.round(close[1])}° away`} is ${close[0]}.` : ''}`;
}

// ---------- tour ----------
function bodyStop(name) {
  return {id: name.toLowerCase(), name: name === 'Moon' ? 'The Moon' : name, zh: ZH.body[name], body: body[name], kind: 'body', rank: name === 'Mercury' ? 10 : 14, min: name === 'Mercury' ? 7 : name === 'Venus' ? 8 : 12, sun: name === 'Moon' || name === 'Venus' || name === 'Jupiter' ? -4 : name === 'Mercury' ? -6 : -8, fov: 48, tool: {Moon: 'Eyes, better in binoculars', Jupiter: 'Eyes; binoculars for its moons', Saturn: 'Eyes; a telescope for the rings', Venus: 'Eyes; a telescope for the phase'}[name] || 'Eyes only', zhTool: {Moon: '肉眼，双筒望远镜更好', Jupiter: '肉眼；看卫星用双筒望远镜', Saturn: '肉眼；看光环用天文望远镜', Venus: '肉眼；看圆缺用天文望远镜'}[name] || '肉眼即可', get vec() { return this.body.vec; }};
}
function buildTour() {
  const isNow = dateKey === null && Date.now() > night.set && Date.now() < night.rise;
  let a, b;
  if (mode === 'all') { a = night.set; b = night.rise; }
  else if (isNow && Date.now() > night.dusk) { a = Math.min(Date.now(), night.dawn - HOUR); b = Math.min(a + 3 * HOUR, night.rise); }
  else if (night.kind === 'polar') { a = night.set + 6 * HOUR; b = a + 4 * HOUR; }
  else { a = night.set; b = Math.min(night.dusk + 3 * HOUR, night.rise); }
  const p = parts(night.mid, place.tz);
  const showers = SHOWERS.filter(s => [p.year - 1, p.year, p.year + 1].some(y => Math.abs(Date.UTC(y, s.peak[0] - 1, s.peak[1] + 1) - night.mid) <= (s.days + .5) * DAY))
    .map(s => ({...s, kind: 'shower', vec: vecOf(...s.at), lines: [], rank: 12, min: 12, sun: -12, fov: 85, tool: 'Eyes only, wide open sky', zh: ZH.showers[s.id][0], zhFrom: ZH.showers[s.id][1], zhTool: '肉眼，视野越开阔越好'}));
  const moonUp = moonLit > .5;
  const pick = [...['Moon', ...NAKED].map(bodyStop), ...showers, ...STOPS].map(s => {
    const o = s.body || s, min = s.min || 15, ok = path(o).filter((q, i) => q.ms >= a - 5 * MIN && q.ms <= b && q.alt >= min && q.sun <= (s.sun || -11) && !(s.name === 'The Moon' && moonLit < .01));
    if (!ok.length) return null;
    // As soon as it is well placed, not necessarily its very highest. A meteor radiant is best when highest.
    const top = Math.max(...ok.map(q => q.alt)), best = ok.find(q => q.alt >= Math.min(top * (s.kind === 'shower' ? 1 : .85), 62));
    const washed = s.faint && moonUp && night.samples.find(q => q.ms === best.ms).moon > 0;
    return {stop: s, ms: Math.max(best.ms, a), alt: best.alt, washed, score: s.rank + Math.min(top, 60) / 30 - (washed ? 4 : 0)};
  }).filter(Boolean).sort((x, y) => y.score - x.score).slice(0, mode === 'all' ? 14 : 9);
  stops = pick.sort((x, y) => x.ms - y.ms);
}
const bestOpening = () => [...stops].sort((x, y) => y.score - x.score)[0];

function reload(first) {
  observer = new A.Observer(place.lat, place.lon, 0);
  const now = Date.now(); let noon;
  if (dateKey) { const [y, m, d] = dateKey.split('-').map(Number); noon = local(y, m, d, 12); }
  else { const p = parts(now, place.tz); noon = local(p.year, p.month, p.day, 12); if (now < noon) { // small hours belong to last night until the Sun is up
      noon -= DAY; night = findNight(noon); if (now > night.rise) noon += DAY; } }
  night = findNight(noon); illumAt = -1e15;
  live = false; running = false; stopAt = -1; sel = null;
  setTime(clamp(night.dusk + 45 * MIN, night.from, night.dawn)); setBrightness(); buildTour();
  if (!dateKey && now > night.dusk && now < night.dawn) { setTime(now); live = true; }
  else if (stops.length) setTime(Math.max(t, night.kind === 'polar' ? stops[0].ms : t));
  const h = stops.length && hor(bestOpening().stop.vec);
  cam = {az: h ? azOf(h) : place.lat < 0 ? 0 : 180, alt: h ? clamp(altOf(h) * .6, 24, 36) : 27, fov: 100};
  heading();
  overview(); if (!first) save();
}
function heading() {
  const now = Date.now(), noon = night.mid - 12 * HOUR, other = dateKey && dateKey !== keyOf(now);
  const name = place.name ? L(place.name, ZH.city[place.name]) : `${Math.abs(place.lat).toFixed(1)}°${place.lat < 0 ? 'S' : 'N'} ${Math.abs(place.lon).toFixed(1)}°${place.lon < 0 ? 'W' : 'E'}`;
  $('title').textContent = L(`${other ? 'The sky' : 'Tonight'} over ${name}`, other ? `${name}的星空` : `今夜${name}的星空`);
  document.title = L("Tonight's sky planetarium", '今夜星空天文馆');
  $('place').textContent = `${day(noon)}${place.guess ? L(', guessed from your time zone. Change', '，按你的时区推测。更改') : L('. Change place or date', '。更改地点或日期')}`;
  $('time').min = 0; $('time').max = Math.round((night.to - night.from) / MIN);
  $('paint').style.background = `linear-gradient(90deg,${night.samples.filter((s, i, a) => i % 3 === 0 || i === a.length - 1).map(s => { const c = air(s.sun); return `${css(c.zen.map((z, i) => lerp(z, c.glow[i], .45) * 1.25))} ${((s.ms - night.from) / (night.to - night.from) * 100).toFixed(1)}%`; })})`;
  $('set').textContent = night.kind === 'normal' ? `${L('Sunset', '日落')} ${hm(night.set)}` : night.kind === 'sunny' ? L('The Sun does not set', '太阳不落') : L('The Sun does not rise', '太阳不升');
  $('rise').textContent = night.kind === 'normal' ? `${L('Sunrise', '日出')} ${hm(night.rise)}` : '';
}

// ---------- sky colour ----------
const AIR = [ // Sun altitude, overhead, horizon, horizon on the Sun's side
  [-18, [.016, .058, .098], [.055, .160, .205], [.060, .170, .215]], [-12, [.022, .080, .135], [.085, .200, .250], [.200, .250, .270]],
  [-6, [.060, .170, .280], [.230, .360, .430], [.820, .440, .330]], [0, [.180, .390, .580], [.560, .660, .700], [.980, .640, .430]], [10, [.170, .430, .680], [.620, .790, .870], [.760, .850, .880]]];
function air(s) {
  let i = 1; while (i < AIR.length - 1 && s > AIR[i][0]) i++;
  const f = clamp((s - AIR[i - 1][0]) / (AIR[i][0] - AIR[i - 1][0]), 0, 1), m = j => AIR[i][j].map((c, n) => lerp(AIR[i - 1][j][n], c, f));
  return {zen: m(1), hor: m(2), glow: m(3)};
}
const css = c => `rgb(${c.map(x => Math.round(clamp(x, 0, 1) * 255))})`;
const limit = sa => { const base = +layers.dark, moon = altOf(hor(body.Moon.vec)) > 0 ? moonLit ** 3 * Math.max(0, base - 4.6) * .55 : 0;
  return Math.min(base - moon + clamp(Math.log2(100 / cam.fov) * .5, 0, 1.4), 7) - (sa > -15 ? Math.pow((sa + 15) / 15, 1.25) * 7.5 : 0); };

// ---------- projection ----------
function setView() {
  const a = cam.az * D, e = cam.alt * D;
  view.F = [Math.cos(e) * Math.cos(a), -Math.cos(e) * Math.sin(a), Math.sin(e)];
  view.R = [-Math.sin(a), -Math.cos(a), 0];
  view.U = [-Math.sin(e) * Math.cos(a), Math.sin(e) * Math.sin(a), Math.cos(e)];
  view.k = half / (2 * Math.tan(cam.fov * D / 4));
}
const project = h => { const f = 1 + dot(h, view.F); if (f < .15) return null; const s = 2 * view.k / f; return [mid[0] + dot(h, view.R) * s, mid[1] - dot(h, view.U) * s]; };
const inside = (p, m = 0) => p && p[0] > -m && p[1] > -m && p[0] < W + m && p[1] < H + m;
const fromAltAz = (alt, az) => [Math.cos(alt * D) * Math.cos(az * D), -Math.cos(alt * D) * Math.sin(az * D), Math.sin(alt * D)];
function resize() {
  const r = $('app').getBoundingClientRect(), pa = $('panel').getBoundingClientRect(), ba = $('bar').getBoundingClientRect(), he = $('head').getBoundingClientRect();
  W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
  for (const c of [$('gl'), $('ov')]) { const w = Math.round(W * dpr), h = Math.round(H * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
  const right = pa.left > r.left + 5 ? pa.left - r.left : W, top = Math.min(he.bottom - r.top, H * .16), bot = ba.top - r.top;
  mid = [right / 2, (top * .5 + bot) / 2]; half = Math.sqrt(right * Math.max(bot, 80)) / 2; dirty = true;
}

// ---------- 2D layer ----------
const ov = $('ov').getContext('2d');
let sky = null; try { sky = makeSky($('gl'), stars, SKY.milkyWay); } catch (e) { console.warn('WebGL sky unavailable', e); }
if (sky) sky.onchange = () => { dirty = true; };
let picks = [];
function text(s, x, y, {size = 13, colour = '#c8d6d6', align = 'left', weight = 400, font = '"Nunito Sans",sans-serif', boxes, force} = {}) {
  ov.font = `${weight} ${size}px ${font}`; ov.textAlign = align; ov.textBaseline = 'middle';
  if (boxes) {
    const w = ov.measureText(s).width, l = align === 'center' ? x - w / 2 : x, b = [l - 3, y - size * .65, l + w + 3, y + size * .65];
    if (!force && boxes.some(c => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1])) return false;
    boxes.push(b);
  }
  ov.lineWidth = 3; ov.strokeStyle = '#04101a88'; ov.lineJoin = 'round'; ov.strokeText(s, x, y);
  ov.fillStyle = colour; ov.fillText(s, x, y); return true;
}
function line(pts, ground = layers.ground) {
  ov.beginPath(); let pen = false;
  for (const h of pts) { const p = (!ground || h[2] > .005) && project(h); if (!p) { pen = false; continue; } pen ? ov.lineTo(...p) : ov.moveTo(...p); pen = true; }
  ov.stroke();
}
// Screen angle, clockwise from right, of the direction from h toward another horizontal vector
function bearing(h, to) {
  const c = dot(h, to), q = unit(to.map((x, i) => x - h[i] * c)), a = project(h), b = project(unit(h.map((x, i) => x + q[i] * .002)));
  return a && b ? Math.atan2(b[1] - a[1], b[0] - a[0]) : 0;
}
// Lunar seas and rayed craters: latitude, longitude, radius in degrees, stretch
const SEAS = [[33, -16, 18], [28, 18, 11], [8, 31, 13], [-6, 51, 11], [-15, 35, 6], [17, 59, 8], [18, -57, 17], [40, -58, 10], [2, -48, 13], [-10, -23, 9], [-24, -39, 7], [-21, -17, 11], [56, 0, 6], [57, -25, 6], [55, 24, 5], [13, 4, 6], [19, 25, 9], [20, -38, 14], [-3, 40, 9], [-13, -33, 8], [6, 20, 8]];
const RAYS = [[-43, -11, 4], [10, -20, 3], [8, -38, 2], [24, -47, 2.4]];
function moonDisc(c, x, y, r, toSun, phase, north) {
  c.save(); c.translate(x, y); c.fillStyle = '#26343c'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.save(); c.rotate(toSun); c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
  c.ellipse(0, 0, Math.abs(Math.cos(phase * D)) * r, r, 0, Math.PI / 2, -Math.PI / 2, phase > 90); c.closePath(); c.restore();
  c.clip(); c.rotate(north + Math.PI / 2);
  const g = c.createRadialGradient(0, 0, r * .3, 0, 0, r); g.addColorStop(0, '#f6f2e6'); g.addColorStop(1, '#d5d0c2'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r);
  const blob = ([la, lo, s], col) => { const cl = Math.cos(la * D), px = cl * Math.sin(lo * D) * r, py = -Math.sin(la * D) * r, z = cl * Math.cos(lo * D), d = Math.hypot(px, py) || 1;
    c.save(); c.translate(px, py); c.rotate(Math.atan2(py, px)); c.scale(Math.max(z, .25), 1); const R = Math.sin(s * D) * r * 1.18, g = c.createRadialGradient(0, 0, R * .55, 0, 0, R); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); c.restore(); };
  // One path for all the seas, so they run together; three sizes give them a soft shore
  for (const [k, a] of r > 40 ? [[1.3, .16], [1.17, .24], [1.02, .28]] : [[1.2, .55]]) {
    c.beginPath();
    for (const [la, lo, s] of SEAS) { const cl = Math.cos(la * D), px = cl * Math.sin(lo * D) * r, py = -Math.sin(la * D) * r, z = Math.max(cl * Math.cos(lo * D), .25), R = Math.sin(s * D) * r * k, w = Math.atan2(py, px); c.moveTo(px + Math.cos(w) * R * z, py + Math.sin(w) * R * z); c.ellipse(px, py, R * z, R, w, 0, 7); }
    c.fillStyle = `rgba(98,106,110,${a})`; c.fill();
  }
  if (r > 40) { c.strokeStyle = '#fffdf23a'; c.lineWidth = r * .022; const x0 = -.14 * r, y0 = .68 * r; c.beginPath(); for (const [a, l] of [[.3, .5], [1.1, .3], [2.5, .28], [3.3, .45], [3.9, .7], [4.5, .6], [5.1, .95], [5.8, .55]]) { c.moveTo(x0, y0); c.lineTo(x0 + Math.cos(a) * l * r, y0 + Math.sin(a) * l * r); } c.stroke(); }
  if (r > 14) for (const s of RAYS) { blob([s[0], s[1], s[2] * 2.2], '#fffdf433'); blob([s[0], s[1], s[2] * .8], '#fffef8'); }
  c.restore();
}
const toRed = (c, w, h) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#ff4a33b8'; c.fillRect(0, 0, w, h); c.restore(); };

function overlay(sa) {
  ov.setTransform(dpr, 0, 0, dpr, 0, 0); ov.clearRect(0, 0, W, H); picks = [];
  const boxes = [], hd = $('title').parentNode.getBoundingClientRect(), up = h => !layers.ground || h[2] > .004, stop = stopAt >= 0 ? stops[stopAt].stop : null, zoom = 100 / cam.fov;
  const hot = stop?.con || (sel?.kind === 'con' ? sel.id : sel?.con), lim = limit(sa), night01 = clamp((-sa - 2) / 8, .0, 1), small = Math.min(W, 700) < 480;
  if (!sky) plain(sa, lim);
  boxes.push([0, 0, hd.right - hd.left + 24, hd.bottom - $('app').getBoundingClientRect().top]); // keep labels off the title
  const focus = stop ? stop.body || stop : sel, fh = focus && hor(focus.vec), fp = fh && project(fh);
  if (layers.grid) {
    ov.lineWidth = 1; ov.strokeStyle = '#8fb3ba44';
    for (let a = layers.ground ? 0 : -60; a <= 75; a += 15) line(Array.from({length: 121}, (_, i) => fromAltAz(a || .5, i * 3)));
    for (let z = 0; z < 360; z += 30) line(Array.from({length: 40}, (_, i) => fromAltAz(i * 4 - 75, z)));
    for (let a = 15; a <= 75; a += 15) { const p = project(fromAltAz(a, Math.round(cam.az / 30) * 30)); if (inside(p)) text(`${a}°`, p[0] + 4, p[1] - 8, {colour: '#8fb3ba', boxes}); }
    const ob = 23.439 * D, ec = i => hor([Math.cos(i * D), Math.sin(i * D) * Math.cos(ob), Math.sin(i * D) * Math.sin(ob)]);
    ov.strokeStyle = '#ffd08a88'; ov.setLineDash([6, 6]); line(Array.from({length: 181}, (_, i) => ec(i * 2))); ov.setLineDash([]);
    for (let i = 0; i < 360; i += 10) { const h = ec(i), p = up(h) && project(h); if (inside(p, -60) && text(L('Ecliptic', '黄道'), p[0], p[1] - 12, {colour: '#ffd08a', boxes, align: 'center'})) break; }
  }
  if (layers.lines && night01 > .05) for (const c of cons) {
    const on = c.id === hot; if (!on && !inside(project(hor(c.vec)), 500)) continue;
    ov.strokeStyle = on ? '#ffb3a4' : '#8fc0c6'; ov.lineWidth = on ? 1.8 : 1; ov.globalAlpha = (on ? .85 : hot ? .2 : .36) * night01;
    for (const l of c.lines) line(l.map(hor));
  }
  if (stop?.lines?.length) { ov.globalAlpha = night01; ov.strokeStyle = '#ff8370'; ov.lineWidth = 2.4; for (const l of stop.lines) line(l.map(hor)); }
  ov.globalAlpha = 1;
  const labelled = new Set();
  if (fp && up(fh) && inside(fp, 40)) {
    const moony = focus === body.Moon, r = moony ? Math.max(13, .26 * D * view.k) + 9 : stop?.lines?.length ? 0 : 17;
    if (r) { ov.strokeStyle = '#ff8370'; ov.lineWidth = 2; for (let i = 0; i < 4; i++) { ov.beginPath(); ov.arc(...fp, r, i * Math.PI / 2 + .35, i * Math.PI / 2 + 1.22); ov.stroke(); } }
    const n = stop ? nm(stop) : lang === 'zh' && focus.zhShort || (lang === 'en' && focus.short) || nm(focus);
    text(n, fp[0], fp[1] + Math.max(r, 12) + 14, {size: 16, weight: 700, colour: '#fff', align: 'center', boxes, force: true}); labelled.add(focus.name); if (stop?.star) labelled.add(stop.star);
  }
  // Compass
  for (const [i, n] of ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].entries()) {
    const p = project(fromAltAz(layers.ground ? -3.2 : 0, i * 45)); if (inside(p, 20)) text(L(n, ['北', '东北', '东', '东南', '南', '西南', '西', '西北'][i]), p[0], p[1], {size: i % 2 ? 14 : 20, weight: 600, font: '"Josefin Sans",sans-serif', colour: i % 2 ? '#c8d6d6' : '#ff9c8c', align: 'center', boxes});
  }
  // Planets, Sun and Moon
  for (const b of bodies) {
    const h = hor(b.vec), p = up(h) && project(h); if (!inside(p, 60)) continue;
    if (b.name === 'Moon') { const r = Math.max(small ? 10 : 12, .26 * D * view.k); const ax = A.RotationAxis('Moon', new Date(t)).north; ov.globalAlpha = sa > -3 ? .85 : 1; if (moonLit > .01 || sel === b) moonDisc(ov, ...p, r, bearing(h, hor(body.Sun.vec)), b.angle, bearing(h, hor(unit([ax.x, ax.y, ax.z])))); ov.globalAlpha = 1; }
    else if (b.name === 'Sun') { if (!sky) { ov.fillStyle = '#fff4d0'; ov.beginPath(); ov.arc(...p, 12, 0, 7); ov.fill(); } }
    else {
      if (b.mag > lim && zoom < 3 && sel !== b) continue;
      if (b.mag > lim && sa > -8) continue;
      const r = clamp(3.6 - b.mag * .55, 1.6, 6), g = ov.createRadialGradient(...p, 0, ...p, r * 3.4);
      g.addColorStop(0, b.colour); g.addColorStop(.28, b.colour + 'cc'); g.addColorStop(1, b.colour + '00'); ov.fillStyle = g; ov.beginPath(); ov.arc(...p, r * 3.4, 0, 7); ov.fill();
      ov.fillStyle = '#fff'; ov.globalAlpha = .85; ov.beginPath(); ov.arc(...p, r * .6, 0, 7); ov.fill(); ov.globalAlpha = 1;
    }
    picks.push([b, p, 26]);
    if (layers.names && !labelled.has(b.name) && (b.mag < 5 || zoom > 3)) text(nm(b), p[0] + (b.name === 'Moon' ? 20 : 13), p[1], {size: 15, weight: 600, colour: '#fff6e4', boxes});
  }
  // Named stars
  for (const s of stars) {
    if (s.mag > lim + .2 || s.mag > 1.7 + zoom * 1.6) break;
    const h = hor(s.vec), p = up(h) && project(h); if (!inside(p)) continue;
    picks.push([s, p, 16]);
    if (layers.names && s.proper && s.mag < (small ? .7 : 1.3) + (zoom - 1) * 1.15 && !labelled.has(s.name)) text(nm(s), p[0] + 9, p[1] + 1, {size: 13, colour: '#d6e0e0', boxes});
  }
  if (layers.deep && night01 > .5) for (const o of deep) {
    if (o.mag > 2.6 + zoom * 2 || (o.mag > lim + 3)) continue;
    const h = hor(o.vec), p = up(h) && project(h); if (!inside(p)) continue;
    picks.push([o, p, 16]); if (o === sel) continue;
    ov.strokeStyle = '#9fd3c8aa'; ov.lineWidth = 1.2; ov.beginPath(); ov.ellipse(...p, 7, o.type.length < 2 ? 3.6 : 7, -.5, 0, 7); ov.stroke();
    if (layers.names && !(stop && near(stop.vec, o.vec) < 1.5)) text(L(o.short, o.zhShort || o.short), p[0] + 11, p[1], {size: 13, colour: '#9fd3c8', boxes});
  }
  if (layers.names && night01 > .3) for (const c of cons) {
    if (labelled.has(c.name)) continue;
    if (c.rank > (zoom > 2.2 ? 3 : zoom > 1.15 ? 2 : 1) && c.id !== hot) continue;
    for (const v of c.at) { const h = hor(v), p = up(h) && project(h); if (!inside(p, -20)) continue; ov.globalAlpha = c.id === hot ? 1 : .8 * night01;
      if (text(nm(c), ...p, {size: 15, font: '"Josefin Sans",sans-serif', colour: c.id === hot ? '#ffb3a4' : '#8fc0c6', align: 'center', boxes})) picks.push([c, p, 24]); ov.globalAlpha = 1; }
  }
  // Meteors, sped up: a real shower at this rate would leave minutes between them
  for (const m of meteors) {
    const f = (performance.now() - m.t0) / 700; if (f > 1 || f < 0) continue;
    const at = q => project(unit(m.a.map((x, i) => x + m.d[i] * q))), h = m.a, p = at(f * .25), q = at(Math.max(0, f * .25 - .09)); if (!p || !q || h[2] < .08) continue;
    const g = ov.createLinearGradient(...q, ...p); g.addColorStop(0, '#ffffff00'); g.addColorStop(1, `rgba(235,250,255,${Math.sin(f * Math.PI)})`); ov.strokeStyle = g; ov.lineWidth = 2; ov.beginPath(); ov.moveTo(...q); ov.lineTo(...p); ov.stroke();
  }
  if (layers.red) toRed(ov, $('ov').width, $('ov').height);
}
// Without WebGL: flat gradient, dots, a plain horizon
function plain(sa, lim) {
  const a = air(sa), g = ov.createLinearGradient(0, 0, 0, H); g.addColorStop(0, css(a.zen)); g.addColorStop(1, css(a.hor)); ov.fillStyle = g; ov.fillRect(0, 0, W, H);
  for (const s of stars) { if (s.mag > lim) break; const h = hor(s.vec), p = project(h); if (!inside(p)) continue; ov.fillStyle = css(s.rgb); ov.globalAlpha = clamp((lim - s.mag) * .4 + .2, 0, 1); ov.beginPath(); ov.arc(...p, clamp((5.5 - s.mag) * .45, .5, 3.4), 0, 7); ov.fill(); }
  ov.globalAlpha = 1;
  if (layers.ground) { ov.fillStyle = '#061218'; for (let y = 0; y < H; y += 6) for (let x = 0; x < W; x += 6) { const q = [(x + 3 - mid[0]) / view.k, (mid[1] - y - 3) / view.k], r2 = (q[0] ** 2 + q[1] ** 2) / 4; if (view.R[2] * q[0] + view.U[2] * q[1] + view.F[2] * (1 - r2) < 0) ov.fillRect(x, y, 6, 6); } }
}

// ---------- eyepiece ----------
let ringN = null;
const jd = () => new Date(t);
function ringTilt() { const n = A.RotationAxis('Saturn', jd()).north, v = body.Saturn.vec; return -Math.asin(clamp(n.x * v[0] + n.y * v[1] + n.z * v[2], -1, 1)) / D; }
function scope(name) {
  const cv = $('scope'); if (!cv) return;
  const px = Math.round(250 * dpr), c = cv.getContext('2d'); cv.width = cv.height = px; c.scale(px / 250, px / 250);
  c.beginPath(); c.arc(125, 125, 122, 0, 7); c.fillStyle = '#02080c'; c.fill(); c.save(); c.clip(); c.translate(125, 125);
  const b = body[name], h = hor(b.vec), az = azOf(h), al = altOf(h), R = fromAltAz(0, az + 90), U = al > 89.9 ? [0, 0, 1] : [-Math.sin(al * D) * Math.cos(az * D), Math.sin(al * D) * Math.sin(az * D), Math.cos(al * D)];
  const ang = v => Math.atan2(-dot(v, U), dot(v, R)), axis = n => { const x = A.RotationAxis(n, jd()).north; return hor([x.x, x.y, x.z]); };
  const disc = (r, a, z) => { const g = c.createRadialGradient(-r * .2, -r * .2, r * .1, 0, 0, r); g.addColorStop(0, a); g.addColorStop(1, z); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); };
  if (name === 'Moon') moonDisc(c, 0, 0, 104, ang(hor(body.Sun.vec)), b.angle, ang(axis('Moon')));
  if (name === 'Venus' || name === 'Mercury') { const r = name === 'Venus' ? clamp(17 / b.dist, 12, 60) : 22; c.save(); c.rotate(ang(hor(body.Sun.vec))); c.fillStyle = name === 'Venus' ? '#fff6dc' : '#d6c4ae'; c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); c.ellipse(0, 0, Math.abs(Math.cos(b.angle * D)) * r, r, 0, Math.PI / 2, -Math.PI / 2, b.angle > 90); c.fill(); c.restore(); }
  if (name === 'Mars') { const r = clamp(20 / b.dist, 10, 46); c.save(); c.rotate(ang(axis('Mars')) + Math.PI / 2); disc(r, '#f0a070', '#b8562f'); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.fillStyle = '#7a3a2466'; c.beginPath(); c.ellipse(r * .1, r * .25, r * .7, r * .2, .2, 0, 7); c.ellipse(-r * .3, -r * .35, r * .3, r * .12, -.3, 0, 7); c.fill(); c.restore(); }
  if (name === 'Jupiter') {
    c.save(); c.rotate(ang(axis('Jupiter')) + Math.PI / 2); const r = 11, s = 3.9; // disc drawn larger than the moons' spacing allows, so the belts can be seen
    disc(r, '#fbe9cd', '#d8b78c'); c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.fillStyle = '#a8734f99'; c.fillRect(-r, -4.6, 2 * r, 2.3); c.fillRect(-r, 2.2, 2 * r, 2.6); c.restore(); c.restore();
    const past = new Date(t - b.dist * 499.005e3), j = A.JupiterMoons(past), AU = 149597870.7 / 71492, lab = [];
    for (const [n, m] of [['Io', j.io], ['Europa', j.europa], ['Ganymede', j.ganymede], ['Callisto', j.callisto]]) {
      const v = hor([m.x, m.y, m.z]).map(x => x * AU), x = dot(v, R), y = -dot(v, U), depth = dot(v, h); if (Math.hypot(x, y) < 1.02 && depth > 0) continue;
      const q = Math.max(Math.hypot(x, y), .01), e = (r / s - 1) * Math.exp(-(q - 1) / 4) + q, X = x / q * e * s, Y = y / q * e * s;
      c.fillStyle = '#fff'; c.beginPath(); c.arc(X, Y, 2.1, 0, 7); c.fill(); lab.push([L(n, ZH.body[n]), X, Y]);
    }
    c.font = '13px "Nunito Sans",sans-serif'; c.textAlign = 'center'; c.fillStyle = '#c8d6d6'; const span = k => Math.max(...lab.map(l => l[k])) - Math.min(...lab.map(l => l[k]));
    if (span(2) > span(1)) { const free = [-200, -200]; lab.sort((a, b) => a[2] - b[2]).forEach(([n, X, Y], i) => { const k = i % 2, y = Math.max(Y, free[k] + 16); free[k] = y; c.textAlign = k ? 'right' : 'left'; c.fillText(n, X + (k ? -17 : 17), y + 4); }); }
    else lab.sort((a, b) => a[1] - b[1]).forEach(([n, X, Y], i) => { const o = 18 + Math.floor(i / 2) * 15; c.fillText(n, clamp(X, -80, 80), Y + (i % 2 ? o + 4 : -o + 8)); });
  }
  if (name === 'Saturn') {
    const B = ringTilt(), r = 34, k = Math.abs(Math.sin(B * D)); c.rotate(ang(axis('Saturn')) + Math.PI / 2);
    const ring = front => { c.save(); c.beginPath(); c.rect(-120, (front === B > 0) ? 0 : -120, 240, 120); c.clip();
      for (const [a, z, col] of [[1.24, 1.5, '#8d7a5655'], [1.53, 1.94, '#ead7a6'], [2.03, 2.27, '#bfa979']]) { c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, z * r, Math.max(z * r * k, .7), 0, 0, 7); c.ellipse(0, 0, a * r, Math.max(a * r * k, .01), 0, 7, 0, true); c.fill(k < .02 ? 'nonzero' : 'evenodd'); } c.restore(); };
    ring(false); disc(r * .95, '#f8e3b0', '#c49d62'); c.save(); c.beginPath(); c.arc(0, 0, r * .95, 0, 7); c.clip(); c.fillStyle = '#b48a5455'; c.fillRect(-r, -12, 2 * r, 5); c.fillRect(-r, 9, 2 * r, 6); c.restore(); ring(true);
  }
  c.restore(); c.strokeStyle = '#2d4a55'; c.lineWidth = 3; c.beginPath(); c.arc(125, 125, 122, 0, 7); c.stroke();
  if (layers.red) toRed(c, px, px);
}
const ZSCOPES = {Moon: '今晚在双筒望远镜里的样子', Venus: '今晚在望远镜里看到的圆缺', Mercury: '今晚在望远镜里看到的圆缺', Mars: '今晚的相对大小；表面花纹仅为示意', Jupiter: '卫星在今晚的真实位置。木星画得偏大', Saturn: '今晚土星环的倾斜角度'};
const SCOPES = {Moon: 'As it looks in binoculars tonight', Venus: 'Its phase tonight, as a telescope shows it', Mercury: 'Its phase tonight, as a telescope shows it', Mars: 'Relative size tonight; markings are only indicative', Jupiter: 'Moons where they are tonight. Jupiter is drawn oversize', Saturn: 'The tilt of the rings tonight'};
const eyepiece = n => SCOPES[n] ? `<canvas id="scope" role="img" aria-label="${L(`${n} as seen magnified tonight`, `今晚放大后的${ZH.body[n]}`)}"></canvas><p class="cap">${L(SCOPES, ZSCOPES)[n]}</p>` : '';

// ---------- panel ----------
const go = $('body');
function overview() {
  stopAt = -1; sel = null; stopTalking(); autoplay = false; $('nav').hidden = true; $('panel').classList.remove('tour'); meteors = [];
  const upNow = upTimes(body.Moon), up = upNow.replace(/^./, c => c.toLowerCase()), pc = Math.round(moonLit * 100);
  const moon = lang === 'zh' ? (pc < 2 ? '正逢新月，月光不会碍事。' : `月亮照亮了 ${pc}%，${upNow}。${pc > 60 && night.samples.some(s => s.moon > 0 && s.sun < -12) ? '它在天上时，最暗的目标会看不清。' : ''}`) : pc < 2 ? 'The Moon is new, so it stays out of the way.' : `The Moon is ${pc}% lit and ${up === 'all night' ? 'up all night' : up === 'not tonight' ? 'below the horizon all night' : up.replace(', ', ' and ')}${pc > 60 && night.samples.some(s => s.moon > 0 && s.sun < -12) ? '. It hides the faintest things while it is up' : ''}.`;
  const dark = lang === 'zh' ? (night.kind === 'sunny' ? '这一天太阳整日不落，没有星星可看。换个日期，或换个离极地远一点的地方。' : night.low > -12 ? '这一天整夜都是曙暮光，不会完全黑下来。' : night.kind === 'polar' ? '这一天太阳不升起，大半天都能看到星星。' : `${hm(night.dusk)} 到 ${hm(night.dawn)} 天完全黑。`) : night.kind === 'sunny' ? 'The Sun stays up around the clock on this date, so there are no stars to tour. Pick another date or a place farther from the pole.' : night.low > -12 ? 'It never gets fully dark on this date, only twilight.' : night.kind === 'polar' ? 'The Sun does not rise on this date, so the stars are out for most of the day.' : `It is properly dark from ${hm(night.dusk)} to ${hm(night.dawn)}.`;
  go.innerHTML = `<h2 tabindex="-1">${stops.length ? L(`${stops.length} things to see`, `${stops.length} 个值得看的目标`) : L('No tour for this sky', '这片天空没有导览')}</h2><p class="soft">${dark}${L(' ', '')}${night.kind === 'sunny' ? '' : moon}</p>
  <div class="seg" role="group" aria-label="${L('Tour length', '导览时长')}"><button data-mode="evening" aria-pressed="${mode === 'evening'}">${L('Evening', '上半夜')}</button><button data-mode="all" aria-pressed="${mode === 'all'}">${L('Dusk to dawn', '从黄昏到黎明')}</button></div>
  ${stops.length ? `<button class="hot" id="start">${L('Start the tour', '开始导览')}</button>` : night.kind === 'sunny' ? '' : `<p>${L('Nothing on the list is well placed in this part of the night. Try dusk to dawn.', '这段时间没有位置合适的目标，试试“从黄昏到黎明”。')}</p>`}
  <ol id="stops">${stops.map((s, i) => { const k = whereAt(s); return `<li><button data-i="${i}"><time>${hm(s.ms)}</time><div><b>${esc(nm(s.stop))}</b><span>${k}</span></div></button></li>`; }).join('')}</ol>`;
  marks();
}
function whereAt(s) {
  const d = new Date(s.ms), r = rotation(d), h = apply(r, s.stop.body ? eqVec(s.stop.body.name, d) : s.stop.vec), a = altOf(h);
  if (lang === 'zh') return a > 72 ? '几乎在头顶' : `${compass(azOf(h))}，${a < 20 ? '较低' : a < 50 ? '半空' : '较高'}`;
  return a > 72 ? 'Almost overhead' : `${compass(azOf(h)).replace(/^./, c => c.toUpperCase())}, ${a < 20 ? 'low' : a < 50 ? 'halfway up' : 'high'}`;
}
function marks() { $('marks').innerHTML = stops.map((s, i) => `<i class="${i === stopAt ? 'on' : ''}" style="left:${(s.ms - night.from) / (night.to - night.from) * 100}%"></i>`).join(''); }
function narrate(s) {
  const o = s.stop;
  if (lang === 'zh') {
    if (o.body === body.Moon) return [moonText(), '用天文望远镜看明亮的月亮不会伤眼睛，但之后要过一会儿才能重新适应黑暗。'];
    if (o.body) return [planetText(o.body.name), zhTip[o.body.name]];
    if (o.kind === 'shower') return [`地球正穿过${o.zhFrom}留下的碎屑。每一道光都是一粒尘埃在约 100 公里高空烧尽，它们看起来都从这一点射出来。在最理想的夜空下，这场流星雨最盛时每小时约 ${o.rate} 颗，实际会明显更少${moonLit > .5 ? '，加上今晚的月光就更少了' : ''}。`, '别盯着标出的这一点。躺下来，看天空最黑的地方，给眼睛二十分钟适应。这里画的流星比真实的密集得多。'];
    return [o.zhText + (s.washed ? '今晚有月光，这个目标会比较难，就当挑战吧。' : ''), o.zhTip];
  }
  if (o.body === body.Moon) return [moonText(), 'If you use a telescope, a bright Moon will not hurt your eyes, but it will spoil your night vision for a while.'];
  if (o.body) return [planetText(o.body.name), planetTip[o.body.name]];
  if (o.kind === 'shower') return [`Earth is passing through grit left by ${o.from}. Each streak is a grain burning up about 100 km overhead, and they all seem to come from this one point. At its best, under a perfect sky, this shower makes about ${o.rate} an hour. Expect clearly fewer${moonLit > .5 ? ', more so with this Moon' : ''}.`, 'Do not stare at the marked point. Lie back, look at the darkest part of the sky and give your eyes twenty minutes. The streaks drawn here come far faster than real ones.'];
  return [o.text + (s.washed ? ' Moonlight will make this one hard tonight, so treat it as a challenge.' : ''), o.tip];
}
function showStop(i, instant) {
  stopTalking(); clearTimeout(autoTimer); stopAt = i; sel = null; live = false; setRunning(false);
  const s = stops[i], from = {t, ...cam}, keep = [t, rot];
  setTime(s.ms); setBrightness();
  const h = hor(s.stop.vec), [say, tip] = narrate(s), where = whereIs(s.stop.vec), wide = s.stop.fov * (W < 500 ? 1.15 : 1);
  const to = {t: s.ms, az: azOf(h), alt: clamp(altOf(h), 12, 88), fov: wide};
  go.innerHTML = `<h2 tabindex="-1">${esc(nm(s.stop))}</h2><p class="where">${hm(s.ms)}${L('. ', '，')}${where}${L('.', '。')}</p>${eyepiece(s.stop.body?.name)}<p>${esc(say)}</p><p class="soft">${esc(tip)}</p><dl><dt>${L('Use', '器材')}</dt><dd>${esc(L(s.stop.tool, s.stop.zhTool))}</dd><dt>${L('Up', '升落')}</dt><dd>${upTimes(s.stop.body || s.stop)}</dd></dl>`;
  go.scrollTop = 0; $('nav').hidden = false; $('panel').classList.add('tour'); $('next').textContent = i < stops.length - 1 ? L('Next', '下一个') : L('Finish', '结束');
  open(true); marks(); if (s.stop.body) scope(s.stop.body.name); go.querySelector('h2').focus({preventScroll: true}); buttons();
  to.az = from.az + wrap(to.az - from.az);
  if (instant || calm.matches) { cam = {az: to.az, alt: to.alt, fov: to.fov}; tween = null; }
  else { setTime(from.t); tween = {from, to, t0: performance.now(), ms: 2200}; }
  dirty = true; resize();
  const words = L(`${s.stop.name}. ${where}. ${say} ${tip}`, `${nm(s.stop)}。${where}。${say}${tip}`);
  if (speaking) speak(words); else if (autoplay) autoTimer = setTimeout(advance, 5000 + words.length * L(62, 210));
}
function advance() { if (!autoplay) return; if (stopAt < stops.length - 1) showStop(stopAt + 1); else { autoplay = false; buttons(); } }
function upTimes(o) {
  const p = path(o), n = p.filter(q => q.ms >= night.set && q.ms <= night.rise); if (n.every(q => q.alt > 0)) return L('All night', '整夜可见'); if (n.every(q => q.alt <= 0)) return L('Not tonight', '今晚不升起');
  const at = (a, b) => hm(a.ms + (b.ms - a.ms) * -a.alt / (b.alt - a.alt)), out = [];
  for (let i = 1; i < n.length; i++) if (n[i - 1].alt <= 0 !== n[i].alt <= 0) out.push(L(`${n[i].alt > 0 ? 'rises' : 'sets'} ${at(n[i - 1], n[i])}`, `${at(n[i - 1], n[i])} ${n[i].alt > 0 ? '升起' : '落下'}`));
  const s = out.join(L(', ', '，')); return s[0].toUpperCase() + s.slice(1);
}
function select(o, move) {
  const mg = L('Magnitude ', '星等 '), inn = L('In', '所在星座'), br = L('Brightness', '亮度');
  stopTalking(); clearTimeout(autoTimer); autoplay = false; $('nav').hidden = true; $('panel').classList.remove('tour'); stopAt = -1; sel = o; meteors = []; marks(); setBrightness();
  const h = hor(o.vec), alt = altOf(h), rows = [];
  let p = '';
  if (o.kind === 'star') { rows.push([br, mg + o.mag.toFixed(1)], [L('Colour', '颜色'), o.bv < 0 ? L('Blue-white, very hot', '蓝白色，温度很高') : o.bv < .4 ? L('White', '白色') : o.bv < .8 ? L('Yellow-white, like the Sun', '黄白色，和太阳相近') : o.bv < 1.3 ? L('Orange, cooler than the Sun', '橙色，比太阳冷') : L('Deep orange, cool', '深橙色，温度较低')]); if (conOf[o.con]) rows.push([inn, nm(conOf[o.con])]); const also = [L('', o.known && o.proper), (o.proper || o.known) && o.des && conOf[o.con] && L(`${o.des} ${SKY.con[o.con].gen}`, `${ZH.con[o.con]} ${o.des}`)].filter(Boolean).join(L(', ', '，')); if (also) rows.push([L('Also', '又名'), also]); }
  if (o.kind === 'deep') rows.push([L('Type', '类型'), L(TYPES, ZH.type)[o.type]], [br, mg + o.mag], [inn, nm(conAt(o.vec))], [L('Use', '器材'), o.mag < 5 ? L('Eyes in dark skies, or binoculars', '天够黑可用肉眼，或用双筒望远镜') : o.mag < 7.5 ? L('Binoculars', '双筒望远镜') : L('A telescope', '天文望远镜')]);
  if (o.kind === 'con') { p = o.en === o.name || lang === 'zh' ? '' : `Known in English as ${o.en}.`; if (lang === 'zh') rows.push(['拉丁名', o.name]); const b = stars.find(s => s.con === o.id); if (b) rows.push([L('Brightest star', '最亮的星'), L(`${b.name}, magnitude ${b.mag.toFixed(1)}`, `${nm(b)}，星等 ${b.mag.toFixed(1)}`)]); }
  if (o.kind === 'body') { if (NAKED.includes(o.name)) p = planetText(o.name); else if (o.name === 'Moon') p = moonText(); else if (o.name === 'Sun') p = L('Never look at the Sun through binoculars or a telescope without a proper solar filter.', '没有专用的太阳滤镜，绝对不要用双筒或天文望远镜看太阳。'); else p = lang === 'zh' ? `太暗了，${o.name === 'Uranus' ? '多数地方' : ''}肉眼看不见。它的光走到这里用了 ${light(o.dist)}。` : `Too faint for the unaided eye${o.name === 'Uranus' ? ' in most skies' : ''}. Its light took ${light(o.dist)} to get here.`; rows.push([br, mg + o.mag.toFixed(1)]); }
  const known = STOPS.find(s => (s.star && s.star === o.name) || (o.kind === 'con' && s.con === o.id && s.star) || (s.at && o.kind === 'deep' && near(s.vec, o.vec) < .6)) ; if (known) p = L(known.text, known.zhText);
  if (o !== body.Sun) rows.push([L('Up tonight', '今晚升落'), upTimes(o)]);
  go.innerHTML = `<h2 tabindex="-1">${esc(nm(o))}</h2><p class="where">${whereIs(o.vec)}${L('.', '。')}</p>${o.kind === 'body' ? eyepiece(o.name) : ''}${p ? `<p>${esc(p)}</p>` : ''}<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl><button id="back">${L("Back to tonight's list", '回到今晚的列表')}</button>`;
  go.scrollTop = 0; open(true); if (o.kind === 'body') scope(o.name);
  if (move) {
    if (alt < 0 && layers.ground) { const u = path(o).filter(q => q.alt > 10 && q.sun < -8)[0]; if (u) { const b = document.createElement('button'); b.textContent = L(`Go to ${hm(u.ms)}, when it is up`, `跳到 ${hm(u.ms)}，它升起后`); b.className = 'hot'; b.onclick = () => { live = false; setRunning(false); setTime(u.ms); select(o, true); }; $('back').before(b); b.style.marginBottom = '8px'; } else if (!u) { const n = document.createElement('p'); n.textContent = L('It is not well placed at any time tonight.', '它今晚一直没有合适的观看位置。'); $('back').before(n); } }
    fly({az: azOf(h), alt: clamp(alt, layers.ground ? 12 : -88, 88), fov: Math.min(cam.fov, 60)});
    go.querySelector('h2').focus({preventScroll: true});
  }
  dirty = true; resize();
}
function fly(to) { const from = {t, ...cam}; to = {...to, az: cam.az + wrap(to.az - cam.az)}; if (calm.matches) { Object.assign(cam, to); dirty = true; } else tween = {from, to, t0: performance.now(), ms: 1100}; }
function buttons() { $('auto').setAttribute('aria-pressed', autoplay); $('voice').setAttribute('aria-pressed', speaking); }
function setRunning(v) { running = v; $('play').setAttribute('aria-pressed', v); $('play').textContent = v ? L('Pause', '暂停') : L('Play', '播放'); }

const synth = window.speechSynthesis; let voiceId = 0;
if (!synth) $('voice').hidden = true;
function stopTalking() { voiceId++; synth?.cancel(); }
function speak(s) {
  stopTalking(); const id = voiceId, u = new SpeechSynthesisUtterance(lang === 'zh' ? s : s.replace(/×/g, ' times')); u.lang = L('en-GB', 'zh-CN'); u.rate = .95;
  const done = () => { if (id === voiceId && autoplay) autoTimer = setTimeout(advance, 1500); };
  u.onend = done; u.onerror = () => { if (id === voiceId && autoplay) autoTimer = setTimeout(advance, 12000); }; synth.speak(u);
}
const open = v => { $('panel').classList.toggle('shut', !v); $('fold').textContent = v ? L('Hide', '收起') : L('Show', '展开'); $('fold').setAttribute('aria-expanded', v); resize(); };

go.onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'start') showStop(0); else if (b.id === 'back') overview(), dirty = true;
  else if (b.dataset.i) showStop(+b.dataset.i);
  else if (b.dataset.mode) { mode = b.dataset.mode; save(); buildTour(); overview(); go.querySelector(`[data-mode=${mode}]`).focus(); }
};
const home = () => { clearTimeout(autoTimer); tween = null; overview(); fly({az: cam.az, alt: clamp(cam.alt, 24, 40), fov: 100}); go.scrollTop = 0; go.querySelector('h2').focus({preventScroll: true}); resize(); };
$('prev').onclick = () => stopAt ? showStop(stopAt - 1) : home();
$('next').onclick = () => stopAt < stops.length - 1 ? showStop(stopAt + 1) : home();
$('list').onclick = home; $('fold').onclick = () => open($('panel').classList.contains('shut'));
$('auto').onclick = () => { autoplay = !autoplay; clearTimeout(autoTimer); buttons(); if (autoplay && !(speaking && synth.speaking)) autoTimer = setTimeout(advance, 6000); };
$('voice').onclick = () => { speaking = !speaking; clearTimeout(autoTimer); buttons(); if (speaking) { const s = stops[stopAt], [a, b] = narrate(s); speak(L(`${s.stop.name}. ${whereIs(s.stop.vec)}. ${a} ${b}`, `${nm(s.stop)}。${whereIs(s.stop.vec)}。${a}${b}`)); } else { stopTalking(); if (autoplay) autoTimer = setTimeout(advance, 8000); } };

// ---------- time controls ----------
let resumeT = 0;
const byHand = () => { tween = null; live = false; clearTimeout(autoTimer); if (autoplay) { autoplay = false; buttons(); } };
$('time').oninput = e => { byHand(); setRunning(false); setTime(night.from + e.target.value * MIN); };
$('play').onclick = () => { byHand(); setRunning(!running); if (running && t >= night.to - MIN) setTime(night.from); };
$('now').onclick = () => {
  byHand(); setRunning(false); const n = Date.now();
  if (dateKey !== null || n < night.from || n > night.to) { if (dateKey !== null) { dateKey = null; reload(); } }
  setTime(n); live = true; setBrightness(); dirty = true;
};

// ---------- looking around ----------
const el = $('ov'), ptr = new Map(); let moved = 0, pinch = 0;
const zoomBy = f => { cam.fov = clamp(cam.fov * f, 4, 150); dirty = true; };
const turn = (dx, dy) => { const s = 1 / view.k / D; cam.az = (cam.az - dx * s / Math.max(Math.cos(cam.alt * D), .25) + 720) % 360; cam.alt = clamp(cam.alt + dy * s, layers.ground ? -8 : -89, 89); dirty = true; };
el.onpointerdown = e => { el.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; pinch = 0; if (tween) { setTime(tween.to.t ?? t); tween = null; } $('menu').hidden = true; $('view').setAttribute('aria-expanded', false); };
el.onpointermove = e => {
  const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (ptr.size === 1) { if (moved > 5) turn(dx, dy); }
  else { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomBy(pinch / d); pinch = d; moved = 99; turn(dx / 2, dy / 2); }
};
el.onpointerup = el.onpointercancel = e => {
  const had = ptr.delete(e.pointerId); pinch = 0; if (!had || e.type === 'pointercancel' || moved > 5 || ptr.size) return;
  const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  // Brightest thing within reach wins, distance breaking near-ties
  const hit = picks.map(([o, p, m]) => [o, Math.hypot(p[0] - x, p[1] - y), m]).filter(h => h[1] < h[2] + (e.pointerType === 'touch' ? 8 : 0)).sort((a, b) => (a[1] + (a[0].kind === 'con' ? 20 : 2 * (a[0].mag ?? 0))) - (b[1] + (b[0].kind === 'con' ? 20 : 2 * (b[0].mag ?? 0))))[0];
  if (hit) select(hit[0]);
};
el.addEventListener('wheel', e => { e.preventDefault(); if (tween) { setTime(tween.to.t ?? t); tween = null; } zoomBy(Math.exp(clamp(e.deltaY * (e.deltaMode ? 20 : 1), -120, 120) * .0016)); }, {passive: false});
el.onkeydown = e => { const s = half * .12, k = {ArrowLeft: [s, 0], ArrowRight: [-s, 0], ArrowUp: [0, s], ArrowDown: [0, -s]}[e.key]; if (e.ctrlKey || e.metaKey) return; if (k) turn(...k); else if (e.key === '+' || e.key === '=') zoomBy(.85); else if (e.key === '-') zoomBy(1.18); else return; tween = null; e.preventDefault(); };
$('zin').onclick = () => fly({...cam, fov: clamp(cam.fov * .7, 4, 150)}); $('zout').onclick = () => fly({...cam, fov: clamp(cam.fov / .7, 4, 150)});

// ---------- view menu ----------
$('view').onclick = () => { const m = $('menu'); m.hidden = !m.hidden; $('view').setAttribute('aria-expanded', !m.hidden); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('menu').hidden) { $('menu').hidden = true; $('view').setAttribute('aria-expanded', false); $('view').focus(); } });
for (const k of Object.keys(layers)) { const i = $('l-' + k); if (!i) continue; if (k === 'dark') i.value = layers.dark; else i.checked = layers[k];
  i.onchange = () => { layers[k] = k === 'dark' ? i.value : i.checked; if (k === 'ground') cam.alt = Math.max(cam.alt, layers.ground ? 12 : -89); document.body.classList.toggle('red', layers.red); const n = stopAt >= 0 ? stops[stopAt].stop.body?.name : sel?.kind === 'body' && sel.name; if (n) scope(n); save(); dirty = true; }; }
document.body.classList.toggle('red', layers.red);

// ---------- search ----------
const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const index = [...bodies.map(o => [o, () => L('Solar system', '太阳系')]), ...cons.map(o => [o, () => L('Constellation', '星座')]), ...deep.map(o => [o, () => L(TYPES, ZH.type)[o.type]]), ...stars.filter(s => s.proper || s.known).map(o => [o, () => L(`Star in ${SKY.con[o.con]?.n || ''}`, `${ZH.con[o.con] || ''}恒星`)])]
  .map(([o, what]) => ({o, what, keys: [o.name, o.zh, o.en, o.kind === 'deep' && o.id, o.kind === 'star' && SKY.con[o.con] && `${o.des} ${SKY.con[o.con].gen}`].filter(Boolean).map(fold)}));
for (const s of STOPS) { const o = deep.filter(d => s.at && near(d.vec, s.vec) < .6)[0] || (s.star ? byName[s.star] : conOf[s.con]); index.find(x => x.o === o).keys.push(fold(s.name), fold(s.zh)); }
index.find(x => x.o === byName.Navi).keys.push('gamma cassiopeiae'); index.find(x => x.o === byName.Polaris).keys.push('north star', 'pole star'); index.find(x => x.o === conOf.UMa).keys.push('big dipper', 'plough', '北斗七星');
for (const [n, k] of [['Antares', '大火'], ['Altair', '河鼓二'], ['Vega', '织女一'], ['Polaris', '勾陈一'], ['Alcor', '辅']]) index.find(x => x.o === byName[n]).keys.push(k); index.find(x => x.o === conOf.Cru).keys.push('southern cross');
let found = [], cur = 0;
function search() {
  const q = fold($('q').value.trim()); found = !q ? [] : index.map(x => { const s = Math.min(...x.keys.map(k => k === q ? 0 : k.startsWith(q) ? 1 : k.includes(' ' + q) || k.includes('(' + q) ? 2 : k.includes(q) ? 3 : 9)); return {...x, s: s + (x.o.mag ?? 0) / 100}; }).filter(x => x.s < 8).sort((a, b) => a.s - b.s).slice(0, 8);
  cur = 0; draw();
}
function draw() {
  const q = $('q').value.trim(); $('hits').hidden = !q; $('q').setAttribute('aria-expanded', !!q);
  $('hits').innerHTML = found.map((x, i) => `<li role="option" id="h${i}" data-i="${i}" aria-selected="${i === cur}">${esc(nm(x.o))}<span>${esc(x.what())}</span></li>`).join('') || (q ? `<li role="option" aria-disabled="true">${L('Nothing by that name in this catalogue', '星表里没有这个名字')}</li>` : '');
  found.length ? $('q').setAttribute('aria-activedescendant', 'h' + cur) : $('q').removeAttribute('aria-activedescendant');
}
const choose = i => { const x = found[i]; if (!x) return; $('q').value = ''; found = []; draw(); byHand(); select(x.o, true); };
$('q').oninput = search; $('q').onblur = () => setTimeout(() => { $('hits').hidden = true; }, 150); $('q').onfocus = () => { if ($('q').value) search(); };
$('q').onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!found.length) return; cur = (cur + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length; draw(); e.preventDefault(); } else if (e.key === 'Enter') choose(cur); else if (e.key === 'Escape') { $('q').value = ''; search(); } };
$('hits').onpointerdown = e => { const li = e.target.closest('[data-i]'); if (li) { e.preventDefault(); choose(+li.dataset.i); } };

// ---------- place and date ----------
const cities = () => { $('city').innerHTML = Object.entries(CITIES).map(([g, l]) => `<optgroup label="${L(g, ZH.region[g])}">${l.map(c => `<option value="${c[0]}">${L(c[0], ZH.city[c[0]])}</option>`).join('')}</optgroup>`).join('') + `<option value="">${L('Somewhere else, by coordinates', '其他地方，填经纬度')}</option>`; };
const cityOf = n => Object.values(CITIES).flat().find(c => c[0] === n);
$('city').onchange = () => { const c = cityOf($('city').value); if (c) { $('lat').value = c[1]; $('lon').value = c[2]; } else $('lat').focus(); };
$('lat').oninput = $('lon').oninput = () => { $('city').value = ''; };
$('place').onclick = () => { $('city').value = cityOf(place.name) ? place.name : ''; $('lat').value = place.lat; $('lon').value = place.lon; $('date').value = keyOf(night.mid - 9 * HOUR); $('err').hidden = true; $('dlg').showModal(); };
$('cancel').onclick = () => $('dlg').close();
$('where').onsubmit = e => {
  e.preventDefault(); const c = cityOf($('city').value), la = parseFloat($('lat').value), lo = parseFloat($('lon').value), d = $('date').value, bad = m => { $('err').textContent = m; $('err').hidden = false; };
  if (!c && !(Math.abs(la) <= 90 && Math.abs(lo) <= 180)) return bad(L('Enter a latitude from -90 to 90 and a longitude from -180 to 180.', '纬度填 -90 到 90，经度填 -180 到 180。'));
  if (!/^\d{4}-\d\d-\d\d$/.test(d)) return bad(L('Pick a date.', '请选一个日期。'));
  const z = Math.round(lo / 15); // Etc/GMT names have the sign reversed
  place = c ? {name: c[0], lat: c[1], lon: c[2], tz: c[3]} : {name: '', lat: clamp(la, -89.9, 89.9), lon: lo, tz: z ? `Etc/GMT${z > 0 ? '-' : '+'}${Math.abs(z)}` : 'Etc/UTC'};
  dateKey = null; reload(); if (keyOf(night.mid - 9 * HOUR) !== d) { dateKey = d; reload(); }
  save(); $('dlg').close(); dirty = true;
};

// ---------- language ----------
const fixed = [...document.querySelectorAll('[data-zh]')].map(e => [e, e.textContent]);
const labels = [...document.querySelectorAll('[data-zh-label]')].map(e => [e, e.getAttribute('aria-label')]);
function wording() {
  document.documentElement.lang = L('en', 'zh-CN');
  for (const [e, en] of fixed) e.textContent = L(en, e.dataset.zh);
  for (const [e, en] of labels) e.setAttribute('aria-label', L(en, e.dataset.zhLabel));
  $('q').placeholder = L('Find a star or planet', $('q').dataset.zhHint);
  $('lang').textContent = L('中文', 'English'); $('lang').lang = L('zh', 'en');
  cities(); setRunning(running); open(!$('panel').classList.contains('shut'));
}
$('lang').onclick = () => {
  lang = L('zh', 'en'); save(); if (tween) { setTime(tween.to.t ?? t); Object.assign(cam, {az: tween.to.az, alt: tween.to.alt, fov: tween.to.fov}); tween = null; }
  // Same sky, same page, other words
  const at = {t, cam: {...cam}, live, running, shut: $('panel').classList.contains('shut'), top: go.scrollTop};
  wording(); heading();
  if (stopAt >= 0) showStop(stopAt, true); else if (sel) select(sel); else overview();
  setTime(at.t); cam = at.cam; live = at.live; setRunning(at.running); open(!at.shut); go.scrollTop = at.top; $('lang').focus(); dirty = true;
};

// ---------- loop ----------
let last = performance.now(), frames = 0, nextMeteor = 0, clockText = '', liveTick = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(now - last, 100); last = now;
  if (tween) {
    const f = clamp((now - tween.t0) / tween.ms, 0, 1), e = f < .5 ? 4 * f ** 3 : 1 - (-2 * f + 2) ** 3 / 2, {from, to} = tween;
    for (const k of ['az', 'alt', 'fov']) cam[k] = lerp(from[k], to[k], e); if (to.t !== undefined && to.t !== t) setTime(lerp(from.t, to.t, e));
    dirty = true; if (f >= 1) { if (to.t !== undefined) setTime(to.t); cam.az = (cam.az + 720) % 360; tween = null; }
  } else if (running) { const n = t + dt * $('rate').value; if (n >= night.to) { setTime(night.to); setRunning(false); } else setTime(n); }
  else if (live && now - liveTick > 1000) { liveTick = now; setTime(Date.now()); }
  const stop = stopAt >= 0 && stops[stopAt].stop, raining = stop && stop.kind === 'shower' && !calm.matches;
  if (raining) {
    if (now > nextMeteor && !tween) { nextMeteor = now + 700 + Math.random() * 1700; const h = hor(stop.vec), r = unit([Math.random() - .5, Math.random() - .5, Math.random() - .5]), c = dot(r, h), side = unit(r.map((x, i) => x - h[i] * c)), a = (.12 + Math.random() * .55); meteors = meteors.filter(m => now - m.t0 < 800); meteors.push({t0: now, a: h.map((x, i) => x * Math.cos(a) + side[i] * Math.sin(a)), d: h.map((x, i) => -x * Math.sin(a) + side[i] * Math.cos(a))}); }
    dirty = true;
  }
  const twinkle = !calm.matches && ++frames % 2 === 0; if (!dirty && !twinkle) return;
  setView(); const sa = altOf(hor(body.Sun.vec));
  if (sky) {
    const a = air(sa), m = rot.flat(), tr = [0, 1, 2].flatMap(j => [0, 1, 2].map(i => rot[i][j])), dark = clamp((-sa - 9) / 7, 0, 1), base = +layers.dark, mh = hor(body.Moon.vec);
    const d = dpr, moonUp = clamp(altOf(mh) / 10, 0, 1) * moonLit ** 2;
    sky.draw({res: [$('gl').width, $('gl').height], mid: mid.map(x => x * d), k: view.k * d, F: view.F, R: view.R, U: view.U, red: layers.red ? 1 : 0, ...a, sun: hor(body.Sun.vec), moon: mh, moonLit: moonUp * dark, town: clamp((6.6 - base) / 3, 0, 1) * clamp((-sa - 2) / 8, 0, 1),
      milky: layers.milky ? dark * clamp((base - 4.2) / 2.4, 0, 1) * (1 - .6 * moonUp) : 0, toEq: tr, toHor: m, lim: limit(sa), dpr: d, time: calm.matches ? 0 : now / 1000 % 1000, ground: layers.ground ? 1 : 0, dusk: clamp((-sa) / 6, 0, 1)});
  }
  if (dirty) {
    dirty = false; setBrightness(); overlay(sa); if (document.activeElement !== $('time') || !ptr.size) $('time').value = (t - night.from) / MIN;
    const c = hm(t); if (c !== clockText + '') { clockText = c; $('time').setAttribute('aria-valuetext', c); }
    const cl = `${c}<small>${live ? L('live', '实时') : sa > -.8 ? L('daylight', '白天') : sa > -12 ? L('twilight', '曙暮光') : L('dark', '天黑')}</small>`; if ($('clock').innerHTML !== cl) $('clock').innerHTML = cl;
  }
}

function start(was) {
  wording();
  if (place && !(isFinite(place.lat) && isFinite(place.lon) && place.tz)) place = null;
  place ||= guessPlace(); if (was?.place) { place = was.place; dateKey = was.dateKey; }
  reload(true); if (was?.cam) { setTime(was.t); cam = was.cam; live = was.live; const i = stops.findIndex(s => s.stop.id === was.stop); if (i >= 0) showStop(i, true); }
  new ResizeObserver(resize).observe($('app')); new ResizeObserver(resize).observe($('bar')); resize(); document.fonts?.ready.then(() => { resize(); });
  requestAnimationFrame(frame);
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({place, dateKey, t, cam, live, stop: stopAt >= 0 ? stops[stopAt].stop.id : null}));
hot?.ready ? hot.ready(start) : start(hot?.data);
}
