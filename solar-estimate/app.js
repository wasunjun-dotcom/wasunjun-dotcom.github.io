// Solar estimated by Wasun.j — ขีดพื้นที่บนภาพดาวเทียม → วางแผง → เลือกอินเวอร์เตอร์/สตริง → 3D + BOQ
{
const D2R = Math.PI/180;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = (n, d=0) => (+n || 0).toLocaleString('th-TH', {minimumFractionDigits:d, maximumFractionDigits:d});
const uid = () => Math.random().toString(36).slice(2, 9);
const MODS = window.PV_MODULES, INVS = window.INVERTERS, MOUNT = window.MOUNTS;
const DEF_CFG = {mod:'n620', brand:'Huawei', inv:'auto', ph:3, dcac:1.2, limit:0, tmin:10, tcell:70, yield:1350, dpv:30, dac:20,
  conn:'lv', mvKv:'22', mvBudget:350000, zx:'1', mdbA:0, mdbN:1, opt:'0', rsd:'0', vstd:'1', util:'pea'};   // opt/rsd = ออปติไมเซอร์/Rapid shutdown, vstd = จำกัด Vmax ('1' วสท. 2568, 'mea' กฟน. 2559, '0' ไม่จำกัด), util = การไฟฟ้า   // conn = เชื่อมต่อแรงต่ำ/แรงสูง, zx = กันไฟย้อน, mdbA = พิกัดเมนเบรกเกอร์ MDB เดิม (0 = ประมาณให้)
const DIRS = ['เหนือ','ตะวันออกเฉียงเหนือ','ตะวันออก','ตะวันออกเฉียงใต้','ใต้','ตะวันตกเฉียงใต้','ตะวันตก','ตะวันตกเฉียงเหนือ'];
const dirName = d => DIRS[Math.round(((d % 360) + 360) % 360 / 45) % 8];

/* ---------- state & storage ---------- */
const LS = 'pws-est-v1';
const newProject = () => ({id:uid(), name:'โครงการใหม่', customer:'', created:Date.now(), center:[13.7563,100.5018], zoom:17,
  areas:[], cfg:{...DEF_CFG}, boqEdit:{}, priceEdit:{}, markup:15, vat:7, room:{type:'out', W:0, D:0},
  cmod:{wp:600, L:2.278, W:1.134, voc:52, vmp:43.5, isc:14.5, imp:13.8, tc:-0.25},
  cinv:{name:'กำหนดเอง', ac:50, ph:3, vmax:1100, vmin:200, vmpp:1000, mppt:4, spm:2, isc:40}});
const loadAll = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch(e) { return {}; } };
const saveAll = o => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch(e) {} };
let S = (() => { const all = loadAll(); let last = null; try { last = localStorage.getItem(LS+'-last'); } catch(e) {}
  const p = all[last]; return p ? Object.assign(newProject(), p, {cfg:{...DEF_CFG, ...p.cfg}}) : newProject(); })();
let saveT = 0;
function save(){ clearTimeout(saveT); saveT = setTimeout(() => { const all = loadAll(); S.updated = Date.now(); all[S.id] = S; saveAll(all);
  try { localStorage.setItem(LS+'-last', S.id); } catch(e) {} }, 300); }
function toast(t){ const el = $('#toast'); el.textContent = t; el.classList.remove('hide'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('hide'), 2600); }

const getMod = () => S.cfg.mod === 'custom' ? {id:'custom', name:`กำหนดเอง ${S.cmod.wp} W`, ...S.cmod} : (MODS.find(m => m.id === S.cfg.mod) || MODS[0]);
const invList = () => S.cfg.inv === 'auto' ? (L => { const f = L.filter(i => ((S.cfg.opt || '0') === '0' || optOf(i)) && ((S.cfg.rsd || '0') === '0' || optOf(i)?.rsd || rsdOf(i))); return f.length ? f : L; })(INVS.filter(i => i.brand === S.cfg.brand && i.ph === +S.cfg.ph))
  : S.cfg.inv === 'custom' ? [{id:'custom', brand:'', ...S.cinv}] : INVS.filter(i => i.id === S.cfg.inv);

/* ---------- geometry ---------- */
function projOf(pts){ const lat0 = pts.reduce((s,p)=>s+p[0],0)/pts.length, lng0 = pts.reduce((s,p)=>s+p[1],0)/pts.length;
  const kx = 111320*Math.cos(lat0*D2R), ky = 110574;
  return {lat0, lng0, kx, ky, xy:p => [(p[1]-lng0)*kx, (p[0]-lat0)*ky], ll:q => [lat0+q[1]/ky, lng0+q[0]/kx]}; }
const rot = (p, a) => [p[0]*Math.cos(a) - p[1]*Math.sin(a), p[0]*Math.sin(a) + p[1]*Math.cos(a)];
const shoelace = P => Math.abs(P.reduce((s,p,i) => { const q = P[(i+1)%P.length]; return s + p[0]*q[1] - q[0]*p[1]; }, 0))/2;
const areaM2 = pts => pts.length < 3 ? 0 : shoelace(pts.map(projOf(pts).xy));
const perim = P => P.reduce((s,p,i) => s + Math.hypot(P[(i+1)%P.length][0]-p[0], P[(i+1)%P.length][1]-p[1]), 0);
function pip(p, poly){ let c = false; for (let i=0, j=poly.length-1; i<poly.length; j=i++){ const a = poly[i], b = poly[j];
  if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]) + a[0]) c = !c; } return c; }
const orient = (p,q,r) => (q[0]-p[0])*(r[1]-p[1]) - (q[1]-p[1])*(r[0]-p[0]);
function segX(a,b,c,d){ const d1=orient(c,d,a), d2=orient(c,d,b), d3=orient(a,b,c), d4=orient(a,b,d);
  return ((d1>0&&d2<0)||(d1<0&&d2>0)) && ((d3>0&&d4<0)||(d3<0&&d4>0)); }
function psd(p,a,b){ const dx=b[0]-a[0], dy=b[1]-a[1], l=dx*dx+dy*dy; let t = l ? ((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l : 0;
  t = Math.max(0, Math.min(1, t)); return Math.hypot(a[0]+t*dx-p[0], a[1]+t*dy-p[1]); }
const segD = (a,b,c,d) => segX(a,b,c,d) ? 0 : Math.min(psd(a,c,d), psd(b,c,d), psd(c,a,b), psd(d,a,b));
const edgesOf = P => P.map((p,i) => [p, P[(i+1)%P.length]]);
const area2 = a => a.kind === 'pv';
const fmtArea = m2 => { const rai = Math.floor(m2/1600), ngan = Math.floor((m2 - rai*1600)/400), wa = (m2 - rai*1600 - ngan*400)/4;
  return `${fmt(m2)} ตร.ม.` + (m2 >= 400 ? ` (${rai} ไร่ ${ngan} งาน ${fmt(wa)} ตร.วา)` : ''); };

/* ---------- สิ่งกีดขวาง 4 แบบ ----------
   poly = ขีดมุม · pt = แตะ 1 จุด แล้วสร้างรูปจากขนาด (แก้ขนาดได้ในแท็บ 2) · h = สูงจากหลังคา (ม.) · clr = ระยะห่างแผง (ม.) */
const OBS = {
  sky: {short:'สกายไลท์', name:'สกายไลท์ / ช่องแสง (เรียบ ไม่นูน)', draw:'poly', h:0.05, clr:0.3, icon:'🔲'},
  jack:{short:'แจ็คหลังคา', name:'แจ็คหลังคา / หลังคาระบายความร้อน (ยกสเต็ป 1–2 ม.)', draw:'poly', h:1.5, clr:0.6, icon:'🏠'},
  box: {short:'กล่อง', name:'กล่อง เช่น ปล่องลิฟต์ ห้องเครื่อง ถังน้ำ (ตั้งต้น 1×1 ม.)', draw:'pt', h:2, clr:0.6, w:1, l:1, icon:'⬛'},
  tree:{short:'ต้นไม้', name:'ต้นไม้ (กำหนดความกว้างทรงพุ่ม/ความสูงได้)', draw:'pt', h:6, clr:2, clrRes:1, w:4, icon:'🌳'},
};
function shapeObs(a){ const P = projOf([a.ctr]), c = P.xy(a.ctr);
  if (a.ot === 'tree'){ const r = Math.max(0.3, +a.w || 4)/2; return Array.from({length:12}, (_, i) => P.ll([c[0] + r*Math.cos(i*Math.PI/6), c[1] + r*Math.sin(i*Math.PI/6)])); }
  const w = Math.max(0.2, +a.w || 1)/2, l = Math.max(0.2, +a.l || 1)/2; return [[-w,-l],[w,-l],[w,l],[-w,l]].map(q => P.ll([c[0] + q[0], c[1] + q[1]])); }

/* ---------- layout one area ---------- */
// ค่าของพื้นที่ (ถ้าโครงการเก่ายังไม่มีค่า ใช้ค่าตั้งต้นของรูปแบบติดตั้ง)
const ao = (a, k) => a[k] ?? (MOUNT[a.mount] || MOUNT.metal)[k];
const MIN_GRP = 4;   // แผงติดกันขั้นต่ำต่อกลุ่ม (กลุ่มเล็กกว่านี้ไม่วาง)
// บ้านพักอาศัย: ร่นขอบ/สัน 0.2 ม. วางเต็มพื้นที่ ไม่มีทางเดิน ท่อน้ำ ไลฟ์ไลน์ รางสายไฟ ราวกันตก, เลือกแนวแผงที่ได้มากกว่า
const RES_PROF = {setback:0.2, ridgeSb:0.2, group:'grid', orient:'A', wk:'0', life:'0', pipe:'0', tray:'0', guard:'0'};
const RES_KEYS = Object.keys(RES_PROF);
const areaRes = a => ((isSplit() && S.rooms?.[a.id]?.cat) || S.cat) === 'res';
function applyCat(a, res){ if (a.kind !== 'pv' || a.mount === 'ground') return;
  if (res) Object.assign(a, RES_PROF, isRack(a) ? {orient:'P', rows:1} : null);
  else { const M = MOUNT[a.mount] || MOUNT.metal; RES_KEYS.forEach(k => delete a[k]); a.setback = M.setback; a.orient = M.orient; if (isRack(a)) a.rows = M.rows; } }
// ดาดฟ้า / พื้นดิน = โต๊ะขาตั้งเอียง: แถวยาวแนวตะวันออก–ตก หันใต้ เอียง 10° ช่องว่างแถว 0.60 ม. (latTilt = ค่าตั้งต้นของ v1.13.0–1.13.1 ใช้ตรวจโครงการเก่า)
const isRack = a => a.mount !== 'metal';
const latTilt = a => a.pts?.length ? Math.max(5, Math.round(Math.abs(a.pts.reduce((s, p) => s + p[0], 0)/a.pts.length))) : 14;
function mountDef(a, mt, keep){ const M = MOUNT[mt], k0 = {}; if (keep) ['height','setback','guard','walk'].forEach(k => { if (a[k] != null) k0[k] = a[k]; });
  Object.assign(a, {mount:mt, tilt:M.tilt, orient:M.orient, rows:M.rows, setback:M.setback, height:M.height, walk:M.walk, sun:M.sun});
  ['group','sgap','ridge','ridgeSb','wk','life','pipe','tray','guard','low','rgap'].forEach(k => delete a[k]);
  if (areaRes(a)) applyCat(a, true);
  Object.assign(a, k0); a.fv = 3; }
// ช่วงความยาวสตริงที่ใช้จัดกลุ่ม: จากอินเวอร์เตอร์ที่เลือก (อัตโนมัติ = รุ่นใหญ่สุดของยี่ห้อ/เฟสนั้น) → จำนวนแถวต่อกลุ่ม hmin–hmax (กลุ่มละ 2 แถว)
// ช่วงความยาวสตริง (แผง) ของอินเวอร์เตอร์: ตามแรงดัน · SolarEdge = ตามจำนวนออปติไมเซอร์และกำลังต่อสตริง
// ออปติไมเซอร์ที่ใช้กับอินเวอร์เตอร์รุ่นนี้ (SolarEdge ต้องมีเสมอ → ค่าเริ่มต้น P605 1:1)
function optOf(iv){ if (!iv) return null; const L = (window.OPTS || []).filter(o => (o.brand === iv.brand || o.brand === '*') && o.ok(iv));
  return L.find(o => o.id === S.cfg.opt) || (iv.opt ? L.find(o => o.brand === 'SolarEdge' && o.r === 1) || null : null); }
const rsdOf = iv => { const r = (window.RSDS || []).find(x => x.id === S.cfg.rsd); return r && iv && r.ok(iv) && !optOf(iv)?.rsd ? r : null; };
// แรงดันสูงสุดระบบ PV (Voc array ที่อุณหภูมิต่ำสุด):
//  '1'   วสท. 022013-25 (2568) ข้อ 3.1 + 4.2: Voc + γv(Tmin−25)·M ≤ 1,000 V บ้านพักอาศัย / 1,500 V อาคารอื่น ลานจอดรถ พื้นดิน (solar farm) ทุ่นลอยน้ำ
//  'mea' กฟน. 10A4-0890 (2559) ข้อ 4.1–4.2: Voc × M × 1.06 ≤ 600 V บ้าน / 1,000 V อาคารอื่น (ฉบับเก่า)
//  '0'   ตามพิกัดอินเวอร์เตอร์เท่านั้น
const vLim = () => { if (S.cfg.vstd === '0') return 0; if (S.cfg.vstd === 'mea') return isRes() ? 600 : 1000;
  const onBldg = (S.areas || []).some(a => a.kind === 'pv' && a.mount !== 'ground');   // พื้นดินล้วน = solar farm → 1,500 V แม้เป็นบ้าน
  return isRes() && onBldg ? 1000 : 1500; };
// สตริงต้องเป็นจำนวนคู่เสมอ: กลุ่มแผง 2 แถว (ไป-กลับ) จบในโต๊ะเดียว ไม่ต้องเดินสายข้ามโต๊ะ (ช่องห่างระหว่างกลุ่ม 0.5 ม.)
const evenWin = w => ({smin:w.smin + (w.smin % 2), smax:w.smax - (w.smax % 2)});
const sWin = (iv, mod, vocC, vmpC, vmpH) => { const o = optOf(iv), w = o?.win?.(iv), vl = vLim();
  if (w) return evenWin({smin:w.min*o.r - (o.r - 1), smax:Math.min(w.max*o.r, Math.floor(w.pw/mod.wp))});
  const vS = S.cfg.vstd === 'mea' ? mod.voc*1.06 : vocC;
  return evenWin({smax:Math.min(Math.floor(iv.vmax/vocC), Math.floor(iv.vmpp/vmpC), vl ? Math.floor(vl/vS) : 999), smin:Math.ceil(iv.vmin/vmpH)}); };
// ตรวจแผงกับออปติไมเซอร์ / RSD: กำลัง, Voc ตอนเย็น, Isc, Imp
function mlpeChk(d, mod){ if (!d) return []; const k = 1 + mod.tc/100*(S.cfg.tmin-25), e = [], r = d.r || 1, voc = mod.voc*k;
  if (d.pw && mod.wp*r > d.pw) e.push(`กำลังแผง ${r > 1 ? r + '×' : ''}${mod.wp} W เกินพิกัด ${d.pw} W`);
  if (d.vin && voc*r > d.vin) e.push(`Voc ตอนเย็น ${r > 1 ? r + '×' : ''}${fmt(voc,1)} = ${fmt(voc*r,1)} V เกิน ${d.vin} V`);
  if (d.vin1 && voc > d.vin1) e.push(`Voc ตอนเย็น ${fmt(voc,1)} V เกิน ${d.vin1} V/ช่อง`);
  if (d.isc && mod.isc > d.isc) e.push(`Isc แผง ${mod.isc} A เกิน ${d.isc} A`);
  if (d.imp && mod.imp > d.imp) e.push(`Imp แผง ${mod.imp} A เกิน ${d.imp} A`);
  return e; }
// จำนวนออปติไมเซอร์/RSD ต่อระบบ: 2:1 = ปัดขึ้นต่อสตริง
const mlpeN = (sys, r) => r === 1 ? (sys.lens ? sys.lens.reduce((s, l) => s + l, 0) : sys.st*sys.s) : (sys.lens ? sys.lens.reduce((s, l) => s + Math.ceil(l/r), 0) : sys.st*Math.ceil(sys.s/r));
function stringWindow(mod){
  const c = S.cfg, k = 1 + mod.tc/100*(c.tmin-25), vocC = mod.voc*k, vmpC = mod.vmp*k, vmpH = mod.vmp*(1 + mod.tc/100*(c.tcell-25));
  const list = invList(); if (!list.length) return null;
  const iv = list.reduce((b, x) => x.ac > b.ac ? x : b, list[0]);
  const {smax, smin} = sWin(iv, mod, vocC, vmpC, vmpH);
  const hmax = Math.floor(smax/2), hmin = Math.ceil(smin/2);
  return hmax >= hmin && hmax >= 1 ? {smin, smax, hmin, hmax, iv} : null;
}
// วางแผงทั้งแนวตั้งและแนวนอน แล้วใช้แบบที่เลือก (A = อัตโนมัติ เลือกแบบที่วางได้มากกว่า)
function layoutArea(a, mod, exs, P, win){
  const M = MOUNT[a.mount] || MOUNT.metal, o = a.orient || M.orient;
  const run = (x, g) => layoutOne({...a, orient:x, ...(g ? {group:g} : {})}, mod, exs, P, win);
  const pick = g => { const lp = run('P', g), ll = run('L', g);
    const use = o === 'L' ? ll : o === 'P' ? lp : (ll.mods.length > lp.mods.length ? ll : lp);
    use.orient = use === ll ? 'L' : 'P'; use.alt = {P:lp.mods.length, L:ll.mods.length}; return use; };
  let use = pick();
  // หลังคาแคบ/ตื้น: กลุ่มละ 1 สตริงสั้นเกินจนถูกตัด → ลองวางเต็มพื้นที่ (ต่อสตริงข้ามแถว) ถ้าได้แผงมากกว่าใช้แบบนั้นแทน
  if (use.blockMode && (isRack(a) ? !use.mods.length : use.shortN > 0)){ const g = pick('grid'); if (g.mods.length > use.mods.length){ g.autoGrid = use.mods.length; use = g; } }
  use.a = a; return use;
}
function layoutOne(a, mod, exs, P, win){
  const M = MOUNT[a.mount] || MOUNT.metal;
  const poly = a.pts.map(P.xy);
  if (!a._sub && !isRack(a) && ao(a, 'ridge') === 'hip' && poly.length >= 3) return layoutHip(a, mod, exs, P, win, poly);
  // ทิศที่แผงหัน: auto = ตั้งฉากกับขอบที่ยาวที่สุด เลือกด้านที่หันไปทางใต้
  let ang;
  const RL = a.ridge === 'line' && a.ridgeLn?.length === 2 && !isRack(a) ? a.ridgeLn.map(P.xy) : null;   // สันหลังคาที่ขีดเอง
  if (a._ang != null) ang = a._ang;   // ระนาบหนึ่งของหลังคาปั้นหยา: แถวแผงขนานชายคาของระนาบนั้น
  else if (a.face === 'manual') ang = Math.PI - (+a.faceDeg || 180)*D2R;
  else if (RL){ const e = Math.atan2(RL[1][1]-RL[0][1], RL[1][0]-RL[0][0]);   // แถวแผงขนานสัน
    ang = Math.cos(e) >= 0 ? e : e + Math.PI; if (Math.abs(Math.cos(e)) < 1e-6) ang = Math.sin(e) > 0 ? e : e + Math.PI; }
  else { let best = 0, e = 0; edgesOf(poly).forEach(([p,q]) => { const l = Math.hypot(q[0]-p[0], q[1]-p[1]); if (l > best){ best = l; e = Math.atan2(q[1]-p[1], q[0]-p[0]); } });
    ang = Math.cos(e) >= 0 ? e : e + Math.PI; if (Math.abs(Math.cos(e)) < 1e-6) ang = Math.sin(e) > 0 ? e : e + Math.PI; }
  // ขาตั้งเอียง: ใช้แนวขอบอาคารที่ทำให้แผงหันใกล้ทิศใต้ที่สุด (หมุนทีละ 90° จนเบี่ยงจากใต้ไม่เกิน 45°) หรือใต้ตรง 180°
  if (isRack(a) && a.face !== 'manual') ang = a.face === 'south' ? 0 : ang - Math.round(ang/(Math.PI/2))*Math.PI/2;
  const face = ((Math.PI - ang)/D2R % 360 + 360) % 360;
  const R = poly.map(p => rot(p, -ang)), RE = edgesOf(R);
  const EX = exs.map(x => { const r = x.pts.map(p => rot(p, -ang)); const xs = r.map(p=>p[0]), ys = r.map(p=>p[1]);
    return {r, e:edgesOf(r), cl:x.cl, bb:[Math.min(...xs)-x.cl, Math.min(...ys)-x.cl, Math.max(...xs)+x.cl, Math.max(...ys)+x.cl]}; });
  const t = (+a.tilt || 0)*D2R, P_ = (a.orient || M.orient) === 'P';
  const mw = P_ ? mod.W : mod.L, ml = P_ ? mod.L : mod.W, n = a.mount === 'ground' || (isRack(a) && !(ao(a, 'group') === 'string' && win)) ? Math.max(1, Math.round(+a.rows || 2)) : isRack(a) ? 2 : 1;
  const gap = 0.02, sb = Math.max(+a.setback || 0, 0.001);
  const dy1 = ml*Math.cos(t), depth = n*dy1 + (n-1)*gap, h = n*ml*Math.sin(t);
  const rowGap = isRack(a) ? Math.max(+ao(a, 'rgap') || 0.6, +a.sun > 0 ? h/Math.tan(+a.sun*D2R) : 0) : gap, low = isRack(a) ? +ao(a, 'low') || 0 : 0;
  const pitch = depth + rowGap, stepX = mw + gap, walkW = 0.6, walk = Math.max(0, Math.round(+a.walk || 0));
  const xs = R.map(p=>p[0]), ys = R.map(p=>p[1]);
  const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const fits = (x, y) => { const c = [[x,y],[x+mw,y],[x+mw,y+depth],[x,y+depth]];
    if (!pip(c[0], R)) return false;
    for (const [p,q] of RE) for (let i=0;i<4;i++) if (segD(c[i], c[(i+1)%4], p, q) < sb) return false;
    for (const E of EX){ if (x > E.bb[2] || x+mw < E.bb[0] || y > E.bb[3] || y+depth < E.bb[1]) continue;
      if (c.some(p => pip(p, E.r)) || pip(E.r[0], c)) return false;
      for (const [p,q] of E.e) for (let i=0;i<4;i++) if (segD(c[i], c[(i+1)%4], p, q) < E.cl) return false; }
    return true; };
  // สันหลังคา (ในกรอบหมุน: เส้น y = yr ขนานขอบยาว) — แผงต้องห่างสัน ridgeSb
  const ridge = isRack(a) ? 'none' : ao(a, 'ridge'), rsb = +ao(a, 'ridgeSb') || 0;
  const northUp = rot([0, 1], ang)[1] >= 0;   // แกน +y ในกรอบหมุนชี้ไปทางเหนือหรือไม่
  const yr = ridge === '_hip' ? y1 : RL ? rot([(RL[0][0]+RL[1][0])/2, (RL[0][1]+RL[1][1])/2], -ang)[1] : ridge === 'line' ? (y0 + y1)/2 : ridge === 'center' ? (y0 + y1)/2 : ridge === 'top' ? (northUp ? y1 : y0) : null;
  const fitsR = (x, y) => fits(x, y) && (yr == null || y >= yr + rsb - 1e-6 || y + depth <= yr - rsb + 1e-6);
  const blockMode = ao(a, 'group') === 'string' && a.mount !== 'ground' && win;
  let best = [], walks = 0, blocks = [];
  if (blockMode && isRack(a)){
    // โต๊ะละ 1 สตริง: แผงซ้อน 2 แถว ยาว k คอลัมน์ตามแนวตะวันออก–ตก (2×k แผง = เลขคู่) เว้น sgap ระหว่างโต๊ะ, rowGap ระหว่างแถว
    const sg = Math.max(0, +ao(a, 'sgap') || 0), big = (x1-x0)/stepX*(y1-y0)/pitch > 2500, oyN = big ? 2 : 6;
    const Ks = []; for (let K = win.hmax; K >= win.hmin; K--) Ks.push(K);
    let bestS = -1;
    for (let oy = 0; oy < oyN; oy++) for (const K of big ? Ks.slice(0, 2) : Ks){
      const out = [];
      for (let y = y0 + sb + oy*pitch/oyN; y + depth <= y1 + 1e-6; y += pitch) for (let x = x0; x + mw <= x1 + 1e-6;){
        if (!fitsR(x, y)){ x += 0.1; continue; }
        let k = 1; while (k < K && fitsR(x + k*stepX, y)) k++;
        out.push({x, y, k, short:k < win.hmin}); x += k*stepX - gap + (k < win.hmin ? 0.1 : sg); }
      const sc = out.reduce((s, b) => s + (b.short ? (b.k > 1 ? b.k : 0) : 2*b.k*(1 + 0.005*K)), 0);
      if (sc > bestS){ bestS = sc; blocks = out; }
    }
  } else if (blockMode){
    // กลุ่มละ 1 สตริง: 2 แถวคู่ (x, x+stepX) × k แผงจากสันลงชายคา, เว้น sgap ระหว่างกลุ่มทั้งสองทิศ
    const sg = Math.max(0, +ao(a, 'sgap') || 0), bw = 2*mw + gap, bp = bw + sg;
    const ok = (x, y) => fitsR(x, y) && fitsR(x + stepX, y);
    let bestN = -1;
    // _ph = บังคับตำแหน่งกลุ่มให้ตรงแนวกับระนาบฝั่งตรงข้าม (ปั้นหยา) แทนการหาเอง
    const starts = a._ph != null ? [x0 + md(a._ph - x0, bp)] : [0, 1, 2, 3].map(o => x0 + o*bp/4);
    for (const sx of starts){
      const out = [];
      for (let bx = sx; bx + bw <= x1 + 1e-6; bx += bp){
        let y = y0;
        while (y + depth <= y1 + 1e-6){
          if (!ok(bx, y)){ y += 0.1; continue; }
          let k = 0; while (k < win.hmax && y + k*pitch + depth <= y1 + 1e-6 && ok(bx, y + k*pitch)) k++;
          if (k >= win.hmin){ out.push({x:bx, y, k}); y += k*pitch - gap + sg; }
          else { out.push({x:bx, y, k, short:true}); y += Math.max(0.1, k*pitch); }
        }
      }
      const cnt = out.reduce((s, b) => s + (b.short ? 0 : 2*b.k), 0);
      if (cnt > bestN){ bestN = cnt; blocks = out; }
    }
  } else {
    const cells = (x1-x0)/stepX * (y1-y0)/pitch, steps = cells > 30000 ? 1 : cells > 6000 ? 2 : 4;
    const sxs = a._ph != null ? [x0 + md(a._ph - x0, stepX)] : Array.from({length:steps}, (_, ox) => x0 + ox*stepX/steps);
    // วางทีละช่วง (หลังคาจั่ว = ฝั่งละช่วง แยกที่สัน) · จุดเริ่มแถว: ระยะเลื่อนหยาบ + แถวแรกที่วางได้จริง (ไล่ทีละ 5 ซม.) — หลังคาแคบช่องว่างอาจเหลือแค่ไม่กี่ซม.
    const band = (ya, yb, r0) => { let bb = [], bw_ = 0, yf = null;
      for (let y = ya; y + depth <= yb + 1e-6 && yf == null; y += 0.05) for (const sx of sxs){ let hit = false; for (let x = sx; x + mw <= x1; x += stepX) if (fitsR(x, y)){ hit = true; break; } if (hit){ yf = y; break; } }
      const oys = Array.from({length:steps}, (_, oy) => ya + oy*pitch/steps); if (yf != null) oys.push(yf);
      for (const ys of oys) for (const sx of sxs){
        const out = []; let y = ys, r = r0, w = 0;
        while (y + depth <= yb + 1e-6){ for (let x = sx, c = 0; x + mw <= x1; x += stepX, c++) if (fitsR(x, y)) out.push({x, y, r, c});
          r++; y += pitch; if (walk && (r - r0) % walk === 0){ y += walkW; w++; } }
        if (out.length > bb.length){ bb = out; bw_ = w; } }
      return [bb, bw_]; };
    if (yr != null && yr > y0 + 0.01 && yr < y1 - 0.01){ const [b0, w0] = band(y0, yr, 0), [b1, w1] = band(yr, y1, 1000); best = [...b0, ...b1]; walks = w0 + w1; }
    else [best, walks] = band(y0, y1, 0);
  }
  // แผงทีละแผง (โต๊ะ n แถว)
  const mods = [], z0 = (+a.height||0) + (isRack(a) ? low : M.lift);
  // หลังคาเมทัลชีทที่มีสัน = หลังคาจั่ว/เพิงจริง: ความสูงอาคาร = ชายคา, หลังคาลาดขึ้นหาสันตามมุมที่กำหนด (ทั้ง 2 ฝั่ง) → แผงแนบระนาบหลังคา
  const gab = a.mount === 'metal' && yr != null && t > 0.001 ? {ang, yr, k:Math.tan(t), top:(+a.height||0) + Math.tan(t)*Math.max(yr - y0, y1 - yr, 0)} : null;
  const push = (x, y, i, extra) => { const yb = y + i*(dy1+gap), loc = [[x,yb],[x+mw,yb],[x+mw,yb+dy1],[x,yb+dy1]].map(p => rot(p, ang)), sd = yr != null && yb >= yr ? 1 : 0;
    mods.push({ll:loc.map(P.ll), c:rot([x+mw/2, yb+dy1/2], ang), z:gab ? gab.top - gab.k*Math.abs(yb + dy1/2 - yr) + M.lift : z0 + (i+0.5)*(ml*Math.sin(t)),
      tl:gab && sd ? -t : t, i, ai:a.id, side:sd, ...extra}); };
  let shortN = 0, mergeN = 0, smallN = 0;
  // กลุ่มแผงที่ติดกัน (ซ้าย-ขวา/บน-ล่าง) ต้องมีอย่างน้อย MIN_GRP แผง — กลุ่มเล็กกว่านี้แรงดันไม่ถึงช่วง MPPT ของอินเวอร์เตอร์ → ไม่วาง
  if (!blockMode && best.length){
    const at = new Map(best.map((cl, i) => [cl.r + ',' + cl.c, i])), seen = new Uint8Array(best.length), keep = [];
    best.forEach((cl, i) => { if (seen[i]) return; const grp = [i], st = [i]; seen[i] = 1;
      while (st.length){ const q = best[st.pop()];
        for (const [dr, dc] of [[0,1],[0,-1],[1,0],[-1,0]]){ const j = at.get((q.r + dr) + ',' + (q.c + dc)); if (j != null && !seen[j]){ seen[j] = 1; grp.push(j); st.push(j); } } }
      if (grp.length*n >= MIN_GRP) grp.forEach(j => keep.push(best[j])); else smallN += grp.length*n; });
    best = keep; }
  if (blockMode){
    const put = (list, blk) => { const tot = list.reduce((s, b) => s + 2*b.k, 0);
      list.forEach((b, q) => { if (isRack(a)){ for (let i = 0; i < 2; i++) for (let j = 0; j < b.k; j++) push(b.x + j*stepX, b.y, i, {r:blk + ':' + q, col:j, blk, slen:tot}); return; }
      for (let j = 0; j < b.k; j++) for (let col = 0; col < 2; col++) push(b.x + col*stepX, b.y + j*pitch, 0, {r:blk + ':' + q + ':' + j, col, blk, slen:tot}); }); };
    const sh = [];
    blocks.forEach((b, bi) => { if (!b.short) put([b], a.id + ':' + bi); else if (2*b.k >= MIN_GRP) sh.push(b); else smallN += 2*b.k; });
    // กลุ่มสั้น (ลึกไม่พอให้ได้ 1 สตริง เช่น พื้นที่แคบ/สามเหลี่ยม) → ต่อกลุ่มที่อยู่ติดกันในฝั่งเดียวกันของสันเป็นสตริงเดียว (เดินสายข้ามกลุ่ม) แทนการตัดทิ้ง
    sh.sort((p, q) => ((yr != null && p.y >= yr) - (yr != null && q.y >= yr)) || p.y - q.y || p.x - q.x);
    let acc = [], n = 0, g = 0;
    const flush = () => { if (n >= win.smin){ put(acc, a.id + ':m' + (g++)); mergeN++; } else shortN += n; acc = []; n = 0; };
    let side = null;
    for (const b of sh){ const sd = yr != null && b.y >= yr;
      if (acc.length && (sd !== side || n + 2*b.k > win.smax)) flush();
      side = sd; acc.push(b); n += 2*b.k; }
    if (acc.length) flush();
  }
  else for (const cl of best) for (let i=0; i<n; i++) push(cl.x, cl.y, i, {r:cl.r, col:cl.c});
  const lon = Math.max(...edgesOf(poly).map(([p,q]) => Math.hypot(q[0]-p[0], q[1]-p[1])));
  // ผลของทิศโดยประมาณ (เอียงหันเหนือเสียมากสุด) — หลังคาจั่ว: แต่ละฝั่งหันคนละทิศ
  const azOf = v => ((Math.atan2(v[0], v[1])/D2R) % 360 + 360) % 360;
  const faceS = yr == null ? face : azOf(rot([0, -1], ang)), faceN = azOf(rot([0, 1], ang));
  const ffOf = f => 1 - 0.006*(+a.tilt||0)*(1 - Math.cos((f-180)*D2R))/2;
  const ff = mods.length && (ridge === 'center' || ridge === 'line') ? mods.reduce((s, m) => s + ffOf(m.side ? faceN : faceS), 0)/mods.length : ffOf(yr == null ? face : faceS);
  // งานเสริมตามแนวสัน: ทางเดิน / ท่อน้ำ / รางสายไฟ, และราวกันตกรอบขอบ (พิกัด xy จริง)
  const feat = {};
  if (yr != null){
    const into = yr === y1 && ridge === 'top' ? -1 : yr === y0 && ridge === 'top' ? 1 : -1;   // ทิศจากสันเข้าในหลังคา
    const span = y => { const xs = []; RE.forEach(([p, q]) => { if ((p[1] - y)*(q[1] - y) < 0 || (p[1] === y && q[1] !== y))
      xs.push(p[0] + (y - p[1])*(q[0] - p[0])/(q[1] - p[1])); }); return xs.length >= 2 ? [Math.min(...xs) + 0.3, Math.max(...xs) - 0.3] : null; };
    const line = off => { const y = yr + into*off, s = span(y); return s && s[1] > s[0] ? [rot([s[0], y], ang), rot([s[1], y], ang)] : null; };
    // ในช่วงระยะห่างจากสัน: ทางเดินอยู่กลาง, ท่อน้ำด้านหนึ่ง, ไลฟ์ไลน์ + รางสายไฟอีกด้าน
    const O = (ridge === 'center' || ridge === 'line') ? {walk:0, pipe:0.45, life:-0.4, tray:-0.75} : {tray:0.15, life:0.4, walk:0.7, pipe:1.0};
    if (ao(a, 'wk') === '1') feat.walk = line(O.walk);
    if (ao(a, 'pipe') === '1') feat.pipe = line(O.pipe);
    if (ao(a, 'tray') === '1') feat.tray = line(O.tray);
    if (ao(a, 'life') === '1') feat.life = line(O.life);
  }
  if (ao(a, 'guard') === '1' && a.mount !== 'ground') feat.guard = poly;
  const segLen = l => l ? Math.hypot(l[1][0]-l[0][0], l[1][1]-l[0][1]) : 0;
  // ความยาวราวจริงตามแนวลาด (ขอบจั่ววิ่งขึ้นสัน ยาวกว่าระยะบนแปลน)
  const zr = p => gab ? gab.top - gab.k*Math.abs(rot(p, -ang)[1] - yr) : 0;
  const len3 = (p, q) => { const yp = rot(p, -ang)[1] - (yr ?? 0), yq = rot(q, -ang)[1] - (yr ?? 0);
    const parts = gab && yp*yq < 0 ? (s => { const x = [p[0] + (q[0]-p[0])*s, p[1] + (q[1]-p[1])*s]; return [[p, x], [x, q]]; })(yp/(yp - yq)) : [[p, q]];
    return parts.reduce((s, [u, v]) => s + Math.hypot(v[0]-u[0], v[1]-u[1], zr(v) - zr(u)), 0); };
  feat.len = {walk:segLen(feat.walk), pipe:segLen(feat.pipe), tray:segLen(feat.tray), life:segLen(feat.life),
    lposts:feat.life ? Math.ceil(segLen(feat.life)/window.ROOF_SPEC.lifePost) + 1 : 0, guard:feat.guard ? edgesOf(poly).reduce((s, [p, q]) => s + len3(p, q), 0) : 0,
    posts:feat.guard ? edgesOf(poly).reduce((s, [p, q]) => s + Math.ceil(len3(p, q)/window.ROOF_SPEC.guardPost), 0) : 0};
  return {a, ang, rowGap, low, hTop:low + h, face:yr == null ? face : faceS, faceN:(ridge === 'center' || ridge === 'line') ? faceN : null, mw, ml, n, t, stepX, pitch, mods, cells:best.length, walks, spanX:x1-x0,
    m2:shoelace(poly), per:perim(poly), lon, ff, poly, blockMode:!!blockMode, shortN, mergeN, smallN, feat, ridge, yr, gab,
    // ตำแหน่งตาราง (ตามแนวขนานชายคา) ที่ใช้จริง — ใช้จัดแผงระนาบตรงข้ามให้ตรงกัน
    ph:blockMode ? (blocks.length ? md(blocks[0].x, 2*mw + gap + Math.max(0, +ao(a, 'sgap') || 0)) : null) : (best.length ? md(best[0].x, stepX) : null),
    perX:blockMode ? 2*mw + gap + Math.max(0, +ao(a, 'sgap') || 0) : stepX, widX:blockMode ? 2*mw + gap : mw};
}
const md = (v, m) => ((v % m) + m) % m;
/* หลังคาปั้นหยา (ลาด 4 ฝั่ง หรือทุกขอบของรูปหลายเหลี่ยมนูน): แตะมุมหลังคาอย่างเดียว ระบบหาสัน + ตะเข้เอง
   ความสูงหลังคา = ชายคา + tan(มุม) × ระยะถึงขอบชายคาที่ใกล้ที่สุด → แต่ละขอบได้ 1 ระนาบ (สี่เหลี่ยม: คางหมู 2 + สามเหลี่ยม 2, จัตุรัส = พีระมิด) */
function hipFaces(poly){
  const cw = poly.reduce((s, p, i) => { const q = poly[(i+1) % poly.length]; return s + p[0]*q[1] - q[0]*p[1]; }, 0) < 0;
  const E = edgesOf(poly).map(([p, q]) => { const dx = q[0]-p[0], dy = q[1]-p[1], l = Math.hypot(dx, dy) || 1, s = cw ? -1 : 1; return {p, q, n:[-dy/l*s, dx/l*s]}; });   // n = ตั้งฉากชี้เข้าในหลังคา
  const d = (e, x) => e.n[0]*(x[0]-e.p[0]) + e.n[1]*(x[1]-e.p[1]);
  const clip = (Q, f) => { const out = []; Q.forEach((p, i) => { const q = Q[(i+1) % Q.length], fp = f(p), fq = f(q);
    if (fp <= 1e-9) out.push(p); if ((fp < -1e-9 && fq > 1e-9) || (fp > 1e-9 && fq < -1e-9)){ const s = fp/(fp - fq); out.push([p[0] + (q[0]-p[0])*s, p[1] + (q[1]-p[1])*s]); } }); return out; };
  const faces = E.map((e, i) => { let F = poly; E.forEach((g, j) => { if (j !== i && F.length >= 3) F = clip(F, x => d(e, x) - d(g, x)); }); return {e, i, F}; })
    .filter(f => f.F.length >= 3 && shoelace(f.F) > 0.5);
  return {E, faces, d}; }
function layoutHip(a, mod, exs, P, win, poly){
  const {E, faces, d} = hipFaces(poly), t = (+a.tilt || 0)*D2R, base = +a.height || 0, subs = [];
  const off = {wk:'0', life:'0', pipe:'0', tray:'0', guard:'0'};
  const FA = faces.map(f => { const e = f.e; let ang = Math.atan2(e.q[1]-e.p[1], e.q[0]-e.p[0]); if (rot(e.n, -ang)[1] < 0) ang += Math.PI; return {f, ang}; });   // ชายคาอยู่ด้านล่าง (y ต่ำ) ของกรอบหมุน
  const run = (x, ph) => layoutOne({...a, ...off, pts:x.f.F.map(P.ll), _sub:true, _ang:x.ang, ridge:'_hip', ridgeLn:null, _ph:ph}, mod, exs, P, win);
  // ระนาบที่หันตรงข้ามกัน (ชายคาขนานกัน) วางพร้อมกัน: กลุ่มแผงสองฝั่งสันตรงกันเป็นแนวเดียว (กรอบหมุนฝั่งตรงข้าม x กลับทิศ → สะท้อนตำแหน่ง)
  const mir = L => L.ph == null ? null : md(-L.ph - L.widX, L.perX), res = [], done = new Set();
  FA.forEach((x, i) => { if (done.has(i)) return; done.add(i);
    const j = FA.findIndex((y, k) => !done.has(k) && x.f.e.n[0]*y.f.e.n[0] + x.f.e.n[1]*y.f.e.n[1] < -0.995);
    if (j < 0){ res[i] = run(x); return; } done.add(j);
    const A1 = run(x), B1 = run(FA[j], mir(A1)), B2 = run(FA[j]), A2 = run(x, mir(B2));
    [res[i], res[j]] = A1.mods.length + B1.mods.length >= A2.mods.length + B2.mods.length ? [A1, B1] : [A2, B2]; });
  FA.forEach(({f, ang}, fi) => { const L = res[fi];
    L.mods.forEach(m => { m.ang = ang; m.r = fi + '~' + m.r; if (m.blk) m.blk = fi + '~' + m.blk; });
    subs.push({L, f}); });
  const mods = subs.flatMap(s => s.L.mods), L0 = subs.reduce((b, s) => s.L.mods.length > (b?.mods.length ?? -1) ? s.L : b, null) || layoutOne({...a, _sub:true, ridge:'none'}, mod, exs, P, win);
  const ff = mods.length ? subs.reduce((s, x) => s + x.L.ff*x.L.mods.length, 0)/mods.length : L0.ff;
  const dirs = subs.filter(s => s.L.mods.length).sort((p, q) => q.L.mods.length - p.L.mods.length).map(s => ({face:s.L.face, n:s.L.mods.length}));
  // สัน = ขอบบนของระนาบคางหมู (จุดที่สูงสุด 2 จุดของระนาบ) — ใช้วางทางเดิน/ไลฟ์ไลน์/รางสายไฟ/ท่อน้ำ
  let rl = null, rn = null;
  for (const {f} of subs){ const hs = f.F.map(x => d(f.e, x)), mx = Math.max(...hs), top = f.F.filter((x, i) => hs[i] > mx - 0.05);
    if (top.length >= 2){ const s = [top[0], top.at(-1)], l = Math.hypot(s[1][0]-s[0][0], s[1][1]-s[0][1]); if (l > 0.5 && (!rl || l > Math.hypot(rl[1][0]-rl[0][0], rl[1][1]-rl[0][1]))){ rl = s; rn = f.e.n; } } }
  const feat = {}, line = o => rl && [[rl[0][0] - rn[0]*o, rl[0][1] - rn[1]*o], [rl[1][0] - rn[0]*o, rl[1][1] - rn[1]*o]];
  if (rl){ if (ao(a, 'wk') === '1') feat.walk = line(0); if (ao(a, 'pipe') === '1') feat.pipe = line(0.45); if (ao(a, 'tray') === '1') feat.tray = line(-0.75); if (ao(a, 'life') === '1') feat.life = line(-0.4); }
  if (ao(a, 'guard') === '1') feat.guard = poly;
  const segLen = l => l ? Math.hypot(l[1][0]-l[0][0], l[1][1]-l[0][1]) : 0;
  feat.len = {walk:segLen(feat.walk), pipe:segLen(feat.pipe), tray:segLen(feat.tray), life:segLen(feat.life),
    lposts:feat.life ? Math.ceil(segLen(feat.life)/window.ROOF_SPEC.lifePost) + 1 : 0, guard:feat.guard ? perim(poly) : 0,   // ชายคาปั้นหยาสูงเท่ากันทุกด้าน → ราวยาวเท่าเส้นรอบรูป
    posts:feat.guard ? edgesOf(poly).reduce((s, [p, q]) => s + Math.ceil(Math.hypot(q[0]-p[0], q[1]-p[1])/window.ROOF_SPEC.guardPost), 0) : 0};
  const lon = Math.max(...edgesOf(poly).map(([p, q]) => Math.hypot(q[0]-p[0], q[1]-p[1])));
  return {...L0, a, mods, cells:subs.reduce((s, x) => s + x.L.cells, 0), walks:0, m2:shoelace(poly), per:perim(poly), lon, ff, poly, feat, ridge:'hip', yr:null, gab:null,
    face:dirs[0]?.face ?? L0.face, faceN:null, dirs, blockMode:subs.some(s => s.L.blockMode), shortN:subs.reduce((s, x) => s + x.L.shortN, 0), smallN:subs.reduce((s, x) => s + (x.L.smallN || 0), 0), mergeN:subs.reduce((s, x) => s + x.L.mergeN, 0),
    hip:{base, k:Math.tan(t), E:E.map(e => ({p:e.p, n:e.n})), faces:subs.map(s => s.f.F), ridge:rl}};
}
/* ---------- inverter & string sizing ---------- */
function sizeSystem(N, mod){
  const c = S.cfg, k = 1 + mod.tc/100*(c.tmin-25);
  const vocC = mod.voc*k, vmpC = mod.vmp*k, vmpH = mod.vmp*(1 + mod.tc/100*(c.tcell-25));
  let best = null;
  for (const iv of invList()){
    const {smax, smin} = sWin(iv, mod, vocC, vmpC, vmpH);
    if (smin > smax || N < smin) continue;
    const inputs = iv.mppt*iv.spm; let first = 0;
    for (let n=1; n<=80; n++){
      // สตริงยาวที่สุดที่เสียแผงไม่เกิน ~1% (อย่างน้อย 2 แผง) เทียบกับแบบที่ใช้แผงได้มากที่สุด
      const opts = []; for (let s=smax; s>=smin; s-=2){ const st = Math.min(Math.floor(N/s), n*inputs); opts.push({s, st, used:st*s}); }
      const top = Math.max(...opts.map(o => o.used)), tol = Math.max(2, N*0.01);
      const bs = opts.find(o => o.used >= top - tol && o.st > 0) || null;
      if (!bs || !bs.st) continue;
      const kwp = bs.used*mod.wp/1000, ratio = kwp/(n*iv.ac);
      if (ratio > c.dcac*1.12 && n < 80) continue;
      if (!first) first = n; if (n > first+1) break;
      const lost = (N - bs.used)/N;
      const score = Math.abs(ratio - c.dcac)*2 + lost*6 + n*0.04 + (ratio < 0.8 ? 2 : 0);
      if (!best || score < best.score) best = {iv, n, ...bs, kwp, ratio, score, smin, smax, vocC, vmpH, inputs};
    }
  }
  if (!best) return null;
  const per = Array.from({length:best.n}, (_, i) => Math.floor(best.st/best.n) + (i < best.st % best.n ? 1 : 0));
  best.per = per;
  best.perMppt = Math.ceil(Math.max(...per)/best.iv.mppt);
  best.iscOk = best.perMppt*mod.isc*1.0 <= best.iv.isc;
  return best;
}

// สตริงความยาวไม่เท่ากัน (กลุ่มแผง): เลือกรุ่น/จำนวนอินเวอร์เตอร์ ใช้สตริงที่แรงดันอยู่ในช่วงของรุ่นนั้น
function sizeStrings(lens, mod){
  const c = S.cfg, k = 1 + mod.tc/100*(c.tmin-25);
  const vocC = mod.voc*k, vmpC = mod.vmp*k, vmpH = mod.vmp*(1 + mod.tc/100*(c.tcell-25));
  const total = lens.reduce((s, l) => s + l, 0); let best = null;
  for (const iv of invList()){
    const {smax, smin} = sWin(iv, mod, vocC, vmpC, vmpH);
    const idx = lens.map((l, i) => i).filter(i => lens[i] >= smin && lens[i] <= smax).sort((p, q) => lens[q] - lens[p]);
    if (!idx.length) continue;
    const inputs = iv.mppt*iv.spm; let first = 0;
    for (let n = 1; n <= 80; n++){
      const st = Math.min(idx.length, n*inputs), pick = idx.slice(0, st), used = pick.reduce((s, i) => s + lens[i], 0);
      const kwp = used*mod.wp/1000, ratio = kwp/(n*iv.ac);
      if (ratio > c.dcac*1.12 && n < 80) continue;
      if (!first) first = n; if (n > first+1) break;
      const lost = (total - used)/total, score = Math.abs(ratio - c.dcac)*2 + lost*6 + n*0.04 + (ratio < 0.8 ? 2 : 0);
      if (!best || score < best.score){ const ls = pick.map(i => lens[i]);
        best = {iv, n, st, used, kwp, ratio, score, smin, smax, vocC, vmpH, inputs, pick, s:Math.max(...ls), sLo:Math.min(...ls), lens:ls}; }
    }
  }
  if (!best) return null;
  best.per = Array.from({length:best.n}, (_, i) => Math.floor(best.st/best.n) + (i < best.st % best.n ? 1 : 0));
  best.perMppt = Math.ceil(Math.max(...best.per)/best.iv.mppt);
  best.iscOk = best.perMppt*mod.isc <= best.iv.isc;
  best.kinds = [...new Set(best.lens)].sort((p, q) => q - p);
  return best;
}

/* ---------- ตำแหน่งจุดติดตั้งอินเวอร์เตอร์ (จิ้มบนแผนที่) ----------
   ห้อง/ผนังอุปกรณ์หมุนให้ขนานกับขอบอาคารที่ใกล้ที่สุด ด้านหลัง (y = D) ชิดผนังนั้น
   จิ้มนอกอาคาร = ติดผนังด้านนอก (outdoor) · จิ้มในอาคาร = ติดผนังด้านใน (indoor, ภาพ 3D ซูมเข้าไปในอาคาร) */
const PIN_MAX = 60;   // ม. — จุด INV ต้องอยู่ในอาคารหรือห่างขอบพื้นที่ไม่เกินนี้
function placeRoom(out, rc = RC()){
  const Lr = out.room, pin = rc?.pin; if (!Lr || !pin || !out.P) return null;
  const q = out.P.xy(pin), AW = Math.max(Lr.AW || 0, Lr.W), AD = Math.max(Lr.AD || 0, Lr.D);
  let best = null;
  for (const A of out.areas){ const pl = A.poly;
    for (let i = 0; i < pl.length; i++){ const a = pl[i], b = pl[(i+1) % pl.length], dx = b[0]-a[0], dy = b[1]-a[1], l2 = dx*dx + dy*dy; if (l2 < 0.01) continue;
      const t = Math.max(0, Math.min(1, ((q[0]-a[0])*dx + (q[1]-a[1])*dy)/l2)), d = Math.hypot(q[0] - a[0] - dx*t, q[1] - a[1] - dy*t);
      if (!best || d < best.d) best = {d, a, b, t, A}; } }
  const host = out.areas.find(A => pip(q, A.poly)) || null, indoor = !!(host && +host.a.height > 0);
  if (!host && (!best || best.d > PIN_MAX)){ out.pinFar = best ? best.d : Infinity; return null; }   // ไกลอาคารเกินไป = แตะพลาด → ไม่ใช้
  let e2 = [0, 1], O = [q[0] - AW/2, q[1] - AD/2], snap = false;
  if (best && best.d <= AD + 6){ const len = Math.hypot(best.b[0]-best.a[0], best.b[1]-best.a[1]), u = [(best.b[0]-best.a[0])/len, (best.b[1]-best.a[1])/len], n = [-u[1], u[0]];
    const tm = Math.min(0.5, AW/2/len), t = Math.max(tm, Math.min(1 - tm, best.t)), F = [best.a[0] + u[0]*len*t, best.a[1] + u[1]*len*t];
    const nIn = pip([F[0] + n[0]*0.3, F[1] + n[1]*0.3], best.A.poly), pinIn = pip(q, best.A.poly);
    e2 = (nIn === pinIn) ? [-n[0], -n[1]] : n;            // ชี้จากจุดที่จิ้มเข้าหาผนัง
    const e1 = [e2[1], -e2[0]]; O = [F[0] - e1[0]*AW/2 - e2[0]*AD, F[1] - e1[1]*AW/2 - e2[1]*AD]; snap = true; }
  let e1 = [e2[1], -e2[0]]; const rot = +rc.rot || 0;
  if (rot){ const C = [O[0] + e1[0]*AW/2 + e2[0]*AD/2, O[1] + e1[1]*AW/2 + e2[1]*AD/2], r = rot*Math.PI/180, c = Math.cos(r), s = Math.sin(r);   // หมุนเองรอบจุดกึ่งกลาง (ทวนเข็ม +)
    const R_ = v => [v[0]*c - v[1]*s, v[0]*s + v[1]*c]; e1 = R_(e1); e2 = R_(e2); O = [C[0] - e1[0]*AW/2 - e2[0]*AD/2, C[1] - e1[1]*AW/2 - e2[1]*AD/2]; }
  const W_ = (u, v) => [O[0] + e1[0]*u + e2[0]*v, O[1] + e1[1]*u + e2[1]*v];
  return {O, e1, e2, rot, ang:Math.atan2(e1[1], e1[0]), AW, AD, snap, indoor, hostId:indoor ? host.a.id : null,
    hostName:host?.a.name || '', corners:[W_(0,0), W_(AW,0), W_(AW,AD), W_(0,AD)].map(out.P.ll), front:out.P.ll(W_(AW/2, -1.2))};
}

/* ผลการผลิตรายเดือน/รายปี: กระจายพลังงานปีแรกตามแดดเฉลี่ยรายเดือนของไทย (GHI kWh/m²/วัน ภาคกลาง, NASA POWER โดยประมาณ)
   รายปี: แผง N-type ลดลงปีแรก 1% แล้วปีละ 0.4% (ตามการรับประกันผู้ผลิตทั่วไป) */
const SUN_TH = [4.9, 5.4, 5.6, 5.8, 5.3, 4.9, 4.7, 4.6, 4.5, 4.6, 4.8, 4.7], MDAYS = [31,28,31,30,31,30,31,31,30,31,30,31];
const MON_TH = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
function prodCalc(kwh){ const w = SUN_TH.map((g, i) => g*MDAYS[i]), sw = w.reduce((s, x) => s + x, 0);
  const mon = w.map(x => kwh*x/sw), yrs = []; let cum = 0;
  for (let y = 1; y <= 30; y++){ const f = (1 - 0.01)*Math.pow(1 - 0.004, y - 1), e = kwh*f; cum += e; yrs.push({y, e, cum}); }
  return {mon, yrs}; }
// หมายเหตุ PVsyst: ใส่ในทุกรายงาน (PDF, CSV, รูปผัง, ข้อมูลส่ง Claude, แท็บ 2)
function pvNote(){ const rk = (R?.areas || []).filter(L => isRack(L.a) && L.mods.some(m => m.on)), gs = [...new Set(rk.map(L => fmt(L.rowGap, 2)))];
  return 'ควรใช้โปรแกรม PVsyst ยืนยันผลการติดตั้งอีกครั้งก่อนติดตั้งจริง — ค่าพลังงานในเอกสารนี้เป็นค่าประมาณ'
    + (gs.length ? ` และยังไม่ได้หักเงาบังระหว่างแถวแผง (ช่องว่างแถว ${gs.join(', ')} ม.)` : ''); }
function prodHtml(kwh, kwp, print){ if (!kwh) return ''; const {mon, yrs} = prodCalc(kwh), mx = Math.max(...mon);
  const bars = mon.map((e, i) => `<div class="pm"><i style="height:${(e/mx*100).toFixed(0)}%"></i><b>${fmt(e/1000, 1)}</b><span>${MON_TH[i]}</span></div>`).join('');
  const pick = yrs.filter(r => [1, 5, 10, 15, 20, 25, 30].includes(r.y));
  return `<div class="prod${print ? ' rp' : ''}">${print ? '' : '<h3>ผลการผลิตไฟฟ้าโดยประมาณ</h3>'}
    <div class="pmon">${bars}</div><div class="pnote">MWh/เดือน · ปีแรกรวม ${fmt(kwh)} kWh (${fmt(kwh/Math.max(kwp, 0.001))} kWh/kWp) · เฉลี่ย ${fmt(kwh/12)} kWh/เดือน · ${fmt(kwh/365)} kWh/วัน</div>
    <table class="ptab"><thead><tr><th>ปีที่</th>${pick.map(r => `<th>${r.y}</th>`).join('')}</tr></thead><tbody>
    <tr><th>kWh/ปี</th>${pick.map(r => `<td>${fmt(r.e)}</td>`).join('')}</tr>
    <tr><th>สะสม MWh</th>${pick.map(r => `<td>${fmt(r.cum/1000, 0)}</td>`).join('')}</tr></tbody></table>
    <div class="pnote">รวม 30 ปี ≈ ${fmt(yrs[29].cum/1000, 0)} MWh · ปีที่ 30 เหลือ ${fmt(yrs[29].e/kwh*100, 1)}% · คิดแผงเสื่อมปีแรก 1% แล้วปีละ 0.4% (รับประกันกำลังผลิต 30 ปี แผง N-type) · กระจายรายเดือนตามแดดเฉลี่ยประเทศไทย ใช้ประเมินเบื้องต้น</div><div class="pnote" style="font-weight:700;color:#92400e">หมายเหตุ: ${esc(pvNote())}</div></div>`; }

const strTxt = s => s.sLo && s.sLo !== s.s ? `${s.sLo}–${s.s}` : `${s.s}`;

/* ---------- main calculation ---------- */
let R = null;
function calc(){
  const mod = getMod(), c = S.cfg;
  for (const a of S.areas) if (a.kind === 'ex' && a.ctr && OBS[a.ot]?.draw === 'pt') a.pts = shapeObs(a);   // กล่อง/ต้นไม้: รูปตามขนาด
  const pv = S.areas.filter(a => a.kind === 'pv' && a.pts.length >= 3), ex = S.areas.filter(a => a.kind === 'ex' && a.pts.length >= 3);
  const all = S.areas.flatMap(a => a.pts);
  const out = {mod, areas:[], mods:[], N:0, sys:null, warn:[]};
  if (!all.length) return out;
  const P = projOf(all); out.P = P;
  const exs = ex.map(a => ({pts:a.pts.map(P.xy), cl:Math.max(+a.clr || 0.3, 0.001)}));
  const win = stringWindow(mod); out.win = win;
  // โครงการเก่า: ดาดฟ้า/พื้นดิน (รวม "เมทัลชีท + ไม่มีสัน" ที่เกิดจากปุ่มดาดฟ้าเดิม) → โต๊ะขาตั้งเอียงหันใต้ ทำครั้งเดียว
  for (const a of pv) if (a.fv !== 3){ if (a.fv !== 2){ if (isRack(a) || a.ridge === 'none') mountDef(a, isRack(a) ? a.mount : 'flat', true); }
    else if (isRack(a) && +a.sun === 45 && +a.tilt === latTilt(a)){ a.tilt = MOUNT[a.mount].tilt; a.sun = MOUNT[a.mount].sun; }   // ค่าตั้งต้นเดิมที่ยังไม่ได้แก้เอง → ค่าใหม่
    a.fv = 3; }
  for (const a of pv) out.areas.push(sizeArea(layoutArea(a, mod, exs, P, win), mod, P));
  // อาคาร 2 หลังขึ้นไป + "แยกตามอาคาร": แต่ละอาคารออกแบบสตริง/อินเวอร์เตอร์/ห้อง INV ของตัวเอง แล้วรวมผลทั้งโครงการ
  if (isSplit() && out.areas.length > 1){
    if (S.room?.pin){ const id = bldAt(S.room.pin, out); if (id){ Object.assign(RC(id), {pin:S.room.pin, rot:S.room.rot}); } delete S.room.pin; delete S.room.rot; }   // ย้ายหมุดเดิมไปอาคารที่ใกล้ที่สุด
    const cap = out.areas.reduce((s, L) => s + L.mods.length, 0);
    out.groups = out.areas.map((L, gi) => { const g = {mod, P, win, a:L.a, gi, areas:[L], warn:[]};
      sizeOut(g, c.limit > 0 ? c.limit*L.mods.length/Math.max(cap, 1) : 0); roomOut(g, RC(L.a.id)); g.boq = makeBoq(g, true); return g; });
    out.mods = out.areas.flatMap(L => L.mods); out.cap = cap;
    out.N = out.groups.reduce((s, g) => s + g.N, 0); out.kwp = out.N*mod.wp/1000; out.kwh = out.groups.reduce((s, g) => s + g.kwh, 0);
    for (const g of out.groups) out.warn.push(...g.warn.map(w => `${g.a.name}: ${w}`));
    if (c.limit > 0 && cap*mod.wp/1000 > c.limit) out.warn.push(`จำกัดกำลังที่ ${fmt(c.limit,2)} kWp (แบ่งตามสัดส่วนพื้นที่แต่ละอาคาร · วางได้ ${fmt(cap*mod.wp/1000,2)} kWp)`);
    out.sys = aggSys(out.groups);
    const sg = out.groups.find(g => g.a.id === roomSel) || out.groups.find(g => g.room) || out.groups[0];
    roomSel = sg.a.id; Object.assign(out, {room:sg.room, roomA:sg.roomA, place:sg.place, selG:sg});
    out.boq = mergeBoq(out); mdbWarn(out);
    return out;
  }
  if (!S.room?.pin && S.rooms){ const r0 = Object.values(S.rooms).find(x => x.pin); if (r0){ Object.assign(RC(), {pin:r0.pin, rot:r0.rot, type:r0.type}); delete r0.pin; } }   // กลับมาห้องเดียว: ใช้หมุดของอาคารแรก
  sizeOut(out, c.limit);
  if (c.limit > 0 && out.cap*mod.wp/1000 > c.limit) out.warn.push(`จำกัดกำลังที่ ${fmt(c.limit,2)} kWp (พื้นที่วางได้ ${fmt(out.cap*mod.wp/1000,2)} kWp)`);
  roomOut(out, RC());
  out.boq = makeBoq(out); mdbWarn(out);
  return out;
}
// อาคาร "กำหนดขนาด": เก็บเฉพาะแผงที่ใกล้จุดยึด (a.anc ลากย้ายบนแผนที่ได้) ให้ได้ตาม kWp ที่ตั้ง
// แบบกลุ่มสตริง = เก็บทั้งกลุ่ม (สตริงไม่ขาด) · แบบเต็มพื้นที่ = เก็บรายแผง · แผงที่เหลือแสดงเป็นกรอบจาง (พื้นที่ว่างที่ย้ายไปได้)
// กำหนดจำนวนแถว (a.szRows): เลือกแผงติดกัน k แถวขนานชายคา ยาวแถวละ n/k แผง ใกล้จุดยึดที่สุด
function pickRows(L, ms, n, k, A){
  const per = Math.ceil(n/k), rh = L.ml*Math.cos(L.t), rowTol = rh + (L.rowGap || 0) + 0.3, colTol = L.stepX + (L.blockMode ? Math.max(0, +ao(L.a, 'sgap') || 0) : 0) + 0.3, faces = {};
  ms.forEach(m => { const q = rot(m.c, -(m.ang ?? L.ang)); (faces[(m.ang ?? '') + '|' + (m.side || 0)] ??= []).push({m, x:q[0], y:q[1]}); });
  let best = null;
  for (const f of Object.values(faces)){
    const rows = []; f.sort((p, q) => p.y - q.y).forEach(p => { const r = rows.at(-1); if (r && p.y - r.y < 0.05) r.c.push(p); else rows.push({y:p.y, c:[p]}); });
    rows.forEach(r => r.c.sort((p, q) => p.x - q.x));
    rows.forEach((r0, i) => { const win = [r0]; let y = r0.y;
      for (let j = i + 1; j < rows.length && win.length < k; j++) if (rows[j].y - y > rh*0.9){ if (rows[j].y - y > rowTol) break; win.push(rows[j]); y = rows[j].y; }
      if (win.length < k) return;
      for (const s of r0.c){
        const take = win.map(r => { let st = r.c.findIndex(p => p.x >= s.x - L.stepX*0.3); if (st < 0 || r.c[st].x - s.x > L.stepX*0.7) return [];
          const o = [r.c[st]]; while (o.length < per && r.c[st+1] && r.c[st+1].x - r.c[st].x <= colTol) o.push(r.c[++st]); return o; });
        const seq = []; for (let j = 0; j < per; j++) for (const t of take) if (t[j]) seq.push(t[j].m);
        const sel = seq.slice(0, n), dd = dist2([sel.reduce((z, m) => z + m.c[0], 0)/sel.length, sel.reduce((z, m) => z + m.c[1], 0)/sel.length], A);
        if (!best || sel.length > best.sel.length || (sel.length === best.sel.length && dd < best.dd)) best = {sel, dd}; } }); }
  return best?.sel || []; }
function sizeArea(L, mod, P){ const a = L.a;
  if (a.fill !== 'size' || !(+a.kwp > 0) || !L.mods.length) return L;
  const n = Math.max(1, Math.floor(+a.kwp*1000/mod.wp)), ms = L.mods;
  const cx = ms.reduce((s, m) => s + m.c[0], 0)/ms.length, cy = ms.reduce((s, m) => s + m.c[1], 0)/ms.length;
  const A = a.anc ? P.xy(a.anc) : [cx, cy];
  L.anc = P.ll(A); L.cap0 = ms.length;
  const k = Math.max(0, Math.round(+a.szRows || 0));
  if (k){ const want = Math.max(1, n > 1 ? n - n % 2 : n), sel = pickRows(L, ms, want, k, A); if (sel.length > 2 && sel.length % 2) sel.pop();
    if (sel.length){ const keep = new Set(sel); L.spare = ms.filter(m => !keep.has(m)); L.mods = sel; if (sel.length < want) L.rowShort = {k, got:sel.length, want};
      if (L.blockMode){ const w = stringWindow(mod), sn = Math.max(1, Math.ceil(sel.length/(w?.smax || sel.length))); let i = 0;   // จัดสตริงใหม่ให้อยู่ในแถวที่เลือก (เลขคู่)
        for (let q = 0; q < sn; q++){ const left = sel.length - i, len = q === sn - 1 ? left : Math.ceil(left/(sn - q)/2)*2; for (let e = i + len; i < e; i++) sel[i].blk = a.id + ':z' + q; }
        L.shortN = L.mergeN = 0; }
      return L; }
    L.rowShort = {k, got:0, want}; }
  if (n >= ms.length){ L.sizeShort = n; return L; }
  const units = {}; ms.forEach((m, i) => (units[m.blk || '#' + i] ??= []).push(m));
  const us = Object.values(units).map(u => ({u, d:Math.hypot(u.reduce((s, m) => s + m.c[0], 0)/u.length - A[0], u.reduce((s, m) => s + m.c[1], 0)/u.length - A[1])})).sort((p, q) => p.d - q.d);
  const keep = new Set(); let room = n;
  let dl = 0;   // ไม่หยิบกลุ่มที่อยู่ไกลจากกองหลักมาเติม (แผงกระจัดกระจาย) — เติมได้เฉพาะกลุ่มที่ไม่ไกลเกิน 1.5 เท่าของกลุ่มล่าสุด
  for (const x of us){ if (dl && x.d > dl*1.5 + 3) break; if (x.u.length <= room){ x.u.forEach(m => keep.add(m)); room -= x.u.length; dl = x.d; } if (!room) break; }
  L.spare = ms.filter(m => !keep.has(m)); L.mods = ms.filter(m => keep.has(m)); return L; }
// จัดสตริง + เลือกอินเวอร์เตอร์ ของพื้นที่ใน o.areas (ทั้งโครงการ หรือ อาคารเดียว)
function sizeOut(o, lim){
  const mod = o.mod, c = S.cfg, win = o.win;
  let mods = o.areas.flatMap(L => L.mods); o.cap = mods.length;
  let N = mods.length; if (lim > 0) N = Math.min(N, Math.floor(lim*1000/mod.wp));
  let used = 0;
  const smallN = o.areas.reduce((s, L) => s + (L.smallN || 0), 0);
  if (smallN) o.warn.push(`ไม่วางกลุ่มแผงย่อยที่ติดกันน้อยกว่า ${MIN_GRP} แผง รวม ${smallN} แผง (มุมหลังคา/ช่องแคบ — แรงดันไม่พอเข้าช่วง MPPT ของอินเวอร์เตอร์)`);
  if (o.areas.some(L => L.blockMode)){
    // แผงแบบกลุ่ม = สตริงละกลุ่ม, แผงแบบเต็มพื้นที่ = แบ่งเป็นสตริงยาวเท่ากัน (ยาวที่สุดที่ไม่เกินช่วง)
    const strs = [], byBlk = {};
    mods.forEach(m => { if (m.blk) (byBlk[m.blk] ??= []).push(m); });
    for (const [k, ms] of Object.entries(byBlk)) strs.push({ms, len:ms.length});
    const grid = mods.filter(m => !m.blk);
    if (grid.length && win){ const s = win.smax; for (let i = 0; i + s <= grid.length; i += s) strs.push({ms:grid.slice(i, i + s), len:s}); }
    let room = N, keep = []; for (const x of strs){ if (x.len <= room){ keep.push(x); room -= x.len; } }   // จำกัดกำลัง: ตัดทั้งกลุ่ม
    o.sys = keep.length ? sizeStrings(keep.map(x => x.len), mod) : null;
    mods.forEach(m => m.on = false);
    if (o.sys) o.sys.pick.forEach(i => keep[i].ms.forEach(m => m.on = true));
    used = o.sys ? o.sys.used : 0;
    const shortN = o.areas.reduce((s, L) => s + L.shortN, 0);
    const mergeN = o.areas.reduce((s, L) => s + (L.mergeN || 0), 0);
    if (mergeN) o.warn.push(`พื้นที่แคบ/ลึกไม่พอ: ต่อกลุ่มแผงสั้นที่อยู่ติดกันรวมเป็นสตริงเดียว ${mergeN} สตริง (เดินสายข้ามกลุ่ม) — ถ้ารูปพื้นที่ไม่ตรงหลังคาจริง ให้ขีดใหม่ตามมุมหลังคา`);
    if (shortN) o.warn.push(`ตัดกลุ่มแผงที่สั้นเกินไป ${shortN} แผง (สตริงสั้นกว่า ${win.smin} แผง → Vmp ตอนร้อนต่ำกว่า MPPT ของอินเวอร์เตอร์)`);
    if (o.sys && o.sys.kinds.length > o.sys.n*o.sys.iv.mppt) o.warn.push(`สตริงยาว ${o.sys.kinds.length} แบบ (${o.sys.kinds.join(', ')} แผง) มากกว่าจำนวน MPPT — สตริงที่ต่อขนานใน MPPT เดียวกันต้องยาวเท่ากัน ตรวจการจัดกลุ่มอีกครั้ง`);
  } else {
    o.sys = N ? sizeSystem(N, mod) : null;
    used = o.sys ? o.sys.used : 0;
    if (o.sys){ o.sys.sLo = o.sys.s; o.sys.kinds = [o.sys.s]; }
    mods.forEach((m, i) => m.on = i < used);
  }
  o.mods = mods; o.N = used; o.kwp = used*mod.wp/1000;
  o.kwh = o.areas.reduce((s, L) => s + L.mods.filter(m => m.on).length*mod.wp/1000*c.yield*L.ff, 0);
  for (const L of o.areas) if (L.rowShort) o.warn.push(`${o.areas.length > 1 ? L.a.name + ': ' : ''}${L.rowShort.got ? `วาง ${L.rowShort.k} แถวได้ ${L.rowShort.got} แผง จากที่ต้องการ ${L.rowShort.want} แผง — เพิ่มจำนวนแถว` : `วาง ${L.rowShort.k} แถวไม่ได้ (หลังคาแต่ละฝั่งมีแถวไม่พอ) — จัดแบบอัตโนมัติแทน`}`);
  for (const L of o.areas) if (L.autoGrid != null) o.warn.push(`${o.areas.length > 1 ? L.a.name + ': ' : ''}หลังคาแคบ — จัด "กลุ่มละ 1 สตริง" ได้แผงไม่พอสตริงขั้นต่ำ (${L.autoGrid} แผง) จึงวางเต็มพื้นที่แทน ได้ ${L.mods.length} แผง (สตริงเดินข้ามแถว/ข้ามฝั่งสัน)`);
  for (const L of o.areas) if (L.a.mount !== 'ground' && ao(L.a, 'guard') === '0' && !areaRes(L.a) && L.mods.some(m => m.on)) o.warn.push(`${o.areas.length > 1 ? L.a.name + ': ' : ''}ไม่มีราวกันตกรอบขอบ — งานบนหลังคาต้องใช้ไลฟ์ไลน์ + เข็มขัดนิรภัยตลอดเวลา`);
  if (o.areas.length && !mods.length) o.warn.push('วางแผงไม่ได้เลย — พื้นที่เล็กเกินไปหรือระยะร่นมากเกินไป');
  if (mods.length && !o.sys) o.warn.push('หาอินเวอร์เตอร์ที่เหมาะสมไม่ได้ — จำนวนแผงน้อยกว่าสตริงขั้นต่ำ หรือลองเปลี่ยนยี่ห้อ/ระบบเฟส');
  if (o.sys){ const s = o.sys;
    const cut = N - used;
    if (cut > 0) o.warn.push(`ตัดแผงออก ${cut} แผงให้ลงสตริงพอดี (สตริงละ ${strTxt(s)} แผง)`);
    if (!s.iscOk) o.warn.push(`กระแสต่อ MPPT ${fmt(s.perMppt*mod.isc,1)} A เกินพิกัด ${s.iv.isc} A — ตรวจสอบรุ่นอินเวอร์เตอร์`);
    if (s.ratio > 1.35) o.warn.push(`DC/AC = ${fmt(s.ratio,2)} สูง อาจเกิด clipping`);
    const op = optOf(s.iv), rs = rsdOf(s.iv);
    if (S.cfg.opt !== '0' && !op) o.warn.push(`ออปติไมเซอร์ที่เลือกใช้กับ ${s.iv.brand} ${s.iv.name} ไม่ได้ — ไม่ได้คิดออปติไมเซอร์`);
    if (op?.tbc) o.warn.push(`${op.name}: ค่า Vin/Isc/ช่วงสตริง/ราคา เป็นค่าชั่วคราวอิง MERC-1300W-P — ตรวจกับ datasheet ก่อนยื่นราคา`);
    if (op) mlpeChk(op, mod).forEach(e => o.warn.push(`${op.name}: ${e} — เลือกรุ่นอื่น/อัตราส่วนอื่น`));
    if (op?.id === 'gsp600' && s.s > 28) o.warn.push(`Sungrow SP600S: สตริงละ ${s.s} ตัว > 28 → แรงดันหลังสั่งหยุดอาจเกิน 30 V (กฟน. ข้อ 4.13)`);
    if (S.cfg.rsd !== '0' && !op?.rsd && !rs) o.warn.push(`Rapid shutdown ที่เลือกใช้กับ ${s.iv.brand} ${s.iv.name} ไม่ได้`);
    if (rs) mlpeChk(rs, mod).forEach(e => o.warn.push(`${rs.name}: ${e}`));
    // วสท. 2568 ข้อ 4.3.12: ระบบบนอาคารต้องมี rapid shutdown (ยกเว้นพื้นดิน ทุ่นลอยน้ำ โครงสร้างเปิดโล่งไม่ติดอาคาร เช่น ลานจอดรถ)
    if (S.cfg.vstd === '1' && !op?.rsd && !rs && !s.iv.micro && o.areas.some(L => L.a.mount !== 'ground' && L.mods.some(m => m.on)))
      o.warn.push('วสท. 2568 ข้อ 4.3.12: ระบบติดบนอาคารต้องมี Rapid shutdown — นอกแนวแผง ≤ 30 V และในแนวแผง ≤ 80 V ภายใน 30 วินาที (ออปติไมเซอร์/RSD ระดับแผง หรือระบบ PV HCS ตาม UL 3741) + ปุ่มหยุดฉุกเฉินใกล้ทางเข้าอาคาร — เลือกได้ในแท็บ 2');
    // วสท. 2568 ข้อ 4.3.11: ด้าน DC ต้องมี AFCI (IEC 63027 / UL 1699B) — ยกเว้นไมโครอินเวอร์เตอร์ ≤ 80 V, solar farm, ทุ่นลอยน้ำ, โครงสร้างเปิดโล่ง
    const af = afciOf(s.iv);
    if (S.cfg.vstd === '1' && af !== 1 && !s.iv.micro && o.areas.some(L => L.a.mount !== 'ground' && L.mods.some(m => m.on)))
      o.warn.push(af === 'o'
        ? `วสท. 2568 ข้อ 4.3.11: ต้องมี AFCI ด้าน DC — ${s.iv.brand} ${s.iv.name} มี AFCI เป็น option ต้องระบุรุ่น/ออปชันที่มี AFCI ตอนสั่งซื้อ`
        : `วสท. 2568 ข้อ 4.3.11: ต้องมี AFCI ด้าน DC — ไม่มีข้อมูล AFCI ของ ${s.iv.brand} ${s.iv.name} ตรวจ datasheet (IEC 63027 / UL 1699B)`); }
}
const afciOf = iv => (window.INV_AFCI || {})[iv.id];
// จุดตั้งต้นของ INV: กึ่งกลางขอบด้านใต้สุด (ยาว ≥ 2 ม.) ของอาคารแรก ห่างผนัง 1 ม. ออกนอก (หรือเข้าใน ถ้าเป็นห้องในอาคาร)
function autoPin(o, inside){ const A = o.areas?.[0]; if (!A?.poly || !o.P) return null; const pl = A.poly;
  const cx = pl.reduce((s, p) => s + p[0], 0)/pl.length, cy = pl.reduce((s, p) => s + p[1], 0)/pl.length; let best = null;
  pl.forEach((a, i) => { const b = pl[(i+1) % pl.length], len = Math.hypot(b[0]-a[0], b[1]-a[1]); if (len < 2) return;
    const m = [(a[0]+b[0])/2, (a[1]+b[1])/2]; if (!best || m[1] < best.m[1] - 0.5) best = {m, a, b, len}; });
  if (!best) return null; const {m, a, b, len} = best; let n = [-(b[1]-a[1])/len, (b[0]-a[0])/len];
  if (pip([m[0] + n[0]*0.3, m[1] + n[1]*0.3], pl)) n = [-n[0], -n[1]];   // ให้ n ชี้ออกนอกอาคาร
  const k = inside ? -1 : 1; return o.P.ll([m[0] + n[0]*k, m[1] + n[1]*k]); }
function roomOut(o, rc){
  const rmC = {...(rc || {}), cat:catOf(rc)};   // ประเภทแยกตามอาคารได้ (rc.cat) ไม่ตั้ง = ตามโครงการ (S.cat)
  o.room = o.sys && window.ROOM ? ROOM.layout(o.sys, rmC) : null;
  o.roomA = o.room ? ROOM.assess(o.room, o.sys, rmC) : null;
  o.place = placeRoom(o, rc);
  // ยังไม่ได้จิ้มจุด INV: วางชิดผนังด้านใต้ของอาคารให้ก่อน (นอกอาคาร = ผนังด้านนอก · ในอาคาร = ผนังด้านใน) ไม่ลอยกลางพื้นดิน
  if (!o.place && o.room && !rc?.pin){ const ap = autoPin(o, rc?.type === 'in'); if (ap){ delete o.pinFar; o.place = placeRoom(o, {...rc, pin:ap}); if (o.place) o.place.auto = true; } }
  o.acRun = acRunOf(o);
  if (o.room && !o.room.fit) o.warn.push('ห้องอินเวอร์เตอร์: ' + o.room.msgs[0]);
  else if (o.roomA && !o.roomA.hOK) o.warn.push('ห้องอินเวอร์เตอร์: ' + o.roomA.lim.at(-1));
}

/* ---------- หลายอาคาร: ห้อง INV แยกตามอาคาร ---------- */
let roomSel = null;   // อาคารที่กำลังดูห้อง INV (แท็บ 4 / ภาพ 3D)
const pvCount = () => S.areas.filter(a => a.kind === 'pv' && a.pts.length >= 3).length;
const isSplit = () => (S.cfg.split || 'per') === 'per' && pvCount() > 1;
// ค่าห้อง INV: โครงการเดียว = S.room · แยกอาคาร = S.rooms[id] (ตั้งต้นชนิดห้องเหมือนห้องหลัก)
function RC(id){ S.room ||= {type:'out', W:0, D:0};
  if (!isSplit() || !id) return S.room;
  S.rooms ||= {}; return S.rooms[id] ||= {type:S.room.type || 'out', W:0, D:0}; }
const curRC = () => RC(R?.groups ? roomSel : null);
// อาคารที่จุด ll อยู่ข้างใน หรือใกล้ขอบที่สุด
function bldAt(ll, o = R){ if (!o?.P || !o.areas?.length) return null; const q = o.P.xy(ll); let best = null;
  for (const A of o.areas){ if (pip(q, A.poly)) return A.a.id;
    A.poly.forEach((a, i) => { const b = A.poly[(i+1) % A.poly.length], dx = b[0]-a[0], dy = b[1]-a[1], l2 = dx*dx + dy*dy || 1e-9;
      const t = Math.max(0, Math.min(1, ((q[0]-a[0])*dx + (q[1]-a[1])*dy)/l2)), d = Math.hypot(q[0]-a[0]-dx*t, q[1]-a[1]-dy*t);
      if (!best || d < best.d) best = {d, id:A.a.id}; }); }
  return best?.id || null; }
// ระบบรวมทั้งโครงการ (ใช้แสดงสรุป) จากระบบของแต่ละอาคาร
function aggSys(gs){ const ss = gs.map(g => g.sys).filter(Boolean); if (!ss.length) return null;
  const sum = f => ss.reduce((s, x) => s + f(x), 0), ac = sum(s => s.n*s.iv.ac), kwp = sum(s => s.kwp);
  const lens = ss.flatMap(s => s.lens || Array(s.st).fill(s.s));
  return {multi:true, list:gs.filter(g => g.sys).map(g => ({name:g.a.name, sys:g.sys})), iv:ss[0].iv, n:sum(s => s.n), st:sum(s => s.st), used:sum(s => s.used), kwp, ac, ratio:kwp/ac,
    s:Math.max(...ss.map(s => s.s)), sLo:Math.min(...ss.map(s => s.sLo ?? s.s)), smin:ss[0].smin, smax:ss[0].smax, vocC:ss[0].vocC, vmpH:ss[0].vmpH,
    per:ss.flatMap(s => s.per), lens, kinds:[...new Set(lens)].sort((p, q) => q - p), iscOk:ss.every(s => s.iscOk), perMppt:Math.max(...ss.map(s => s.perMppt))}; }
// "SUN2000-50KTL-M3 × 2 + SUN2000-12K × 1"
const invTxt = sys => { if (!sys) return ''; const L = sys.multi ? sys.list.map(x => x.sys) : [sys], m = {};
  L.forEach(s => m[s.iv.name] = (m[s.iv.name] || 0) + s.n); return Object.entries(m).map(([k, n]) => `${k} × ${n}`).join(' + '); };
const acKw = sys => sys.multi ? sys.ac : sys.n*sys.iv.ac;
// รายการระดับโครงการ: คิดครั้งเดียวจากกำลังรวม (ไม่บวกซ้ำทุกอาคาร)
const PROJ_K = new Set(['mdb','test','permit','crane','eng','meter','lbl','ct3','ctsec','cttb','mv']);
const MDB_K = new Set(['mdb','meter','ct3','ctsec','cttb']);   // คิดตามจำนวน MDB ที่มีอาคารเชื่อมต่อ (MDB ละ 1 ชุด)
const PROJ_P = {mdb:kw => Math.max(15000, 120*kw), test:kw => Math.max(10000, 200*kw), permit:kw => kw <= 10 ? 15000 : kw <= 200 ? 45000 : kw <= 1000 ? 90000 : 150000,
  crane:kw => Math.max(8000, 150*kw), eng:kw => Math.max(20000, 250*kw)};
function mergeBoq(out){ const secs = [], byT = {}, rooms = [], seen = {}, mKw = {};
  for (const g of out.groups) if (g.sys) mKw[mdOf(g)] = (mKw[mdOf(g)] || 0) + g.kwp;
  const multi = Object.keys(mKw).length > 1;
  for (const g of out.groups) for (const s of g.boq){
    if (s.room){ rooms.push({t:`${s.t.replace(/^\d+\.\s*/, '')} — ${g.a.name}`, items:s.items.map(it => ({...it, k:it.k + '@' + g.a.id}))}); continue; }
    const t = s.t.replace(/^\d+\.\s*/, ''); let S_ = byT[t]; if (!S_){ S_ = byT[t] = {t, items:[]}; secs.push(S_); }
    for (const it of s.items){
      if (PROJ_K.has(it.k)){ const md = mdOf(g), pm = multi && MDB_K.has(it.k), key = pm && md > 1 ? it.k + '@m' + md : it.k, o = seen[key];
        if (!o){ const n = {...it, k:key}; if (pm){ n.name += ' — MDB ' + md; if (it.k === 'mdb' && md > 1) n.bk = key; }
          if (PROJ_P[it.k]) n.p0 = Math.round(PROJ_P[it.k](pm ? mKw[md] : out.kwp)); seen[key] = n; S_.items.push(n); }
        else if (it.p0 > o.p0 && !PROJ_P[it.k]) Object.assign(o, {...it, k:o.k, name:o.name}); continue; }
      const same = S_.items.find(x => x.k.split('@')[0] === it.k && x.spec === it.spec && x.p0 === it.p0);
      if (same){ same.qty = Math.round((same.qty + it.qty)*100)/100; same.note = ''; continue; }
      const dup = S_.items.some(x => x.k.split('@')[0] === it.k);
      S_.items.push({...it, k:dup ? it.k + '@' + g.a.id : it.k, note:[g.a.name, it.note].filter(Boolean).join(' · ')}); } }
  const iOther = secs.findIndex(s => /งานอื่น/.test(s.t));
  secs.splice(iOther < 0 ? secs.length : iOther, 0, ...rooms);
  secs.forEach((s, i) => s.t = `${i + 1}. ${s.t}`);
  return secs; }

/* ---------- cable helpers ---------- */
const brk = I => window.BREAKERS.find(b => b >= I) || window.BREAKERS.at(-1);
function acCable(I, Lm, ph, rating){
  let par = 1; while (rating/par > 380) par++;
  for (const [mm, amp, r] of window.CABLES){ if (amp < rating/par) continue;
    const vd = (ph === 3 ? Math.sqrt(3)*I*Lm/1000*r/par/400 : 2*I*Lm/1000*r/par/230)*100;
    if (vd <= 1.5 || mm === 240) return {mm, par, vd}; }
  return {mm:240, par, vd:0};
}
const gnd = mm => mm <= 16 ? mm : mm <= 35 ? 16 : ([25,35,50,70,95].find(x => x >= mm/2) || 95);
// ขนาดสายตาม IEC 60364-5-52 (XLPE/CV ทองแดง บนรางเคเบิล วิธี E): Iz = ค่าตาราง × k อุณหภูมิ 40°C × k จัดกลุ่ม (ตามจำนวนชุดขนาน) ≥ In/ชุด
// และแรงดันตก ≤ 1.5% ที่กระแสใช้งานสูงสุด Ib — ใหญ่เกิน 240 mm² → เดินขนานเพิ่มชุด
const OHM = {2.5:7.41, 300:0.0601, ...Object.fromEntries(window.CABLES.map(x => [x[0], x[2]]))};
function iecCable(Ib, In, Lm, ph){ const K = window.IEC_K;
  for (let par = 1; par <= 8; par++){ const k = K.amb40*K.grp[Math.min(par, K.grp.length) - 1];
    for (const [mm, a2, a3, od] of window.IEC_E){ if (mm > 240 && par < 8) continue; const Iz = (ph === 3 ? a3 : a2)*k;
      if (Iz < In/par) continue;
      const vd = (ph === 3 ? Math.sqrt(3)*Ib*Lm/1000*OHM[mm]/par/400 : 2*Ib*Lm/1000*OHM[mm]/par/230)*100;
      if (vd <= 1.5) return {mm, par, Iz, k, vd, od}; } }
  const r = window.IEC_E.at(-1); return {mm:r[0], par:8, Iz:(ph === 3 ? r[2] : r[1])*K.amb40*K.grp[7], k:K.amb40*K.grp[7], vd:0, od:r[3]}; }
// รางเคเบิลมีฝา สูง 100 มม.: พื้นที่สาย ≤ 40% และวางเรียงชั้นเดียวได้ (ให้ตรงกับค่าจัดกลุ่ม)
function trayW(cab, ph){ const od = cab.od*(ph === 3 ? 1 : 0.8), g = od*0.55;   // + สายกราวด์
  const area = cab.par*(Math.PI/4)*(od*od + g*g), wide = cab.par*(od + g + 10) + 20;
  return window.TRAY_W.find(w => area <= 0.4*w*100 && wide <= w) || window.TRAY_W.at(-1); }
/* ---------- ตู้ MDB หลายจุด: S.mdbs[i] = {ll, ct, a} (a = พิกัดเมน ของ MDB 2 ขึ้นไป) · อาคาร a.mdb = เลข MDB (1..N) ---------- */
const MDB_MAX = 10, MDB_C = ['#e8590c','#0b7285','#7048e8','#c2255c','#2b8a3e','#1864ab','#862e9c','#5c940d','#a61e4d','#495057'];
const mdbN = () => Math.max(1, Math.min(MDB_MAX, Math.round(+S.cfg.mdbN) || 1));
const MD = i => { if (!S.mdbs){ S.mdbs = []; if (S.mdb) S.mdbs[0] = {ll:S.mdb, ct:S.ctPin}; delete S.mdb; delete S.ctPin; }   // งานเก่า (หมุดเดียว) → MDB 1
  return S.mdbs[i - 1] ||= {}; };
const mdbLab = i => mdbN() > 1 ? 'MDB ' + i : 'MDB', mdbList = () => Array.from({length:mdbN()}, (_, k) => k + 1);
const areaMdb = a => Math.min(mdbN(), Math.max(1, Math.round(+a?.mdb) || 1));
const mdOf = o => areaMdb(o.a || o.areas?.[0]?.a);
const mdbAmp = i => +(i === 1 ? S.cfg.mdbA : MD(i).a) || 0;
// สิ่งที่ต่อเข้า MDB: แยกอาคาร = ทุกอาคาร · รวมห้องเดียว = ห้อง INV รวม (เก็บไว้ที่อาคารแรก)
const mdbBlds = () => { const pv = S.areas.filter(a => a.kind === 'pv' && a.pts.length >= 3); return isSplit() ? pv : pv.slice(0, 1); };
const mdbBldName = a => !isSplit() && pvCount() > 1 ? 'ห้อง INV รวม' : a.name;
const mdbOpts = () => mdbList().map(i => [i, 'MDB ' + i]);
const mdbCount = () => sel('cfg.mdbN', mdbN(), 'ตู้ MDB ที่ต้องเชื่อมต่อ มีกี่จุด', Array.from({length:MDB_MAX}, (_, k) => [k + 1, `${k + 1} จุด`]));
const mdbPicks = () => mdbN() > 1 ? mdbBlds().map(a => sel(`area.${a.id}.mdb`, areaMdb(a), `${esc(mdbBldName(a))} → เชื่อมกับ`, mdbOpts())).join('') : '';
function mdbWarn(o){ if (mdbN() < 2 || !o.sys) return; const used = new Set(o.groups ? o.groups.filter(g => g.sys).map(mdOf) : [mdOf(o)]);
  for (const i of mdbList()){ if (!used.has(i)) o.warn.push(`MDB ${i}: ยังไม่มีอาคารเชื่อมต่อ — เลือกอาคารที่ปุ่ม 🔌 MDB (แท็บ 1) หรือลดจำนวน MDB`);
    else if (!MD(i).ll) o.warn.push(`MDB ${i}: ยังไม่วางหมุดบนแผนที่ — ใช้ระยะ INV → MDB ${fmt(+S.cfg.dac || 0)} ม. จากแท็บ 2`); } }
// ระยะเดินสาย AC จากจุดตั้งอินเวอร์เตอร์ถึงตู้ MDB เดิม (หมุด "ห้องไฟฟ้า") และถึงจุด CT — เดินตามแนวฉาก + ขึ้น/ลง 6 ม.
// แนวเดินสาย AC: จากจุด INV เข้าขอบอาคารที่ใกล้ที่สุด → เดินตามขอบ (ด้านที่สั้นกว่า) → ถึงตู้ MDB · MDB อยู่อาคารอื่น = ข้ามตรงจุดที่สองอาคารใกล้กันที่สุด แล้วเดินตามขอบอาคารนั้นต่อ
const dist2 = (p, q) => Math.hypot(p[0]-q[0], p[1]-q[1]);
function onEdge(poly, q){ let best = null, s = 0;
  edgesOf(poly).forEach(([a, b], i) => { const dx = b[0]-a[0], dy = b[1]-a[1], l = Math.hypot(dx, dy); if (l < 1e-6) return;
    const t = Math.max(0, Math.min(1, ((q[0]-a[0])*dx + (q[1]-a[1])*dy)/(l*l))), p = [a[0] + dx*t, a[1] + dy*t], dd = dist2(p, q);
    if (!best || dd < best.d) best = {d:dd, p, s:s + l*t}; s += l; });
  return best; }
function alongEdge(poly, A_, B_){ const T = perim(poly); let s = 0; const vs = poly.map((p, i) => { const r = {p, s}; s += dist2(p, poly[(i+1) % poly.length]); return r; });
  const fw = (a, b) => { const len = md(b - a, T); return vs.map(v => ({p:v.p, k:md(v.s - a, T)})).filter(v => v.k > 1e-6 && v.k < len - 1e-6).sort((x, y) => x.k - y.k).map(v => v.p); };
  return md(B_.s - A_.s, T) <= T/2 ? [A_.p, ...fw(A_.s, B_.s), B_.p] : [A_.p, ...fw(B_.s, A_.s).reverse(), B_.p]; }
function edgeRoute(polys, own, a, b){
  if (!own) return [a, b];
  const A_ = onEdge(own, a), other = polys.find(p => p !== own && pip(b, p)) || (pip(b, own) || onEdge(own, b).d < 3 ? null : polys.filter(p => p !== own).find(p => onEdge(p, b).d < 3));
  if (!other){ const B_ = onEdge(own, b); if (dist2(a, b) <= A_.d + B_.d) return [a, b]; return [a, ...alongEdge(own, A_, B_), b]; }
  let c = null; const tryPt = (p, flip) => { const e1 = flip ? onEdge(own, p) : onEdge(other, p), q = e1.p, x = flip ? [q, p] : [p, q]; if (!c || e1.d < c.d) c = {d:e1.d, x}; };
  own.forEach(p => tryPt(p, false)); other.forEach(p => tryPt(p, true));
  return [a, ...alongEdge(own, A_, onEdge(own, c.x[0])), ...alongEdge(other, onEdge(other, c.x[1]), onEdge(other, b)), b]; }
function acRunOf(o){ const c = S.cfg, P = o.P, M = MD(mdOf(o)), md = M.ll;
  if (!md || !P || !o.place) return {len:+c.dac || 0, lenCt:+c.dac || 0, auto:false};
  const pc = o.place.corners.map(P.xy), a = [pc.reduce((s, p) => s + p[0], 0)/4, pc.reduce((s, p) => s + p[1], 0)/4], b = P.xy(md);
  const polys = S.areas.filter(x => x.kind === 'pv' && x.pts.length >= 3).map(x => x.pts.map(P.xy));
  const own = polys.find(p => pip(a, p)) || polys.map(p => ({p, d:onEdge(p, a).d})).sort((x, y) => x.d - y.d)[0]?.p;
  const route = q => edgeRoute(polys, own, a, q).filter((p, i, r) => !i || dist2(p, r[i-1]) > 0.05), plen = r => r.reduce((s, p, i) => s + (i ? dist2(p, r[i-1]) : 0), 0) + 6;   // + 6 ม. ขึ้น-ลงแนวดิ่ง
  const rb = route(b);
  return {len:plen(rb), lenCt:M.ct ? plen(route(P.xy(M.ct))) : plen(rb), auto:true, pts:rb.map(P.ll)}; }

/* ---------- BOQ ---------- */
function makeBoq(o, part){
  const sec = [], c = S.cfg, mod = o.mod, sys = o.sys; if (!o.N || !sys) return sec;
  const iv = sys.iv, n = sys.n, PR = window.PRICES;
  // p = ราคาต่อหน่วยอ้างอิง (ไม่ระบุ = ดูจาก PRICES ตาม key), bk = key สำหรับราคาที่จำไว้ (ราคาที่ขึ้นกับรุ่น/ขนาด)
  const add = (s, k, name, spec, qty, unit, note='', p, bk) => s.items.push({k, name, spec, qty:Math.ceil(qty*100)/100, unit, note,
    p0:Math.round(p ?? PR[k.replace(/^(metal|flat|ground)/, '')] ?? 0), bk:bk || k});
  const modP = mod.wp*(window.MOD_THB_WP[mod.id] ?? window.MOD_THB_WP.custom), invP = window.INV_THB[iv.id] ?? iv.ac*1700;
  const S1 = {t:'1. แผงโซลาร์และอินเวอร์เตอร์', items:[]};
  add(S1, 'pv', 'แผงโซลาร์เซลล์', `${mod.name} · Voc ${mod.voc} V · Isc ${mod.isc} A`, o.N, 'แผง', `${fmt(o.kwp,2)} kWp`, modP, 'pv|' + mod.id + '|' + mod.wp);
  add(S1, 'inv', 'อินเวอร์เตอร์ On-grid', `${iv.brand} ${iv.name} · ${iv.ac} kW ${iv.ph} เฟส${S.cfg.vstd === '1' ? (afciOf(iv) === 1 ? ' · มี AFCI ด้าน DC (วสท. ข้อ 4.3.11)' : ' · ต้องมี AFCI ด้าน DC — IEC 63027 / UL 1699B (วสท. ข้อ 4.3.11)') : ''}`, n, 'เครื่อง', `DC/AC ${fmt(sys.ratio,2)}`, invP, 'inv|' + iv.name);
  sec.push(S1);
  // runs per module-row (rails) and per table (legs)
  const on = o.mods.filter(m => m.on), runs = [], tables = [];
  const grp = (keyFn) => { const g = {}; on.forEach(m => (g[keyFn(m)] ??= []).push(m.col)); return Object.values(g).flatMap(cols => {
    const s = [...new Set(cols)].sort((a,b)=>a-b), r = []; let len = 1; for (let i=1;i<=s.length;i++){ if (i<s.length && s[i]===s[i-1]+1) len++; else { r.push(len); len = 1; } } return r; }); };
  const S2 = {t:'2. ระบบโครงสร้างยึดแผง', items:[]};
  const byMount = {};
  for (const L of o.areas){ const k = L.a.mount; (byMount[k] ??= []).push(L); }
  for (const [mt, Ls] of Object.entries(byMount)){
    const ids = new Set(Ls.map(L => L.a.id)), sub = on.filter(m => ids.has(m.ai)); if (!sub.length) continue;
    const stepX = Ls[0].stepX, rr = (() => { const g = {}; sub.forEach(m => (g[m.ai+'|'+m.r+'|'+m.i] ??= []).push(m.col));
      return Object.values(g).flatMap(cols => { const s = [...new Set(cols)].sort((a,b)=>a-b), r = []; let len = 1;
        for (let i=1;i<=s.length;i++){ if (i<s.length && s[i]===s[i-1]+1) len++; else { r.push(len); len = 1; } } return r; }); })();
    const tb = (() => { const g = {}; sub.forEach(m => (g[m.ai+'|'+m.r] ??= []).push(m.col));
      return Object.values(g).flatMap(cols => { const s = [...new Set(cols)].sort((a,b)=>a-b), r = []; let len = 1;
        for (let i=1;i<=s.length;i++){ if (i<s.length && s[i]===s[i-1]+1) len++; else { r.push(len); len = 1; } } return r; }); })();
    const runL = rr.map(k => k*stepX + 0.1), railM = runL.reduce((s,l) => s + 2*l, 0);
    // ราง 4.2 ม./เส้น: ช่วงสั้น (เช่นกลุ่มคู่ 2 แผง) ตัดจากเส้นเดียวกันได้ → คิดตามความยาวรวม + เผื่อเศษตัด 5%
    const bars = Math.min(runL.reduce((s,l) => s + 2*Math.ceil(l/4.2), 0), Math.ceil(railM*1.05/4.2)), splice = runL.reduce((s,l) => s + 2*(Math.ceil(l/4.2)-1), 0);
    const endC = rr.length*4, midC = rr.reduce((s,k) => s + 2*(k-1), 0);
    const tag = MOUNT[mt].name;
    if (mt === 'metal'){
      const feet = runL.reduce((s,l) => s + 2*(Math.ceil(l/1.2)+1), 0);
      add(S2, mt+'rail', 'รางอะลูมิเนียม (Rail)', `${tag} · ยาว 4.2 ม./เส้น (รวม ${fmt(railM)} ม.)`, bars, 'เส้น');
      add(S2, mt+'foot', 'ตัวยึดหลังคา (L-feet / Roof clamp)', 'ตามลอนเมทัลชีท ระยะ ≤ 1.2 ม.', feet, 'ชุด');
      add(S2, mt+'spl', 'ข้อต่อราง (Rail splice)', '', splice, 'ชุด');
    } else if (mt === 'flat'){
      const legs = runL.reduce((s,l) => s + Math.ceil(l/1.5)+1, 0);
      add(S2, mt+'rail', 'รางอะลูมิเนียม (Rail)', `${tag} · ยาว 4.2 ม./เส้น (รวม ${fmt(railM)} ม.)`, bars, 'เส้น');
      add(S2, mt+'leg', 'ขาตั้งเอียง หน้า-หลัง (Tilt leg set)', `มุมเอียง ${Ls[0].a.tilt}° ระยะ ≤ 1.5 ม.`, legs, 'ชุด');
      add(S2, mt+'base', 'ฐานคอนกรีตถ่วง / พุกเคมี', 'ตรวจโครงสร้างดาดฟ้าก่อน', legs*2, 'จุด', 'ประมาณการ');
      add(S2, mt+'spl', 'ข้อต่อราง (Rail splice)', '', splice, 'ชุด');
    } else {
      const tLen = tb.map(k => k*stepX + 0.1), posts = tLen.reduce((s,l) => s + 2*(Math.ceil(l/3)+1), 0);
      add(S2, mt+'post', 'เสาเหล็ก / เสาเข็มเกลียว', `โต๊ะ ${Ls[0].a.rows || 2} แถว · ระยะเสา ≤ 3 ม.`, posts, 'ต้น', 'ขึ้นกับผลเจาะสำรวจดิน');
      add(S2, mt+'raft', 'คานเอียง (Rafter)', `มุมเอียง ${Ls[0].a.tilt}°`, posts/2, 'ชุด');
      add(S2, mt+'purl', 'แปรับแผง (Purlin / Rail)', `ยาว 4.2 ม./เส้น (รวม ${fmt(railM)} ม.)`, bars, 'เส้น');
      add(S2, mt+'fence', 'รั้วรอบพื้นที่ + ประตู', 'รั้วตาข่าย สูง 2 ม.', Ls.reduce((s,L) => s + L.per, 0), 'ม.');
    }
    add(S2, mt+'mid', 'แคลมป์กลาง (Mid clamp)', `สำหรับกรอบแผง ${Math.round(mod.L*1000)}×${Math.round(mod.W*1000)}`, midC, 'ตัว');
    add(S2, mt+'end', 'แคลมป์ปลาย (End clamp)', '', endC, 'ตัว');
    add(S2, mt+'gclip', 'คลิปกราวด์ราง / แผง (Grounding clip)', '', rr.length*2 + sub.length, 'ตัว');
    if (mt !== 'ground'){
      const RS = window.ROOF_SPEC, fsum = k => Ls.reduce((s, L) => s + (L.feat.len[k] || 0), 0);
      const walkM = Ls.reduce((s,L) => s + L.walks*L.spanX, 0);
      if (walkM > 0) add(S2, mt+'walk', 'ทางเดินระหว่างแถว (Walkway)', 'กว้าง 0.6 ม.', walkM, 'ม.');
      const wkR = fsum('walk');
      if (wkR > 0) add(S2, mt+'wkr', 'ทางเดินตามแนวสันหลังคา (Walkway)', `เหล็กฉีก XS-32 ชุบกัลวาไนซ์จุ่มร้อน กว้าง ${RS.walkW} ม. ท่อนละ ${RS.walkSec} ม. (รวม ${fmt(wkR,1)} ม.)`,
        Ls.reduce((s, L) => s + Math.ceil((L.feat.len.walk || 0)/RS.walkSec), 0), 'ท่อน', 'รวมขายึด', PR.wkr, 'wkr');
      const gM = fsum('guard');
      if (gM > 0){
        add(S2, mt+'grail', 'ราวกันตก (Guardrail) รอบขอบหลังคา', `ท่อ HDG 2 ชั้น สูง ${RS.guardH} ม.`, gM, 'ม.', 'ประมาณการ', PR.grail, 'grail');
        add(S2, mt+'gpost', 'เสาราวกันตก + แผ่นยึด', `ระยะเสา ≤ ${RS.guardPost} ม.`, fsum('posts'), 'ต้น', '', PR.gpost, 'gpost');
      }
      const lM = fsum('life');
      if (lM > 0){
        add(S2, mt+'life', 'สายช่วยชีวิต (Horizontal lifeline) ตามแนวสัน', `สลิงสแตนเลส Ø8 มม. ข้างทางเดิน (รวม ${fmt(lM,1)} ม.)`, lM, 'ม.', 'ประมาณการ', PR.life, 'life');
        add(S2, mt+'lpost', 'เสายึดไลฟ์ไลน์ + ชุดปลายสาย/ตัวดูดแรง', `ระยะเสา ≤ ${RS.lifePost} ม.`, fsum('lposts'), 'ต้น', 'ประมาณการ', PR.lpost, 'lpost');
      }
    }
  }
  sec.push(S2);
  // DC
  const S3 = {t:'3. ระบบไฟฟ้ากระแสตรง (DC)', items:[]};
  const strLen = sys.s*(mod.W + 0.02), perStr = 2*(c.dpv + strLen/2)*1.1, dcM = perStr*sys.st;
  const vdDc = mm => 2*(c.dpv + strLen/2)*mod.imp*(mm === 4 ? 4.61 : 3.08)/1000/(sys.s*sys.vmpH)*100;
  const dmm = vdDc(4) <= 1.5 ? 4 : 6;
  const pvP = PR['pv' + dmm];
  add(S3, 'dcr', 'สาย PV1-F สีแดง', `1×${dmm} mm² (Vd ≈ ${fmt(vdDc(dmm),2)}%)`, dcM/2, 'ม.', `${sys.st} สตริง`, pvP, 'pv' + dmm);
  add(S3, 'dcb', 'สาย PV1-F สีดำ', `1×${dmm} mm²`, dcM/2, 'ม.', '', pvP, 'pv' + dmm);
  add(S3, 'mc4', 'ขั้วต่อ MC4 (คู่)', 'ตรงกับรุ่นแผง/อินเวอร์เตอร์', Math.ceil(sys.st*2*1.1), 'คู่', 'รวมสำรอง 10%');
  const RS = window.ROOF_SPEC, trayTop = o.areas.reduce((s, L) => s + (L.feat.len.tray || 0), 0);
  if (trayTop > 0){
    const hMax = Math.max(...o.areas.map(L => +L.a.height || 0)), trayM = trayTop + hMax + 5;
    add(S3, 'tray', 'รางเคเบิล (Cable tray) ชุบกัลวาไนซ์จุ่มร้อน', `100×100 มม. มีฝาปิด · ตามแนวสัน ${fmt(trayTop,1)} ม. + ทางลงถึงอินเวอร์เตอร์ ≈ ${fmt(hMax + 5)} ม.`, trayM, 'ม.', 'ประมาณการ');
    add(S3, 'traysup', 'ขายึดรางเคเบิล', `ระยะ ≤ ${RS.traySup} ม.`, Math.ceil(trayM/RS.traySup), 'ชุด');
    add(S3, 'dctray', 'ท่อ IMC / ท่อร้อยสาย DC จากกลุ่มแผงถึงราง', 'ช่วงสั้นจากกลุ่มแผงถึงรางเคเบิล', sys.st*3, 'ม.', 'ประมาณ 3 ม./สตริง', 120, 'imc');
  } else add(S3, 'dctray', 'รางเดินสาย / ท่อ DC', 'รางมีฝาปิด / ท่อ IMC บนหลังคา', c.dpv*Math.max(1, n)*0.8, 'ม.', 'ประมาณการ');
  add(S3, 'dcspd', 'DC SPD + DC Switch', iv.brand ? `มีในตัว ${iv.brand} (ตรวจ datasheet)` : 'ตรวจว่ามีในตัวอินเวอร์เตอร์หรือไม่', n, 'ชุด', iv.brand ? 'built-in' : '', iv.brand ? 0 : undefined, iv.brand ? 'dcspd-in' : 'dcspd');
  sec.push(S3);
  // AC
  const S4 = {t:'4. ระบบไฟฟ้ากระแสสลับ (AC)', items:[]};
  const I1 = iv.ac*1000/(iv.ph === 3 ? Math.sqrt(3)*400 : 230), b1 = brk(I1*1.25), cab1 = acCable(I1, c.dac, iv.ph, b1);
  const core = iv.ph === 3 ? '4C' : '2C', nc = iv.ph === 3 ? 4 : 2;
  const cvP = mm => window.CV_THB[mm] ?? mm*5.6, cabP = mm => nc*cvP(mm) + cvP(gnd(mm))*0.85;   // ต่อเมตรของสาย 1 ชุด (รวมสายกราวด์)
  const mccbP = A => (window.MCCB_THB.find(x => x[0] >= A) || window.MCCB_THB.at(-1))[1] * (iv.ph === 3 ? 1 : 0.6);
  const spdP = iv.ph === 3 ? PR.acspd3 : PR.acspd1;
  // ตู้โซลาร์/ตู้ AC → ตู้ MDB เดิม: Ib = กระแสออกสูงสุด (1.1 × พิกัด) · In = 1.25 × Ib → เบรกเกอร์มาตรฐาน · สายตาม IEC 60364-5-52 (Iz ≥ In) + Vd ≤ 1.5%
  const res = o.room?.cat === 'res', run = o.acRun || {len:+c.dac || 0, lenCt:+c.dac || 0}, Lr = Math.max(3, run.len);
  const Ib1 = I1*1.1, It = I1*n, Ibt = Ib1*n, bt = brk(Ibt*1.25), cabM = iecCable(Ibt, bt, Lr, iv.ph);
  if (n > 1){ const cabS = acCable(I1, 10, iv.ph, b1);
    add(S4, 'acs', 'สายไฟ AC อินเวอร์เตอร์ → ตู้ AC Combiner', `CV ${core}×${cabS.mm} mm² + G ${gnd(cabS.mm)} mm²`, n*10*1.1, 'ม.', 'ประมาณ 10 ม./เครื่อง', cabP(cabS.mm), `cv|${core}|${cabS.mm}`);
    add(S4, 'acb', 'ตู้ AC Combiner', `MCCB ${b1} AT × ${n} + Main ${bt} AT + SPD Type 2`, 1, 'ตู้', 'รวมเบรกเกอร์ในตู้', PR.acbox + n*mccbP(b1) + mccbP(bt) + spdP, `acb|${n}|${b1}|${bt}`); }
  add(S4, 'acspd', 'AC SPD Type 2', iv.ph === 3 ? '3P+N, In 20 kA' : '1P+N, In 20 kA', 1, 'ชุด', '', spdP, 'acspd' + iv.ph);
  sec.push(S4);
  const SA = {t:`ระบบสาย AC ${n > 1 ? 'ตู้ AC Combiner' : res ? 'ตู้โซลาร์' : 'อินเวอร์เตอร์'} → ตู้ MDB เดิม`, items:[]}, wT = trayW(cabM, iv.ph);
  const cabLen = (Lr + 4)*1.05*cabM.par;   // + ปลายสายเข้าตู้ 2 ม. ต่อข้าง, เผื่อ 5%
  o.acSum = {len:Lr, auto:!!run.auto, mm:cabM.mm, par:cabM.par, tray:res ? 0 : wT, bt, Ibt, Iz:cabM.Iz, vd:cabM.vd};
  add(SA, 'ac1', `สายไฟ CV ${core} ทองแดง (XLPE 0.6/1 kV)`, `${core}×${cabM.mm} mm² + G ${gnd(cabM.mm)} mm²${cabM.par > 1 ? ` × ${cabM.par} ชุดขนาน` : ''} · Ib ${fmt(Ibt,1)} A, In ${bt} A, Iz ${fmt(cabM.Iz*cabM.par,0)} A (IEC 60364-5-52 วิธี E, k=${fmt(cabM.k,2)}) · Vd ≈ ${fmt(cabM.vd,2)}%`,
    cabLen, 'ม.', `ระยะเดินสาย ${fmt(Lr,1)} ม.${run.auto ? ' (จากหมุดห้องไฟฟ้า)' : ' (ค่าในแท็บ 2)'}${mdbN() > 1 ? ` → MDB ${mdOf(o)}` : ''}`, cabP(cabM.mm), `cv|${core}|${cabM.mm}`);
  add(SA, 'mccb1', 'เบรกเกอร์ PV ที่ตู้ MDB เดิม', `MCCB ${iv.ph === 3 ? '3P' : '2P'} ${bt} AT (ติดตั้งเพิ่มในตู้ MDB)`, 1, 'ตัว', '', mccbP(bt), `mccb|${iv.ph}|${bt}`);
  if (res) add(SA, 'imcac', 'ท่อร้อยสาย IMC/EMT + ข้อต่อ/แคลมป์', `ขนาดตามสาย ${core}×${cabM.mm} mm² ตามแนวผนัง/ใต้ชายคา`, Lr, 'ม.', 'ประมาณการ', 150, 'imcac');
  else { add(SA, 'ctray', 'รางเคเบิล HDG มีฝาปิด (Cable tray with cover)', `${wT}×100 มม. · สาย ${cabM.par} ชุดวางชั้นเดียว เติมไม่เกิน 40% · ยาวรวม ${fmt(Lr,1)} ม.`, Lr, 'ม.', 'ประมาณการ', PR.ctray[wT], 'ctray|' + wT);
    add(SA, 'ctsup', 'ขายึดรางเคเบิล + พุก', `ระยะ ≤ ${window.ROOF_SPEC.traySup} ม.`, Math.ceil(Lr/window.ROOF_SPEC.traySup) + 1, 'ชุด', '', PR.traysup, 'traysup');
    add(SA, 'ctfit', 'ข้องอ/สามทาง/ข้อต่อรางเคเบิล', 'ประมาณ 1 ชิ้นทุก 10 ม. + ข้องอลงตู้ 2', Math.ceil(Lr/10) + 2, 'ชิ้น', 'ประมาณการ', PR.ctfit, 'ctfit'); }
  add(SA, 'lug', 'หางปลา + ปลอกหด + ขันต่อปลายสาย', `${(nc + 1)*cabM.par} เส้น × 2 ปลาย`, (nc + 1)*cabM.par*2, 'จุด', '', PR.lug, 'lug');
  const mon = iv.brand === 'Huawei' ? (n > 1 ? 'SmartLogger' : 'Smart Dongle') : 'Data logger';
  add(SA, 'rs485', 'สายสัญญาณ RS485 ชีลด์ 2 คู่ตีเกลียว', `อินเวอร์เตอร์ ↔ ${mon}${S.cfg.zx !== '0' ? ' ↔ มิเตอร์ที่จุด CT' : ''} (ต่อแบบ daisy chain)`, (S.cfg.zx !== '0' ? Math.max(3, run.lenCt) : 0) + 5*n + 5, 'ม.', 'เดินแยกท่อจากสายกำลัง', PR.rs485, 'rs485');
  add(SA, 'emt', 'ท่อ EMT 3/4″ ร้อยสายสัญญาณ (ยึดข้างราง)', 'แยกจากสายกำลังตามมาตรฐาน', (S.cfg.zx !== '0' ? Math.max(3, run.lenCt) : 0) + 5, 'ม.', '', PR.emt, 'emt');
  sec.push(SA);
  // กันไฟย้อน (Zero export): มิเตอร์ + CT 3 ตัวที่สายเมนแรงต่ำของตู้ MDB (ด้านแรงต่ำหม้อแปลง) — ขนาด CT ตามพิกัดเมน MDB
  const S5 = {t:'5. ระบบควบคุม กราวด์ และป้องกัน', items:[]};
  if (iv.brand === 'Huawei') add(S5, 'mon', n > 1 ? 'SmartLogger3000A' : 'Smart Dongle WLAN-FE', 'ระบบติดตามผล FusionSolar', 1, 'ชุด', '', n > 1 ? PR.hlogger : PR.hdongle, n > 1 ? 'hlogger' : 'hdongle');
  else add(S5, 'mon', 'Data logger / WiFi stick', 'ระบบติดตามผล', n > 1 ? 1 : n, 'ชุด', '', n > 1 ? PR.slogger : PR.sstick, n > 1 ? 'slogger' : 'sstick');
  { const op = optOf(iv), rs = rsdOf(iv);
    if (op || rs){ const SO = {t:op ? `ออปติไมเซอร์ระดับแผง (${op.r}:1)${op.rsd ? ' + Rapid shutdown' : ''}` : 'ระบบหยุดฉุกเฉินระดับแผง (Rapid shutdown)', items:[]};
      if (op){ const q = mlpeN(sys, op.r);
        add(SO, 'opt', op.name, `${op.r === 1 ? '1 ตัว/แผง' : '1 ตัว/2 แผง'} · ${op.pw} W, Vin ≤ ${op.vin} V, Isc ≤ ${op.isc} A · แผง ${mod.wp} W ${sys.st} สตริง`, q, 'ตัว', 'ประมาณการ', op.thb, 'opt|' + op.id);
        if (op.gw) add(SO, 'adcu', 'AndSolar Gateway ADCU-M0', 'สื่อสาร HPLC กับออปติไมเซอร์ ≤ 30 สตริง/ตัว + ส่งข้อมูลขึ้นคลาวด์', Math.ceil(sys.st/30), 'ชุด', '', PR.adcu, 'adcu'); }
      if (rs){ const q = mlpeN(sys, rs.r);
        add(SO, 'rsd', rs.name, `1 ตัว/${rs.r} แผง · ${rs.note}`, q, 'ตัว', 'ประมาณการ', rs.thb, 'rsd|' + rs.id);
        if (rs.tx) add(SO, 'rsdtx', rs.tx.name, 'ติดที่สาย DC ขาเข้าอินเวอร์เตอร์ 1 ชุด/เครื่อง', n, 'ชุด', '', rs.tx.thb, 'rsdtx|' + rs.id); }
      if (rs || op?.rsd) add(SO, 'rsdbtn', 'สวิตช์หยุดฉุกเฉิน (Rapid shutdown initiator) + ป้าย', S.cfg.vstd === 'mea' ? 'ติดใกล้ทางเข้าอาคารให้เจ้าหน้าที่ดับเพลิงเข้าถึงได้ · สายเหลือ ≤ 30 V ภายใน 10 วินาที (กฟน. 10A4-0890 ข้อ 4.13)' : 'ติดใกล้ทางเข้าอาคาร พร้อมป้ายตามรูป 6.5 · นอกแนวแผง ≤ 30 V / ในแนวแผง ≤ 80 V ภายใน 30 วินาที (วสท. 022013-25 ข้อ 4.3.12, 6.5)', 1, 'ชุด', '', PR.rsdbtn, 'rsdbtn');
      sec.push(SO); } }
  if (S.cfg.util === 'mea') add(S4, 'rcdb', 'RCD Type B 300 mA ที่วงจรออกอินเวอร์เตอร์', `${iv.ph === 3 ? '4P' : '2P'} ${b1} A (IEC 62423) · inverter แบบ transformerless (กฟน. 10A4-0890 ข้อ 4.11)`, n, 'ตัว', '', b1 <= 63 ? PR.rcdb[63] : PR.rcdb[125], 'rcdb|' + b1);
  if (S.cfg.zx !== '0'){ const SZ = {t:'ระบบกันไฟย้อน (Zero Export) — CT ด้านแรงต่ำ', items:[]};
    const mAt = mdbAmp(mdOf(o)), mA = mAt > 0 ? mAt : Math.max(250, brk(It*1.25*2)), ctA = window.CT_STD.find(x => x >= mA) || window.CT_STD.at(-1), p3 = iv.ph === 3 || It > 32;
    add(SZ, 'meter', iv.brand === 'Huawei' ? 'Smart Power Sensor DTSU666-H' : `Smart meter ${p3 ? '3 เฟส' : '1 เฟส'} (${iv.brand || 'ตามยี่ห้ออินเวอร์เตอร์'})`, 'วัดไฟซื้อ/ขายที่เมน ส่งค่าให้อินเวอร์เตอร์ลดกำลังไม่ให้ไหลย้อน', 1, 'ชุด', '', iv.brand === 'Huawei' ? PR.hmeter : PR.smeter, iv.brand === 'Huawei' ? 'hmeter' : 'smeter');
    add(SZ, 'ct3', `CT แรงต่ำ ${ctA}/5 A Class 1`, `ครอบสายเมน${mAt > 0 ? ` (เมน MDB ${mAt} AT)` : ' — ตั้งพิกัดเมน MDB ในแท็บ 2'} ตำแหน่งตามหมุด CT`, p3 ? 3 : 1, 'ตัว', '', PR.ct1*(ctA > 600 ? 2 : 1), 'ct|' + ctA);
    add(SZ, 'ctsec', 'สายวงจรรอง CT + สายวัดแรงดัน 2.5 mm²', 'CT/ฟิวส์ → มิเตอร์', 20, 'ม.', '', PR.ctsec, 'ctsec');
    add(SZ, 'cttb', 'เทอร์มินัลลัดวงจร CT + ฟิวส์วงจรแรงดัน + กล่องมิเตอร์', '', 1, 'ชุด', '', PR.cttb, 'cttb');
    sec.push(SZ); }
  if (S.cfg.conn === 'mv'){ const SM = {t:`งานระบบจำหน่ายแรงสูง ${S.cfg.mvKv || 22} kV`, items:[]};
    add(SM, 'mv', `ปักเสา คอร. + พาดสาย ${S.cfg.mvKv || 22} kV + อุปกรณ์ตัดตอน/ล่อฟ้าแรงสูง`, 'งบประมาณ 300,000–400,000 บาท ตามระยะและจำนวนเสา (ขอราคาผู้รับเหมาแรงสูง)', 1, 'งาน', 'ประมาณการ', +S.cfg.mvBudget || PR.mv, 'mv');
    sec.push(SM); }
  add(S5, 'rod', 'หลักดิน (Ground rod)', 'ทองแดง 5/8" × 10 ft + กล่องตรวจ', 2 + Math.ceil(n/2), 'ชุด', 'ค่าดิน ≤ 5 Ω');
  add(S5, 'gw', 'สายกราวด์โครงสร้าง / อุปกรณ์', 'THW-G (สีเขียว) 1×6–16 mm²', o.areas.reduce((s,L) => s + L.per*0.6, 0) + c.dpv*1.2 + 20, 'ม.', 'ประมาณการ');
  add(S5, 'lbl', 'ป้ายเตือนและป้ายระบบ', 'ตามข้อกำหนดการไฟฟ้า', 1, 'ชุด');
  sec.push(S5);
  const S6 = {t:'6. งานอื่น ๆ', items:[]};
  const pipeTop = o.areas.reduce((s, L) => s + (L.feat.len.pipe || 0), 0);
  if (pipeTop > 0){
    const SW = {t:'6. ระบบน้ำล้างแผง', items:[]}, hMax = Math.max(...o.areas.map(L => +L.a.height || 0)), pipeM = pipeTop + hMax + RS.pumpRun;
    add(SW, 'pipe', 'ท่อ PPR 3/4" PN20', `ตามแนวทางเดิน ${fmt(pipeTop,1)} ม. + ท่อเมนลงอาคาร ${fmt(hMax)} ม. + ไปปั๊ม ${RS.pumpRun} ม.`, pipeM, 'ม.', 'ระยะจริงปรับตามหน้างาน');
    add(SW, 'pfit', 'ข้อต่อ ข้องอ แคลมป์ยึดท่อ', 'คิดตามความยาวท่อ', pipeM, 'ม.', 'ประมาณการ');
    add(SW, 'tap', 'ก๊อกน้ำ / จุดต่อสายฉีด', `ทุก ${RS.tapEvery} ม. ตามแนวท่อบนหลังคา`, Math.max(1, Math.ceil(pipeTop/RS.tapEvery)), 'จุด');
    add(SW, 'pvalve', 'บอลวาล์ว + เช็ควาล์วต้นทาง', 'ต่อจากปั๊มน้ำเดิม', 1, 'ชุด');
    sec.push(SW);
  }
  const RM = o.room;
  if (RM && RM.cat === 'res'){ const SR = {t:'จุดติดตั้งอินเวอร์เตอร์ (บ้านพักอาศัย)', items:[], room:true}, b = RM.box, big = b.k === '40x60';
    add(SR, 'rhw', 'ขายึดอินเวอร์เตอร์ติดผนัง + พุก/น็อต', 'ติดตั้งตามระยะใน Installation manual', RM.n, 'ชุด');
    add(SR, big ? 'rbox40' : 'rbox30', `ตู้โซลาร์กันน้ำ IP65 ขนาด ${b.k.replace('x', '×')}×20 ซม.`, 'ติดข้างอินเวอร์เตอร์ · รางปีกนก (เบรกเกอร์ AC/กันฟ้าผ่าอยู่ในหมวด AC)', 1, 'ตู้');
    if (RM.far) add(SR, 'rext', 'กล่องเบรกเกอร์ 20×30×20 ซม. ที่ตู้เมนบ้าน', 'จุดตัดต่อเมื่ออินเวอร์เตอร์อยู่ไกลจากตู้เมน', 1, 'ใบ');
    { const q = RM.qty, wl = Math.ceil((q.wwH + q.wwV) * 10) / 10, seg = Math.ceil(q.wwH / 2.4) + (q.wwV ? Math.ceil(q.wwV / 2.4) : 0);
      add(SR, 'rww', window.ROOM_SPEC.resWW.name, `แนวนอนใต้อุปกรณ์ ${q.wwH.toFixed(2)} ม.${q.wwV ? ` + แนวตั้งขึ้นฝ้า ${q.wwV.toFixed(2)} ม.` : ''} (ท่อนละ 2.4 ม.)`, wl, 'ม.');
      add(SR, 'rwwf', 'ข้องอ/ฝาปิดปลาย/ข้อต่อรางวายเวย์', 'ฝาปิดปลาย 2 + ข้องอขึ้นฝ้า + ข้อต่อท่อน', 2 + (q.wwV ? 1 : 0) + Math.max(0, seg - (q.wwV ? 2 : 1)), 'ชิ้น', 'ประมาณการ'); }
    add(SR, 'rwall', 'พุก/ท่อร้อยสาย/ข้อต่อเข้าตู้', 'ต่อจุดอุปกรณ์บนผนัง', RM.n + 1 + (RM.far ? 1 : 0), 'จุด', 'ประมาณการ');
    if (RM.type === 'out') add(SR, 'rcan', 'กันสาดเหนืออินเวอร์เตอร์และตู้โซลาร์', `ยื่นเลยอุปกรณ์ ${window.ROOM_SPEC.canopyOver} ม. (ตัดออกถ้าติดใต้ชายคาเดิม)`, RM.qty.canopy, 'ตร.ม.', 'ประมาณการ');
    sec.push(SR); }
  else if (RM){ const SR = {t:'ห้องอินเวอร์เตอร์', items:[], room:true}, q = RM.qty, RQ = window.ROOM_SPEC;
    add(SR, 'rcch', 'โครงเหล็กรางน้ำ C 100×50×20×2.3 มม. แขวนอินเวอร์เตอร์', `${RM.mode === 2 ? `2 ด้านหลังชนกัน (${RQ.railsPerFace*2} ราง)` : `ด้านเดียว (${RQ.railsPerFace} ราง)`} ยาว ${fmt(q.frameLen,1)} ม. · เสา ${q.posts} ต้น สูง ${RM.frameH} ม. · ทาสีกันสนิม`, q.cch, 'ม.', 'ประมาณการ');
    add(SR, 'rbase', 'เพลทฐานเสาโครง + พุกเคมี', '', q.bases, 'จุด');
    add(SR, 'rhw', 'ขายึดอินเวอร์เตอร์ + น็อต', `ติดตั้งตามระยะใน Installation manual`, RM.n, 'ชุด');
    add(SR, 'rtray', 'รางเคเบิล HDG 400×100 มม. มีฝา', RM.mode === 2 ? 'ช่องรางสายไฟกลางโครง + ทางลงตู้ MDB' : 'ตามแนวบนโครง + ทางลงตู้ MDB', q.trayM, 'ม.', 'ประมาณการ');
    if (n === 1) add(SR, 'rmdb', 'ตู้ MDB ระบบโซลาร์', 'ตู้เหล็กพร้อมบัสบาร์ (เบรกเกอร์อยู่ในหมวด AC)', 1, 'ตู้', '', PR.acbox, 'acbox');
    add(SR, 'rlog', 'ตู้ SmartLogger / อุปกรณ์สื่อสาร', 'ตู้กันน้ำ ติดบนโครง', 1, 'ตู้');
    add(SR, 'rsvc', 'ตู้ไฟเซอร์วิส', 'เบรกเกอร์ย่อย + เต้ารับ + ไฟส่องสว่าง', 1, 'ตู้');
    add(SR, 'rfence', `รั้วเชนลิงก์ สูง ${RQ.fenceH} ม.`, `รอบห้อง ${fmt(RM.W,1)}×${fmt(RM.D,1)} ม.`, q.fence, 'ม.');
    add(SR, 'rdoor', 'ประตูรั้วเชนลิงก์ + กุญแจ', `กว้าง ${RQ.door} ม.`, 1, 'ชุด');
    if (RM.type === 'out'){
      if (RM.roofT === 'arch') add(SR, 'rroof', 'หลังคาเมทัลชีททรงโค้ง (Arch)', `รวมโครงเหล็กดัดโค้งและเสา · ยกกลาง ${fmt(RM.roofHi - RM.roofLo, 2)} ม. · ยื่นชายคา ${RQ.roofOver} ม. รอบด้าน (พื้นที่ตามโค้ง)`, q.roof, 'ตร.ม.', 'ประมาณการ', PR.rroofArch, 'rroofArch');
      else add(SR, 'rroof', 'หลังคาเมทัลชีททรงเพิงหมาแหงน', `สูงชิดผนังอาคาร ลาดลงด้านหน้า ${ROOM.SHED_DEG || 5}° · รวมโครงเหล็ก เสา และแฟลชชิ่งกันน้ำชิดผนัง · ยื่นชายคา ${RQ.roofOver} ม. รอบด้าน`, q.roof, 'ตร.ม.', 'ประมาณการ');
      add(SR, 'rslab', 'พื้นคอนกรีตเสริมเหล็ก หนา 10 ซม.', '', q.slab, 'ตร.ม.', 'ประมาณการ'); }
    sec.push(SR); }
  const kw = o.kwp, lump = (min, perKw) => Math.max(min, perKw*kw);
  add(S6, 'mdb', 'งานปรับปรุง MDB / จุดเชื่อมต่อ', '', 1, 'งาน', '', PROJ_P.mdb(kw), 'mdb');
  add(S6, 'test', 'ทดสอบและ Commissioning', 'Insulation, Voc, Isc, Earth, Anti-islanding', 1, 'งาน', '', PROJ_P.test(kw), 'test');
  add(S6, 'permit', 'เอกสารขออนุญาต', 'การไฟฟ้า / กกพ. / ท้องถิ่น (อ.1) ตามขนาดระบบ', 1, 'งาน', '', PROJ_P.permit(kw), 'permit');
  add(S6, 'crane', 'ขนส่ง / รถเครน / นั่งร้าน', '', 1, 'งาน', '', PROJ_P.crane(kw), 'crane');
  sec.push(S6);
  const S7 = {t:'7. ค่าแรงติดตั้งและงานวิศวกรรม', items:[]};
  for (const [mt, Ls] of Object.entries(byMount)){ const ids = new Set(Ls.map(L => L.a.id)), kwM = on.filter(m => ids.has(m.ai)).length*mod.wp/1000; if (!kwM) continue;
    add(S7, mt+'labor', 'ค่าแรงติดตั้งแผง โครงสร้าง และระบบไฟฟ้า', MOUNT[mt].name, kwM, 'kWp', '', window.LABOR_THB_KWP[mt], 'labor|' + mt); }
  add(S7, 'eng', 'ออกแบบ เขียนแบบ และควบคุมงาน', 'แบบไฟฟ้า SLD, Layout, PVsyst, วิศวกรเซ็นรับรอง', 1, 'งาน', '', PROJ_P.eng(kw), 'eng');
  sec.push(S7);
  sec.forEach((s, i) => s.t = `${i + 1}. ` + s.t.replace(/^\d+\.\s*/, ''));
  return sec;
}

/* ---------- map ---------- */
// ซูมได้ถึง 23 (ภาพจริงสูงสุดระดับ 19 แล้วขยายต่อ) — ภาพไม่คมขึ้น แต่แตะ/ลากจุดได้ละเอียดระดับ ~5 ซม.
const MAP_MAX = 23;
const map = L.map('map', {preferCanvas:true, maxZoom:MAP_MAX, zoomControl:true, zoomSnap:0.5}).setView(S.center, Math.min(S.zoom, MAP_MAX));
// ภาพดาวเทียม Esri: บางพื้นที่ไม่มีภาพซูมละเอียด (ขึ้น "Map data not yet available") — ขอแบบ blankTile=false (ไม่มี = 404)
// แล้วถอยไปใช้ภาพซูมต่ำกว่าทีละขั้น ขยายส่วนที่ตรงกับช่องนี้ จนกว่าจะเจอภาพ (ซูมเข้าได้เสมอ ไม่เป็นพื้นเทา)
const ESRI_IMG = (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}?blankTile=false`;
const ImgFB = L.GridLayer.extend({ createTile(c, done){
  const t = document.createElement('div'), img = new Image(), T = this.getTileSize().x; let d = 0;
  t.style.overflow = 'hidden'; img.alt = ''; img.style.cssText = 'position:absolute;max-width:none;pointer-events:none';
  const go = () => { const s = 2 ** d, x = Math.floor(c.x/s), y = Math.floor(c.y/s);
    Object.assign(img.style, {width:T*s + 'px', height:T*s + 'px', left:-(c.x - x*s)*T + 'px', top:-(c.y - y*s)*T + 'px'});
    img.src = ESRI_IMG(c.z - d, x, y); };
  img.onload = () => done(null, t);
  img.onerror = () => { if (++d <= 6 && c.z - d >= 0) go(); else done(null, t); };
  t.appendChild(img); go(); return t; } });
new ImgFB({maxNativeZoom:19, maxZoom:MAP_MAX, attribution:'Imagery © Esri, Maxar, Earthstar Geographics'}).addTo(map);
const labels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {maxNativeZoom:19, maxZoom:MAP_MAX});
L.control.layers(null, {'ชื่อสถานที่':labels}, {position:'topright'}).addTo(map);
L.control.scale({imperial:false, maxWidth:160}).addTo(map);
const mapRO = new ResizeObserver(() => map.invalidateSize()); mapRO.observe(document.getElementById('map'));
const gAreas = L.layerGroup().addTo(map), gMods = L.layerGroup().addTo(map), gEdit = L.layerGroup().addTo(map), gDraw = L.layerGroup().addTo(map);
// คำอธิบายสัญลักษณ์ (สี + สัญลักษณ์ของอุปกรณ์แต่ละชนิด)
const EQ = window.EQUIP;
const legendKeys = (extra = []) => { const k = []; if (S.areas.some(a => a.kind === 'pv')) k.push('area');
  if (R?.mods?.some(m => m.on)) k.push('pv'); if (S.areas.some(a => a.kind === 'ex')) k.push('ex');
  for (const f of ['walk','life','tray','pipe','guard']) if (R?.areas?.some(L => L.feat?.[f])) k.push(f);
  return [...k, ...extra]; };
let svgN = 0;   // id ของ gradient ต้องไม่ซ้ำ (ถ้าซ้ำกับ svg ที่ถูกซ่อน สีจะหาย)
const legendHtml = keys => keys.map(k => `<span class="lg"><i>${EQ[k].svg.replaceAll(`g-${k}`, `g-${k}-${++svgN}`)}</i>${esc(EQ[k].name)}</span>`).join('');
// แผนที่ (แท็บ 1) ไม่แสดงสัญลักษณ์ เพื่อไม่บังพื้นที่ — แสดงใต้ภาพ 3D (แท็บ 3) และในรายงานแทน
function drawLegend(){
  const l3 = $('#d3legend'), k3 = legendKeys(R?.room ? roomKeys(R.room).filter(k => k !== 'clr') : R?.sys ? ['inv','mdb'] : []);
  if (l3){ l3.innerHTML = k3.length ? `<b>สัญลักษณ์</b>${legendHtml(k3)}` : '';
    if (!l3.dataset.t){ l3.dataset.t = 1; l3.style.cursor = 'pointer'; l3.addEventListener('click', () => l3.classList.toggle('min')); } } }
map.on('moveend', () => { const c = map.getCenter(); S.center = [c.lat, c.lng]; S.zoom = map.getZoom(); updateEarth(); save(); });
function updateEarth(){ const c = map.getCenter(); $('#gearth').href = `https://earth.google.com/web/@${c.lat.toFixed(6)},${c.lng.toFixed(6)},30a,250d,35y,0h,0t,0r`; }

let drawing = null, selId = null;
// วาดบนมือถือให้แม่น: (1) จุดที่วางแล้วลากแก้ได้ทันที (2) โหมดเป้าเล็ง = เลื่อนแผนที่ให้กากบาทตรงมุม แล้วกด "+ วางจุด"
// (3) มุมฉาก = ด้านใหม่ที่เอียงจากด้านก่อนไม่เกิน ±12° จะถูกจัดให้ขนาน/ตั้งฉากพอดี (4) ย้อนกลับการแก้ไขจุดหลังวาดเสร็จ
const coarse = matchMedia('(pointer:coarse)').matches;
const DRAW_LS = 'pws-est-draw';
const drawOpt = (() => { try { return {aim:coarse, ortho:true, ...JSON.parse(localStorage.getItem(DRAW_LS) || '{}')}; } catch(e) { return {aim:coarse, ortho:true}; } })();
const saveDrawOpt = () => { try { localStorage.setItem(DRAW_LS, JSON.stringify(drawOpt)); } catch(e) {} };
const gPrev = L.layerGroup().addTo(map);
function syncDrawUi(){ document.body.classList.toggle('aim', !!(drawing && drawOpt.aim));
  $('#aim').classList.toggle('on', drawOpt.aim); $('#aim').setAttribute('aria-pressed', drawOpt.aim);
  $('#ortho').classList.toggle('on', drawOpt.ortho); $('#ortho').setAttribute('aria-pressed', drawOpt.ortho); }
function startDraw(kind){ if (pasting) stopPaste(); drawing = {kind, pts:[]}; selId = null; drawAreas(); map.doubleClickZoom.disable(); document.body.classList.add('drawing'); syncDrawUi(); renderDraw(); }
function endDraw(){ drawing = null; gDraw.clearLayers(); gPrev.clearLayers(); map.doubleClickZoom.enable(); document.body.classList.remove('drawing', 'aim', 'ridging'); $('#hint').classList.add('hide'); }
// จัดมุมฉาก: c ใหม่เทียบกับด้าน a→b ก่อนหน้า
function snapPt(pts, c){
  if (!drawOpt.ortho || pts.length < 2) return c;
  const P = projOf([...pts, c]), a = P.xy(pts.at(-2)), b = P.xy(pts.at(-1)), q = P.xy(c);
  const ux = b[0]-a[0], uy = b[1]-a[1], ul = Math.hypot(ux, uy); if (ul < 0.01) return c;
  const u = [ux/ul, uy/ul], n = [-u[1], u[0]], v = [q[0]-b[0], q[1]-b[1]], al = v[0]*u[0] + v[1]*u[1], pe = v[0]*n[0] + v[1]*n[1];
  const ang = Math.atan2(Math.abs(pe), Math.abs(al))/D2R, T = 12;
  if (ang < T) return P.ll([b[0] + u[0]*al, b[1] + u[1]*al]);
  if (ang > 90 - T) return P.ll([b[0] + n[0]*pe, b[1] + n[1]*pe]);
  return c;
}
function addPt(ll){ if (!drawing) return;
  if (drawing.kind === 'ex' && OBS[drawing.ot]?.draw === 'pt'){ const a = newArea('ex', [ll], drawing.ot); a.ctr = ll; a.pts = shapeObs(a);   // กล่อง/ต้นไม้: แตะจุดเดียว
    S.areas.push(a); selId = a.id; endDraw(); compute(); renderForms(); toast(`วาง${a.name}แล้ว — ลากไอคอนตรงกลางเพื่อย้าย · แก้ขนาด/ความสูงในแท็บ 2`); return; }
  drawing.pts.push(snapPt(drawing.pts, ll)); renderDraw(); if (drawing.kind === 'ridge' && drawing.pts.length >= 2) finishDraw(); }
// เพิ่มอาคาร = ขั้น 1 ขีดสันหลังคา (2 จุด, ข้ามได้ถ้าดาดฟ้า/ไม่มีสัน) → ขั้น 2 แตะมุมหลังคา
let pendRidge = null, ridgeFor = null;
const RIDGE_C = '#b45309';
// "+ อาคาร": ถามก่อนว่ามีสันไหม — กันสับสนว่า 2 จุดแรกคือสันหลังคา ไม่ใช่มุมหลังคา
function startBuilding(){ pendRidge = null; ridgeFor = null; pendRoof = null; if (drawing) endDraw();
  openDlg(`<h3 style="margin-top:0">หลังคาอาคารนี้แบบไหน?</h3>
    <div class="pitch"><b>ความชันหลังคา</b> ${[5, 10, 15, 20, 30].map(v => `<button type="button" data-pt="${v}" class="${v === pendPitch ? 'on' : ''}">${v}°</button>`).join('')}
      <small>เมทัลชีท 5–10° · กระเบื้องบ้าน/ปั้นหยา 20–30° · แก้ภายหลังได้ในแท็บ 2</small></div><div class="rfx">
    <button data-bk="center">🏠 จั่ว (ลาด 2 ฝั่ง)<small>แตะมุมหลังคาทีละมุม (4 มุม) — ระบบวางสันกลางตามด้านยาวให้เอง</small></button>
    <button data-bk="hip">🛖 ปั้นหยา (ลาด 4 ฝั่ง)<small>แตะมุมหลังคา 4 มุม — ระบบหาสัน + ตะเข้ แบ่ง 4 ระนาบ วางแผงแยกแต่ละฝั่ง</small></button>
    <button data-bk="top">📐 เพิงหมาแหงน (ลาดฝั่งเดียว)<small>แตะมุมหลังคา — สันอยู่ขอบด้านเหนือ แผงหันใต้</small></button>
    <button data-bk="ridge">✏️ ขีดสันเอง (สันไม่อยู่กลาง / รูปทรงพิเศษ)<small>ขั้น 1: แตะ 2 จุด ปลายสันหัว-ท้าย → ขั้น 2: แตะมุมหลังคาทีละมุม</small></button>
    <button data-bk="none">⬜ ไม่มีสัน / ดาดฟ้า / พื้นดิน<small>แตะมุมหลังคาหรือพื้นที่ทีละมุมได้เลย</small></button></div>
    <p><button onclick="this.closest('dialog').close()">ยกเลิก</button></p>`);
  document.querySelectorAll('[data-pt]').forEach(b => b.onclick = () => { pendPitch = +b.dataset.pt; document.querySelectorAll('[data-pt]').forEach(x => x.classList.toggle('on', x === b)); });
  document.querySelectorAll('[data-bk]').forEach(b => b.onclick = () => { $('#dlg').close(); const k = b.dataset.bk;
    if (k === 'ridge'){ pendRoof = 'line'; startDraw('ridge'); toast('ขั้น 1/2: แตะปลายสันหลังคา 2 จุด (หัว-ท้าย)'); }
    else { pendRoof = k; startDraw('pv'); toast(k === 'none' ? 'แตะมุมพื้นที่ทีละมุม' : `แตะมุมหลังคาทีละมุม — ${k === 'hip' ? 'ระบบหาสัน + ตะเข้ปั้นหยาให้เอง' : k === 'top' ? 'ระบบวางสันขอบด้านเหนือให้เอง' : 'ระบบวางสันกลางหลังคาให้เอง'}`); } }); }
let pendRoof = null, pendPitch = MOUNT.metal.tilt;   // ชนิดหลังคา (center/hip/top/none) + ความชัน ที่เลือกตอนเพิ่มอาคาร
/* จัดสันหลังคาที่ขีดด้วยมือให้ตรง: หมุนให้ขนาน (หรือตั้งฉาก 90°) กับขอบหลังคาที่ใกล้เคียงที่สุด ถ้าเอียงไม่เกิน 20°
   ถ้าสันอยู่ใกล้กึ่งกลางหลังคา (ไม่เกิน 15% ของความลึก) ให้วางกึ่งกลางพอดี (หลังคาจั่ว) แล้วยืดให้ยาวถึงขอบหลังคา */
function snapRidge(ln, pts){
  const P = projOf([...pts, ...ln]), poly = pts.map(P.xy), A = P.xy(ln[0]), B = P.xy(ln[1]);
  const th0 = Math.atan2(B[1]-A[1], B[0]-A[0]), wrap = d => { d = ((d % Math.PI) + Math.PI) % Math.PI; return d > Math.PI/2 ? d - Math.PI : d; };
  let best = null;
  poly.forEach((p, i) => { const q = poly[(i+1) % poly.length], len = Math.hypot(q[0]-p[0], q[1]-p[1]); if (len < 1) return;
    for (const off of [0, Math.PI/2]){ const d = wrap(Math.atan2(q[1]-p[1], q[0]-p[0]) + off - th0);
      if (!best || Math.abs(d) < Math.abs(best.d) - 1e-6 || (Math.abs(Math.abs(d) - Math.abs(best.d)) < 0.02 && len > best.len)) best = {d, len, perp:!!off}; } });
  if (!best || Math.abs(best.d) > 20*Math.PI/180) return {ln, msg:''};
  const th = th0 + best.d, u = [Math.cos(th), Math.sin(th)], w = [-u[1], u[0]], dot = (p, v) => p[0]*v[0] + p[1]*v[1];
  const M = [(A[0]+B[0])/2, (A[1]+B[1])/2], ws = poly.map(p => dot(p, w)), w0 = Math.min(...ws), w1 = Math.max(...ws);
  let wm = dot(M, w), centred = false; if (Math.abs(wm - (w0 + w1)/2) <= 0.15*(w1 - w0)){ wm = (w0 + w1)/2; centred = true; }
  // ความยาวสัน = ช่วงที่เส้นตัดรูปหลังคา (ยืดถึงขอบ)
  const us = []; poly.forEach((p, i) => { const q = poly[(i+1) % poly.length], a = dot(p, w) - wm, b = dot(q, w) - wm;
    if ((a <= 0 && b > 0) || (a > 0 && b <= 0)){ const t = a/(a - b); us.push(dot([p[0] + (q[0]-p[0])*t, p[1] + (q[1]-p[1])*t], u)); } });
  const ua = us.length >= 2 ? Math.min(...us) : Math.min(dot(A, u), dot(B, u)), ub = us.length >= 2 ? Math.max(...us) : Math.max(dot(A, u), dot(B, u));
  const pt = s => P.ll([u[0]*s + w[0]*wm, u[1]*s + w[1]*wm]);
  const deg = Math.abs(best.d*180/Math.PI);
  return {ln:[pt(ua), pt(ub)], msg:`จัดสัน${best.perp ? 'ตั้งฉาก' : 'ขนาน'}ขอบหลังคา${deg >= 0.5 ? ` (หมุน ${fmt(deg, 1)}°)` : ''}${centred ? ' · กึ่งกลางหลังคา' : ''}`}; }
function edgeTxt(p, c){ const P = projOf([p, c]), a = P.xy(p), b = P.xy(c); return fmt(Math.hypot(b[0]-a[0], b[1]-a[1]), 2); }
function renderPrev(){
  gPrev.clearLayers(); if (!drawing || !drawOpt.aim) return;
  const rd = drawing.kind === 'ridge', p = drawing.pts, c0 = map.getCenter(), c = snapPt(p, [c0.lat, c0.lng]), col = rd ? RIDGE_C : drawing.kind === 'ex' ? EQ.ex.c : EQ.area.c;
  if (p.length){ L.polyline([p.at(-1), c], {color:col, weight:2, dashArray:'2 5', interactive:false}).addTo(gPrev);
    if (p.length >= 2 && !rd) L.polyline([c, p[0]], {color:col, weight:1, dashArray:'2 6', opacity:0.6, interactive:false}).addTo(gPrev);
    $('#hint').textContent = rd ? `ขั้น 1/2 สันหลังคา · ยาว ${edgeTxt(p.at(-1), c)} ม. · เลื่อนให้กากบาทตรงปลายสันอีกด้าน แล้วกด "+ วางจุด" (จุดที่ 2 = จบสัน)`
      : `ด้านถัดไป ${edgeTxt(p.at(-1), c)} ม.${drawOpt.ortho && (c[0] !== c0.lat || c[1] !== c0.lng) ? ' · จัดมุมฉาก' : ''} · เลื่อนแผนที่ให้กากบาทตรงมุม แล้วกด "+ วางจุด"`; }
  else $('#hint').textContent = rd ? 'ขั้น 1/2 สันหลังคา: เลื่อนให้กากบาทตรงปลายสันด้านหนึ่ง แล้วกด "+ วางจุด" (ไม่มีสัน กด "ข้าม")'
    : (pendRidge ? '✓ สันหลังคาเสร็จ · ขั้น 2/2 มุมหลังคา: ' : '') + 'เลื่อนแผนที่ให้กากบาทตรงมุมหลังคามุมแรก แล้วกด "+ วางจุด"';
}
function renderDraw(){
  gDraw.clearLayers(); if (!drawing) return;
  const rd = drawing.kind === 'ridge', col = rd ? RIDGE_C : drawing.kind === 'ex' ? EQ.ex.c : EQ.area.c, p = drawing.pts;
  document.body.classList.toggle('ridging', rd);
  if (pendRidge && drawing.kind === 'pv') L.polyline(pendRidge, {color:RIDGE_C, weight:4, dashArray:'10 6', interactive:false}).addTo(gDraw);   // สันที่ขีดไว้ในขั้น 1
  let line = null; if (p.length > 1) line = L.polyline(p, {color:col, weight:rd ? 4 : 3, dashArray:'6 4', interactive:false}).addTo(gDraw);
  p.forEach((q, i) => {
    const mk = L.marker(q, {draggable:true, icon:L.divIcon({className:'vtx dv' + (i ? '' : ' first'), iconSize:[22,22]}), title:i ? 'ลากเพื่อแก้ตำแหน่ง' : 'จุดแรก — แตะเพื่อปิดรูป'}).addTo(gDraw);
    mk.on('drag', e => { const ll = e.target.getLatLng(); p[i] = [ll.lat, ll.lng]; line && line.setLatLngs(p); renderPrev(); });
    mk.on('dragend', renderDraw);
    mk.on('click', ev => { L.DomEvent.stopPropagation(ev); if (i === 0 && p.length >= 3) finishDraw(); });
  });
  let msg = rd ? (p.length ? 'ขั้น 1/2 สันหลังคา: แตะปลายสันอีกด้าน (จุดที่ 2 = จบสัน)' : 'ขั้น 1/2 สันหลังคา: แตะปลายสันด้านหนึ่ง (ไม่มีสัน กด "ข้าม")')
    : drawing.kind === 'ex' ? `แตะมุม${OBS[drawing.ot]?.short || 'สิ่งกีดขวาง'}ทีละจุด` : (pendRidge ? '✓ สันหลังคาเสร็จ (เส้นประน้ำตาล) · ขั้น 2/2 ' : '') + 'แตะมุมหลังคาทีละมุม';
  if (p.length >= 2 && !rd) msg = `ด้านล่าสุด ${edgeTxt(p.at(-2), p.at(-1))} ม.`;
  if (p.length >= 3) msg += ` · พื้นที่ ${fmt(areaM2(p))} ตร.ม. · ลากจุดเพื่อแก้ · แตะจุดแรกหรือ "เสร็จ"`;
  $('#hint').textContent = msg; $('#hint').classList.remove('hide');
  if (drawOpt.aim) renderPrev();
}
map.on('move', () => { if (drawing && drawOpt.aim) renderPrev(); });
function finishDraw(){
  if (drawing?.kind === 'ridge'){
    if (drawing.pts.length < 2){ toast('แตะ 2 จุดตามแนวสันหลังคา หรือกด "ข้าม"'); return; }
    const ln = drawing.pts.slice(0, 2); endDraw();
    if (ridgeFor){ const a = S.areas.find(x => x.id === ridgeFor); ridgeFor = null;
      if (a){ const sn = snapRidge(ln, a.pts); a.ridgeLn = sn.ln; a.ridge = 'line'; selId = a.id; compute(); renderForms(); toast(`ปรับสันหลังคา ${a.name} แล้ว${sn.msg ? ' · ' + sn.msg : ''} — จัดแผงขนานสันใหม่`); } return; }
    pendRidge = ln; startDraw('pv'); toast('✓ สันหลังคาเสร็จ — ขั้น 2/2: แตะมุมหลังคาทีละมุม (จุดใหม่ไม่ต่อกับเส้นสัน)'); return; }
  if (!drawing || drawing.pts.length < 3){ toast('ต้องมีอย่างน้อย 3 จุด'); return; }
  const a = newArea(drawing.kind, drawing.pts, drawing.ot);
  let sn = null; if (a.kind === 'pv' && pendRidge){ sn = snapRidge(pendRidge, a.pts); a.ridgeLn = sn.ln; a.ridge = 'line'; } pendRidge = null;
  if (a.kind === 'pv' && pendRoof){ a.ridge = pendRoof;
    // หลังคามีสัน = เมทัลชีทแนบหลังคา (ถ้าอาคารก่อนหน้าเป็นดาดฟ้า/พื้นดิน ให้เปลี่ยนค่าตั้งต้นตามเมทัลชีท)
    if (pendRoof !== 'none' && a.mount !== 'metal'){ const M = MOUNT.metal; Object.assign(a, {mount:'metal', tilt:M.tilt, orient:M.orient, rows:M.rows, setback:M.setback, height:M.height, walk:M.walk, sun:M.sun}); }
    if (pendRoof !== 'none') a.tilt = pendPitch; }
  if (a.kind === 'pv' && isRes()) applyCat(a, true);
  if (a.kind === 'pv') pendRoof = null;
  S.areas.push(a); selId = a.id; endDraw(); compute(); renderForms();
  if (a.kind === 'pv' && !S.cat) setTimeout(askCat, 400);
  toast(a.kind === 'pv' ? 'เพิ่มพื้นที่แล้ว' + (sn?.msg ? ' · ' + sn.msg : '') + ' — ลากจุดขาวเพื่อปรับ, ตั้งค่าในแท็บ 2' : 'เพิ่มสิ่งกีดขวางแล้ว');
}
function newArea(kind, pts, ot){
  const n = S.areas.filter(a => a.kind === kind).length + 1;
  if (kind === 'ex'){ const T = OBS[ot] || OBS.box, k = S.areas.filter(a => a.kind === 'ex' && a.ot === ot).length + 1;
    return {id:uid(), kind, ot:ot || 'box', name:T.short + ' ' + k, pts, h:T.h, clr:isRes() && T.clrRes ? T.clrRes : T.clr, ...(T.draw === 'pt' ? {w:T.w, ...(T.l ? {l:T.l} : {})} : {})}; }
  const used = new Set(S.areas.map(a => a.name)); let k = n; while (used.has('อาคาร ' + k)) k++;
  const mt = S.areas.find(a => a.kind === 'pv')?.mount || 'metal', M = MOUNT[mt];
  return {id:uid(), kind, name:'อาคาร '+k, pts, mount:mt, tilt:M.tilt, orient:M.orient, rows:M.rows, setback:M.setback, face:'auto', faceDeg:180, height:M.height, walk:M.walk, sun:M.sun};
}
map.on('click', e => { if (pasting){ pasteAt([e.latlng.lat, e.latlng.lng]); return; } if (picking){ (pickKind === 'inv' ? setPin : setElec)([e.latlng.lat, e.latlng.lng]); return; } if (!drawing || drawOpt.aim) return; addPt([e.latlng.lat, e.latlng.lng]); });
// จุดติดตั้งอินเวอร์เตอร์: กดปุ่ม 📍 แล้วแตะแผนที่ (ลากหมุดเพื่อปรับได้) — กรอบสีม่วง = ขนาดพื้นที่ติดตั้งจากแท็บ 4 หมุนตามขอบอาคาร
let picking = false, pinMk = {}, pinFor = null, pickKind = 'inv', pickMd = 1;
const gPin = L.layerGroup().addTo(map);
function pickPin(forId = null){ if (drawing) endDraw(); if (pasting) stopPaste(); picking = true; pickKind = 'inv'; pinFor = forId; document.body.classList.add('picking');
  const pv = S.areas.filter(a => a.kind === 'pv' && a.pts.length >= 3);   // ซูมเข้าหาอาคารก่อน จะได้แตะแม่น
  if (pv.length && map.getZoom() < 18) map.fitBounds(L.polygon(pv.flatMap(a => a.pts)).getBounds(), {padding:[60,60], maxZoom:20, animate:false});
  const nm = forId && S.areas.find(a => a.id === forId)?.name;
  $('#hint').textContent = nm ? `แตะแผนที่ตรงจุดใหม่ของ INV ${nm} (หรือกดค้างที่หมุดแล้วลาก)`
    : R?.groups ? 'แตะในอาคาร หรือข้างอาคารที่ต้องการวางห้อง INV — ระบบรู้เองว่าเป็นของอาคารไหน (อาคารละ 1 จุด) · นอกอาคาร = ติดผนังด้านนอก · ในอาคาร = ติดผนังด้านใน'
    : 'แตะแผนที่ตรงจุดวางอินเวอร์เตอร์ — นอกอาคาร = ติดผนังด้านนอก · ในอาคาร = ติดผนังด้านใน (ระบบหมุนให้ขนานขอบอาคารที่ใกล้ที่สุด)'; $('#hint').classList.remove('hide'); }
const grpOf = id => id ? R?.groups?.find(g => g.a.id === id) : R;
function setPin(ll, forId = pinFor){
  const id = R?.groups ? (forId || bldAt(ll)) : null, rc = RC(id), old = rc.pin; rc.pin = ll; if (id) roomSel = id; compute();
  const far = grpOf(id)?.pinFar;
  if (far != null){ if (old) rc.pin = old; else delete rc.pin; compute();   // แตะไกลเกิน → ไม่รับ ยังอยู่ในโหมดเลือกจุด
    toast(R.areas?.length ? `จุดนี้ห่างอาคาร ${isFinite(far) ? fmt(far, 0) + ' ม.' : 'มาก'} — แตะในอาคาร หรือข้างอาคาร (ไม่เกิน ${PIN_MAX} ม.)` : 'ขีดพื้นที่ติดตั้งก่อน แล้วค่อยวางจุด INV'); return; }
  picking = false; pinFor = null; document.body.classList.remove('picking'); $('#hint').classList.add('hide');
  const p = grpOf(id)?.place, who = id ? (S.areas.find(a => a.id === id)?.name || '') + ': ' : '';
  if (p){ const t = p.indoor ? 'in' : 'out'; if (rc.type !== t){ rc.type = t; compute(); renderForms(); }
    toast(who + (p.indoor ? `จุด INV ในอาคาร — ติดผนังด้านใน · ดูภาพ 3D → "ห้อง INV"` : `จุด INV นอกอาคาร${p.snap ? ' — ชิดผนังที่ใกล้ที่สุด' : ''} · ดูภาพ 3D → "ห้อง INV"`)); }
  else toast(who + 'วางจุดแล้ว — ต้องมีพื้นที่ติดตั้งและระบบอินเวอร์เตอร์ก่อนจึงจะแสดงกรอบ'); }
// หมุด INV: โครงการเดียว = 1 หมุด · แยกตามอาคาร = อาคารละ 1 หมุด (INV1, INV2, …)
function drawPin(){ gPin.clearLayers(); pinMk = {};
  const list = R?.groups ? R.groups.map((g, i) => ({id:g.a.id, lab:'INV' + (i + 1), name:g.a.name, rc:RC(g.a.id), p:g.place, far:g.pinFar}))
    : [{id:null, lab:'INV', name:'', rc:RC(), p:R?.place, far:R?.pinFar}];
  const nPin = list.filter(x => x.rc.pin).length;
  $('#pinBtn').textContent = R?.groups ? `📍 จุด INV ${nPin}/${list.length} อาคาร` : nPin ? '📍 ย้ายจุด INV' : '📍 จุดติดตั้ง INV';
  for (const x of list){ const {id, rc, p} = x, pin = rc.pin;
    if (!pin){ if (p?.auto) L.polygon(p.corners, {color:EQ.inv.c, weight:2, dashArray:'4 4', fillOpacity:0.1}).addTo(gPin)
        .bindPopup(`<b>${x.lab} ตำแหน่งตั้งต้น${x.name ? ' — ' + esc(x.name) : ''}</b><br>ชิดผนังด้านใต้ของอาคาร · กด "📍 จุด INV" แล้วแตะจุดจริงเพื่อย้าย`);
      continue; }
    const pop = () => { const d = document.createElement('div'), rot = +rc.rot || 0;
      d.innerHTML = `<b>จุดติดตั้งอินเวอร์เตอร์${x.name ? ' — ' + esc(x.name) : ''}</b><br>${p ? (p.indoor ? 'ในอาคาร' : 'นอกอาคาร') + ` · ${fmt(p.AW,1)}×${fmt(p.AD,1)} ม.${rot ? ` · หมุนเอง ${rot}°` : p.snap ? ' · ชิดผนังอัตโนมัติ' : ''}` : x.far != null ? `<span style="color:#b91c1c">ห่างอาคารเกิน ${PIN_MAX} ม. — ไม่ได้ใช้ ย้ายมาใกล้อาคาร หรือลบ</span>` : ''}
        <div class="pinbar">${p ? `<button data-r="90" title="หมุนทวนเข็ม 90°">⟲90°</button><button data-r="15">⟲15°</button><button data-r="-15">⟳15°</button><button data-r="-90" title="หมุนตามเข็ม 90°">⟳90°</button><button data-r="0" title="กลับไปขนานผนังที่ใกล้ที่สุด">ชิดผนัง</button>` : ''}
        <button data-mv>✥ ย้าย (แตะจุดใหม่)</button><button data-del class="b-ex">ลบ</button></div>`;
      d.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const v = +b.dataset.r; rc.rot = v ? ((rot + v + 540) % 360) - 180 : 0; if (id) roomSel = id; compute(); setTimeout(() => pinMk[id]?.openPopup(), 0); });
      d.querySelector('[data-mv]').onclick = () => { map.closePopup(); pickPin(id); };
      d.querySelector('[data-del]').onclick = () => { delete rc.pin; delete rc.rot; map.closePopup(); compute(); toast('ลบจุด INV แล้ว — 3D กลับไปวางข้างอาคาร'); }; return d; };
    if (p){ L.polygon(p.corners, {color:EQ.inv.c, weight:2, fillOpacity:0.25}).addTo(gPin).bindPopup(pop);
      L.polyline([p.corners[0], p.corners[1]], {color:'#fff', weight:3, dashArray:'3 3', interactive:false}).addTo(gPin); }   // เส้นขาว = ด้านหน้า (ทางเข้า/ที่ยืนใช้งาน)
    const mk = pinMk[id] = L.marker(pin, {draggable:true, autoPan:true, title:'จุดติดตั้งอินเวอร์เตอร์ — แตะเพื่อหมุน/ย้าย · ลากเพื่อย้าย', icon:L.divIcon({className:'pinv' + (x.far != null ? ' far' : ''), html:`<span>${x.lab}</span><i></i>`, iconSize:[48,34], iconAnchor:[24,34]})}).addTo(gPin);
    mk.on('dragend', e => { const q = e.target.getLatLng(); setPin([q.lat, q.lng], id); });
    mk.bindPopup(pop); }
  drawElec(); }
// ห้องไฟฟ้า (ตู้ MDB เดิม) และจุด CT: หมุดระดับโครงการ — คิดระยะสาย AC/รางเคเบิล (จากจุด INV ทุกอาคาร) และสาย RS485 ไปมิเตอร์
const endPick = () => { picking = false; pinFor = null; pickKind = 'inv'; document.body.classList.remove('picking'); $('#hint').classList.add('hide'); };
function pickElec(kind, md = 1){ pickMd = md; if (drawing) endDraw(); if (pasting) stopPaste(); picking = true; pickKind = kind; pinFor = null; document.body.classList.add('picking');
  $('#hint').textContent = kind === 'mdb' ? `แตะแผนที่ตรงห้องไฟฟ้า / ตู้ ${mdbN() > 1 ? 'MDB ' + md : 'MDB เดิม'} — ระบบคิดระยะสาย AC + รางเคเบิลจากจุด INV มาที่นี่`
    : 'แตะแผนที่ตรงจุดติดตั้ง CT (สายเมนแรงต่ำของตู้ MDB / ด้านแรงต่ำหม้อแปลง) — ใช้คิดสาย RS485 ไปมิเตอร์'; $('#hint').classList.remove('hide'); }
const acSumAny = md => R?.groups ? R.groups.find(g => g.acSum && mdOf(g) === md)?.acSum : R && mdOf(R) === md ? R.acSum : null;
function setElec(ll){ const k = pickKind, md = pickMd, M = MD(md), fresh = !M.ll; endPick();
  if (k === 'mdb') M.ll = ll; else M.ct = ll;
  compute(); renderForms(); const a = acSumAny(md), nx = k === 'mdb' && fresh ? mdbList().find(i => !MD(i).ll) : 0;
  if (nx){ pickElec('mdb', nx); toast(`วาง MDB ${md} แล้ว — แตะจุด MDB ${nx} ต่อ`); return; }
  toast(k === 'mdb' ? `วาง ${mdbLab(md)} แล้ว${a ? ` — สาย AC ${fmt(a.len,1)} ม. · CV ${a.mm} mm²${a.par > 1 ? ` × ${a.par}` : ''}${a.tray ? ` · ราง ${a.tray}×100` : ''}` : ''} (ดู BOQ หัวข้อ "ระบบสาย AC → ตู้ MDB เดิม")` : 'วางจุด CT แล้ว — คิดสาย RS485 จากจุด INV ถึง CT'); }
function drawElec(){ const gs = R?.groups || (R ? [R] : []);
  for (const g of gs){ const r = g.acRun, s = g.acSum, md = mdOf(g); if (!r?.pts) continue;
    L.polyline(r.pts, {color:MDB_C[md - 1], weight:4, dashArray:'8 6', opacity:0.9}).addTo(gPin)
      .bindTooltip(`${g.a?.name && R.groups ? esc(g.a.name) + ': ' : ''}สาย AC → ${mdbLab(md)} ${fmt(r.len,1)} ม.${s ? ` · CV ${s.mm} mm²${s.par > 1 ? ` ×${s.par}` : ''}${s.tray ? ` · ราง ${s.tray}×100 มม.` : ''}` : ''}`, {sticky:true}); }
  const mk = (ll, cls, lab, tip, onEnd, pop, col) => { const m = L.marker(ll, {draggable:true, autoPan:true, title:tip, icon:L.divIcon({className:'pinv ' + cls, html:`<span${col ? ` style="background:${col}"` : ''}>${lab}</span><i${col ? ` style="border-top-color:${col}"` : ''}></i>`, iconSize:[60,34], iconAnchor:[30,34]})}).addTo(gPin);
    m.on('dragend', e => { const q = e.target.getLatLng(); onEnd([q.lat, q.lng]); }); m.bindPopup(pop); return m; };
  for (const md of mdbList()){ const M = MD(md), L_ = mdbLab(md); if (!M.ll) continue;
    mk(M.ll, 'pmdb', L_, `ห้องไฟฟ้า / ตู้ ${L_} — แตะดูข้อมูล · ลากเพื่อย้าย`, ll => { M.ll = ll; compute(); renderForms(); }, () => { const d = document.createElement('div');
      const ln = gs.filter(g => g.acSum && mdOf(g) === md).map(g => { const a = g.acSum; return `${g.a ? esc(g.a.name) + ': ' : ''}สาย ${fmt(a.len,1)} ม. · CV ${a.mm} mm²${a.par > 1 ? ` × ${a.par} ชุด` : ''} · เบรกเกอร์ ${a.bt} AT${a.tray ? ` · ราง ${a.tray}×100 มม.` : ''}`; });
      d.innerHTML = `<b>ห้องไฟฟ้า / ตู้ ${L_}</b><br>${ln.join('<br>') || 'ยังไม่มีอาคารเชื่อมต่อ'}
        <div class="pinbar"><button data-set>⚙ จำนวน MDB / อาคาร</button>${S.cfg.zx !== '0' ? `<button data-ct>${M.ct ? 'ย้าย' : 'วาง'}จุด CT</button>` : ''}<button data-mv>✥ ย้าย</button><button data-del class="b-ex">ลบ</button></div>`;
      d.querySelector('[data-set]').onclick = () => { map.closePopup(); mdbDlg(); };
      d.querySelector('[data-ct]')?.addEventListener('click', () => { map.closePopup(); pickElec('ct', md); });
      d.querySelector('[data-mv]').onclick = () => { map.closePopup(); pickElec('mdb', md); };
      d.querySelector('[data-del]').onclick = () => { delete M.ll; delete M.ct; map.closePopup(); compute(); renderForms(); toast(`ลบหมุด ${L_} แล้ว — ใช้ระยะ INV → MDB ในแท็บ 2`); }; return d; }, MDB_C[md - 1]);
    if (M.ct && S.cfg.zx !== '0') mk(M.ct, 'pct', mdbN() > 1 ? 'CT ' + md : 'CT', 'จุดติดตั้ง CT ด้านแรงต่ำ — ลากเพื่อย้าย', ll => { M.ct = ll; compute(); }, () => { const d = document.createElement('div');
      d.innerHTML = `<b>จุดติดตั้ง CT ${mdbN() > 1 ? L_ + ' ' : ''}(ด้านแรงต่ำ)</b><br>มิเตอร์กันไฟย้อนวัดค่าที่นี่ · สาย RS485 เดินถึงจุด INV<div class="pinbar"><button data-del class="b-ex">ลบ (ใช้ตำแหน่ง MDB)</button></div>`;
      d.querySelector('[data-del]').onclick = () => { delete M.ct; map.closePopup(); compute(); }; return d; }); }
  const np = mdbList().filter(i => MD(i).ll).length;
  $('#mdbBtn').textContent = mdbN() > 1 ? `🔌 MDB ${np}/${mdbN()} จุด` : np ? '🔌 ตู้ MDB' : '🔌 ห้องไฟฟ้า MDB'; }
// หน้าต่างตั้งค่า MDB: จำนวนจุด → อาคารไหนเข้า MDB ไหน → วางหมุดแล้วลาก
function mdbHtml(){ return `<div id="mdbDlg"><h3 style="margin-top:0">ตู้ MDB ที่เชื่อมต่อ</h3><div class="grid"><div class="full">${mdbCount()}</div>${mdbPicks()}</div>
  ${mdbList().map(i => { const ll = MD(i).ll, bl = mdbBlds().filter(a => areaMdb(a) === i).map(mdbBldName);
    return `<div class="mdbrow"><i style="background:${MDB_C[i - 1]}"></i><span><b>${mdbLab(i)}</b><small>${bl.length ? esc(bl.join(', ')) : 'ยังไม่มีอาคารเชื่อมต่อ'}</small></span><button data-mdbput="${i}" class="${ll ? '' : 'b-ok'}">${ll ? '✥ ย้าย' : '📍 วางบนแผนที่'}</button></div>`; }).join('')}
  <p class="note">วางหมุดแล้วลากย้ายบนแผนที่ได้ · แต่ละอาคารต่อเข้า MDB ที่เลือก ระบบคิดสาย AC และราคาแยกให้</p><p><button onclick="this.closest('dialog').close()">เสร็จ</button></p></div>`; }
const mdbDlg = () => openDlg(mdbHtml());
document.addEventListener('click', e => { const b = e.target.closest('[data-mdbput]'); if (!b) return; $('#dlg').close(); setTab('map'); pickElec('mdb', +b.dataset.mdbput); });
$('#mdbBtn').onclick = () => picking ? endPick() : mdbDlg();
$('#pinBtn').onclick = () => picking ? endPick() : pickPin();
// ย้อนกลับการแก้ไขจุดของพื้นที่ (ลาก / เพิ่ม / ลบจุด)
const hist = [];
function pushHist(a){ hist.push({id:a.id, pts:a.pts.map(p => [...p])}); if (hist.length > 50) hist.shift(); $('#undoEdit').classList.remove('hide'); }
$('#undoEdit').onclick = () => { const h = hist.pop(); if (h){ const a = S.areas.find(x => x.id === h.id); if (a){ a.pts = h.pts; selId = a.id; compute(); renderForms(); toast('ย้อนกลับแล้ว'); } }
  $('#undoEdit').classList.toggle('hide', !hist.length); };

const polys = {};
function drawAreas(){
  gAreas.clearLayers(); gEdit.clearLayers();
  for (const a of S.areas){
    const pv = a.kind === 'pv', sel = a.id === selId;
    const pg = L.polygon(a.pts, {color:pv ? EQ.area.c : EQ.ex.c, weight:sel ? 3.5 : 2, fillOpacity:pv ? 0.06 : 0.3, dashArray:pv ? null : '5 4'}).addTo(gAreas);
    pg.on('click', ev => { if (pasting){ L.DomEvent.stopPropagation(ev); pasteAt([ev.latlng.lat, ev.latlng.lng]); return; } if (drawing || picking) return; L.DomEvent.stopPropagation(ev); selId = a.id; drawAreas(); renderForms(); });
    polys[a.id] = pg;
    if (pv && a.ridgeLn && a.ridge === 'line' && !isRack(a)) L.polyline(a.ridgeLn, {color:RIDGE_C, weight:sel ? 4 : 3, dashArray:'10 6', interactive:false}).addTo(gAreas);
    if (sel && !pasting) editHandles(a, pg);   // ระหว่างวาง: ไม่มีจุดลาก มาบังการแตะ
  }
  renderChips();
}
// ปุ่มอาคาร: [อาคาร 1] [อาคาร 2] … แตะ = เลือก + ซูมไปอาคารนั้น · "+ อาคาร" = ขีดสัน → มุมหลังคา
function renderChips(){ const el = $('#bldChips'); if (!el) return; const pv = S.areas.filter(a => a.kind === 'pv');
  el.innerHTML = pv.map(a => `<button class="bchip${a.id === selId ? ' on' : ''}" data-bld="${esc(a.id)}">${esc(a.name)}<small>${fmt(areaM2(a.pts), 0)} ม²</small></button>`).join('');
  $('#drawPv').textContent = pv.length ? '+ อาคาร' : '+ อาคาร 1'; renderSelBar(); }
// แถบจัดการพื้นที่ที่เลือกในแท็บ 1 (แตะอาคาร/สิ่งกีดขวางบนแผนที่): ดู · คัดลอก · ลบ · ตั้งค่า  และ  วาง (ที่คัดลอกไว้ แตะแผนที่ได้หลายจุด)
let clip = null, pasting = false;
const SZ_ROWS = [['0','แถว: อัตโนมัติ'], ...[1,2,3,4,5,6].map(k => [String(k), k + ' แถว'])];
const ridgeOpts = a => [...(a.ridgeLn ? [['line','สันที่ขีด']] : []), ['center','จั่ว'], ['hip','ปั้นหยา'], ['top','เพิงหมาแหงน'], ['none','ไม่มีสัน'], ['flat','ดาดฟ้า']];
// อาคารที่แถบเครื่องมือกำลังคุม: ที่เลือกไว้ หรือถ้ามีอาคารเดียวก็ใช้อาคารนั้นเลย (ไม่ต้องแตะเลือกก่อน)
const barArea = () => { const a = S.areas.find(x => x.id === selId); if (a) return a; const pv = S.areas.filter(x => x.kind === 'pv'); return pv.length === 1 ? pv[0] : undefined; };
function renderSelBar(){ const el = $('#selBar'); if (!el) return; const a = barArea();
  const ic = a ? (a.kind === 'ex' ? (OBS[a.ot]?.icon || '⬛') : '🏢') : '';
  const sz = a?.kind === 'pv' && a.fill === 'size', Lr = a && R?.areas?.find(x => x.a.id === a.id);
  const ori = Lr?.orient || (a?.orient === 'L' ? 'L' : 'P'), nAlt = k => !sz && Lr?.alt ? `<small> ${fmt(Lr.alt[k])} แผง</small>` : '';
  const fillUi = a?.kind === 'pv' ? `<span class="seg2 ori" role="group" aria-label="ทิศวางแผง"><button data-sb="oriP" class="${ori === 'P' ? 'on' : ''}" title="ด้านยาวของแผงตามแนวลาดหลังคา"><i class="pv-p"></i>แนวตั้ง${nAlt('P')}</button><button data-sb="oriL" class="${ori === 'L' ? 'on' : ''}" title="ด้านยาวของแผงตามแนวสันหลังคา"><i class="pv-l"></i>แนวนอน${nAlt('L')}</button></span><span class="seg2"><button data-sb="full" class="${sz ? '' : 'on'}">▦ เต็มพื้นที่</button><button data-sb="size" class="${sz ? 'on' : ''}">◧ กำหนดขนาด</button></span>`
    + (!isRack(a) ? `<label class="kw">🏠 <select data-p="area.${esc(a.id)}.ridge" aria-label="ชนิดหลังคา">${ridgeOpts(a).map(([k, t]) => `<option value="${k}"${k === ao(a, 'ridge') ? ' selected' : ''}>${t}</option>`).join('')}</select></label><button data-sb="ridge">✏️ ขีดสัน</button>` : '')
    + (mdbN() > 1 && mdbBlds().includes(a) ? `<label class="kw">🔌 <select data-p="area.${esc(a.id)}.mdb" aria-label="เชื่อมกับ MDB">${mdbOpts().map(([k, t]) => `<option value="${k}"${k === areaMdb(a) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>` : '')
    + (sz ? `<label class="kw"><input type="number" inputmode="decimal" min="0.5" step="0.5" data-p="area.${esc(a.id)}.kwp" value="${esc(a.kwp)}"> kWp${Lr?.cap0 ? `<small> / เต็มได้ ${fmt(Lr.cap0*R.mod.wp/1000, 1)}</small>` : ''}</label><label class="kw">☰ <select data-p="area.${esc(a.id)}.szRows" aria-label="จำนวนแถวแผง">${SZ_ROWS.map(([k, t]) => `<option value="${k}"${k === String(a.szRows || '0') ? ' selected' : ''}>${t}</option>`).join('')}</select></label>` : '') : '';
  el.innerHTML = (a ? `<b class="sbn">${ic} ${esc(a.name)}</b>${fillUi}<button data-sb="zoom">🔍 ดู</button><button data-sb="copy">⧉ คัดลอก</button><button data-sb="set">⚙ ตั้งค่า</button><button data-sb="del" class="b-del">🗑 ลบ</button>` : '')
    + (clip ? `<button data-sb="paste" class="${pasting ? 'b-ok on' : 'b-ok'}">${pasting ? '✓ หยุดวาง' : `📋 วาง ${esc(clip.name)}`}</button>` : '');
  const many = !a && S.areas.filter(x => x.kind === 'pv').length > 1;
  if (many) el.insertAdjacentHTML('afterbegin', '<span class="sbn">👆 แตะอาคาร เพื่อเลือกแผงแนวตั้ง/แนวนอน และตั้งค่าอาคารนั้น</span>');
  el.classList.toggle('hide', !a && !clip && !many); }
function pasteAt(ll){ if (!clip) return;
  const c = clip.ctr || ctrOf(clip.pts), dl = ll[0] - c[0], dg = ll[1] - c[1];
  const b = {...JSON.parse(JSON.stringify(clip)), id:uid()}; b.pts = b.pts.map(p => [p[0] + dl, p[1] + dg]);
  if (b.ctr) b.ctr = [ll[0], ll[1]]; if (b.ridgeLn) b.ridgeLn = b.ridgeLn.map(p => [p[0] + dl, p[1] + dg]);
  if (b.kind === 'ex'){ const base = OBS[b.ot]?.short || clip.name.replace(/\s*\d+$/, '') || 'สิ่งกีดขวาง', used = new Set(S.areas.map(x => x.name)); let k = 2; while (used.has(base + ' ' + k)) k++; b.name = base + ' ' + k; }
  else { const used = new Set(S.areas.map(x => x.name)); let k = S.areas.filter(x => x.kind === 'pv').length + 1; while (used.has('อาคาร ' + k)) k++; b.name = 'อาคาร ' + k; }
  S.areas.push(b); selId = b.id; compute(); renderForms(); toast(`วาง ${b.name} แล้ว — แตะจุดอื่นเพื่อวางเพิ่ม หรือกด "หยุดวาง"`); }
const ctrOf = pts => [pts.reduce((s, p) => s + p[0], 0)/pts.length, pts.reduce((s, p) => s + p[1], 0)/pts.length];
const stopPaste = () => { pasting = false; document.body.classList.remove('picking'); $('#hint').classList.add('hide'); drawAreas(); };
document.addEventListener('click', e => { const b = e.target.closest('[data-sb]'); if (!b) return; const act = b.dataset.sb, a = barArea();
  if (act === 'ridge'){ if (a && !drawing && !picking) startRidge(a); return; }
  if (act === 'paste'){ if (pasting) return stopPaste(); if (drawing || picking) return;
    pasting = true; document.body.classList.add('picking'); $('#hint').textContent = `แตะแผนที่ตรงจุดที่จะวาง ${clip.name} (วางได้หลายจุด) · กด "หยุดวาง" เมื่อเสร็จ`; $('#hint').classList.remove('hide'); drawAreas(); return; }
  if (!a) return;
  if (act === 'oriP' || act === 'oriL'){ a.orient = act === 'oriP' ? 'P' : 'L'; compute(); renderForms(); const Lr = R?.areas?.find(x => x.a.id === a.id), on = Lr ? Lr.mods.filter(m => m.on).length : 0;
    toast(`${a.name}: แผง${a.orient === 'P' ? 'แนวตั้ง' : 'แนวนอน'} · ใช้ ${fmt(on)} แผง ${fmt(on*getMod().wp/1000, 2)} kWp`); return; }
  if (act === 'full' || act === 'size'){ a.fill = act;
    if (act === 'size' && !(+a.kwp > 0)){ const Lr = R?.areas?.find(x => x.a.id === a.id), full = (Lr?.cap0 || Lr?.mods.length || 0)*(R?.mod?.wp || 600)/1000; a.kwp = Math.max(1, Math.round(full/2)); }
    if (act === 'size') delete a.anc;   // เริ่มกองกลางหลังคา แล้วค่อยลากย้าย
    compute(); renderForms(); toast(act === 'size' ? `กำหนดขนาด ${fmt(a.kwp, 1)} kWp — แก้ตัวเลขได้ แล้วลากปุ่ม ✥ บนแผนที่เพื่อย้ายกลุ่มแผง` : 'วางแผงเต็มพื้นที่'); return; }
  if (act === 'zoom') map.fitBounds(L.polygon(a.pts).getBounds(), {padding:[40,40], maxZoom:a.kind === 'ex' ? 22 : 20});
  if (act === 'copy'){ clip = JSON.parse(JSON.stringify(a)); renderSelBar(); toast(`คัดลอก ${a.name} แล้ว — กด "📋 วาง" แล้วแตะแผนที่ตรงจุดใหม่`); }
  if (act === 'set'){ setTab('design'); setTimeout(() => document.querySelector(`#areas [data-id="${CSS.escape(a.id)}"]`)?.closest('.card')?.scrollIntoView({behavior:'smooth', block:'start'}), 80); }
  if (act === 'del'){ if (!confirm(`ลบ ${a.name} ?`)) return; S.areas = S.areas.filter(x => x.id !== a.id); selId = null; compute(); renderForms(); toast('ลบ ' + a.name + ' แล้ว'); } });
document.addEventListener('click', e => { const b = e.target.closest('[data-bld]'); if (!b || drawing) return;
  const a = S.areas.find(x => x.id === b.dataset.bld); if (!a) return; selId = a.id; drawAreas(); renderForms();
  map.fitBounds(L.polygon(a.pts).getBounds(), {padding:[40,40], maxZoom:20}); });
function editHandles(a, pg){
  if (a.kind === 'ex' && a.ctr && OBS[a.ot]?.draw === 'pt'){   // กล่อง/ต้นไม้: ลากจุดกลางย้ายทั้งก้อน · ขนาดแก้ในแท็บ 2
    const mk = L.marker(a.ctr, {draggable:true, icon:L.divIcon({className:'vtx ctr', html:OBS[a.ot].icon, iconSize:[28,28]}), title:'ลากเพื่อย้าย'}).addTo(gEdit);
    mk.on('drag', e => { const ll = e.target.getLatLng(); a.ctr = [ll.lat, ll.lng]; a.pts = shapeObs(a); pg.setLatLngs(a.pts); });
    mk.on('dragend', () => compute()); return; }
  const P = projOf(a.pts);
  a.pts.forEach((p, i) => {
    const q = a.pts[(i+1) % a.pts.length], A = P.xy(p), B = P.xy(q);
    L.marker([(p[0]+q[0])/2, (p[1]+q[1])/2], {interactive:false, icon:L.divIcon({className:'elen', html:`<span>${fmt(Math.hypot(B[0]-A[0], B[1]-A[1]),1)} ม.</span>`})}).addTo(gEdit);
    L.marker([(p[0]+q[0])/2, (p[1]+q[1])/2], {icon:L.divIcon({className:'mid', html:'+', iconSize:[16,16]}), title:'เพิ่มจุด'}).addTo(gEdit)
      .on('click', ev => { L.DomEvent.stopPropagation(ev); pushHist(a); a.pts.splice(i+1, 0, [(p[0]+q[0])/2, (p[1]+q[1])/2]); compute(); });
    const mk = L.marker(p, {draggable:true, icon:L.divIcon({className:'vtx', iconSize:[22,22]}), title:'ลากเพื่อย้าย · คลิกขวา/กดค้างเพื่อลบ'}).addTo(gEdit);
    mk.on('dragstart', () => pushHist(a));
    mk.on('drag', e => { const ll = e.target.getLatLng(); a.pts[i] = [ll.lat, ll.lng]; pg.setLatLngs(a.pts); });
    mk.on('dragend', () => compute());
    mk.on('contextmenu', ev => { L.DomEvent.stopPropagation(ev); if (a.pts.length <= 3){ toast('ต้องเหลืออย่างน้อย 3 จุด'); return; } pushHist(a); a.pts.splice(i, 1); compute(); toast('ลบจุดแล้ว — กด "ย้อนกลับ" ถ้าลบผิด'); });
  });
}
// งานเสริมบนหลังคา: [ชนิด, จุด xy, ปิดรูป?, สี, ความหนาเส้น(px), เส้นประ]
const FEAT_STYLE = {guard:[EQ.guard.c, 2.5, '2 5'], walk:[EQ.walk.c2, 6, null], tray:[EQ.tray.c, 3.5, null], pipe:[EQ.pipe.c, 2.5, '6 4'], life:[EQ.life.c, 2, '10 3 2 3']};
const featList = Lr => ['guard','walk','tray','life','pipe'].filter(k => Lr.feat[k]).map(k => ({k, pts:Lr.feat[k], closed:k === 'guard', st:FEAT_STYLE[k]}));
function drawMods(){
  gMods.clearLayers(); if (!R) return;
  for (const Lr of R.areas) for (const m of Lr.spare || []) L.polygon(m.ll, {interactive:false, weight:0.6, color:'#ffffff', opacity:0.45, dashArray:'2 3', fill:false}).addTo(gMods);
  for (const m of R.mods) L.polygon(m.ll, {interactive:false, weight:0.6, color:m.on ? '#cfe3ff' : '#999', fillColor:m.on ? EQ.pv.c : '#777', fillOpacity:m.on ? 0.85 : 0.35}).addTo(gMods);
  // จุดยึดกลุ่มแผง (อาคารกำหนดขนาด): ลากไปวางตรงไหน แผงย้ายไปกองรอบจุดนั้น
  for (const Lr of R.areas) if (Lr.anc && !drawing){ const a = Lr.a;
    L.marker(Lr.anc, {draggable:true, zIndexOffset:900, title:'ลากเพื่อย้ายกลุ่มแผงของ ' + a.name, icon:L.divIcon({className:'anc', html:'<span>✥</span><b>ลากย้ายแผง</b>', iconSize:[34,34], iconAnchor:[17,17]})})
      .on('dragend', e => { const q = e.target.getLatLng(); a.anc = [q.lat, q.lng]; selId = a.id; compute(); renderForms(); }).addTo(gMods); }
  // ปั้นหยา: วาดสัน + ตะเข้ (เส้นแบ่งระนาบ) ที่ระบบหาให้
  for (const Lr of R.areas) if (Lr.hip) for (const F of Lr.hip.faces) L.polygon(F.map(R.P.ll), {interactive:false, color:RIDGE_C, weight:1.5, dashArray:'6 5', fill:false, opacity:0.9}).addTo(gMods);
  for (const Lr of R.areas) for (const f of featList(Lr)){ const ll = f.pts.map(R.P.ll), o = {interactive:false, color:f.st[0], weight:f.st[1], dashArray:f.st[2], opacity:0.95};
    (f.closed ? L.polygon(ll, {...o, fill:false}) : L.polyline(ll, o)).addTo(gMods); }
}

/* ---------- search ---------- */
function parseLoc(s){
  s = s.trim(); let m;
  if ((m = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/))) return [+m[1], +m[2]];
  if ((m = s.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/))) return [+m[1], +m[2]];
  if ((m = s.match(/[?&](?:q|query|ll|center)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i))) return [+m[1], +m[2]];
  if ((m = s.match(/^\s*(-?\d{1,2}\.\d+)\s*[, ]\s*(-?\d{1,3}\.\d+)\s*$/))) return [+m[1], +m[2]];
  return null;
}
$('#search').addEventListener('submit', async e => {
  e.preventDefault(); const s = $('#q').value; if (!s.trim()) return; const box = $('#sres');
  const ll = parseLoc(s); if (ll){ map.setView(ll, 19); box.classList.add('hide'); return; }
  if (/^https?:\/\//.test(s)){ toast('ลิงก์นี้ไม่มีพิกัด — เปิดในแอป Google Maps แล้วคัดลอกพิกัด (กดค้างที่จุด)'); return; }
  box.innerHTML = '<div class="note">กำลังค้นหา…</div>'; box.classList.remove('hide');
  try { const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=th&q=' + encodeURIComponent(s)); const js = await r.json();
    box.innerHTML = js.length ? js.map((x, i) => `<button data-i="${i}">${esc(x.display_name)}</button>`).join('') : '<div class="note">ไม่พบ — ลองพิมพ์พิกัด lat, long</div>';
    box.querySelectorAll('button').forEach(b => b.onclick = () => { const x = js[+b.dataset.i]; map.setView([+x.lat, +x.lon], 18); box.classList.add('hide'); });
  } catch(err){ box.innerHTML = '<div class="note">ค้นหาไม่สำเร็จ (ต้องต่ออินเทอร์เน็ต)</div>'; }
});
$('#gps').onclick = () => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => map.setView([p.coords.latitude, p.coords.longitude], 19), () => toast('อ่านตำแหน่งไม่ได้'), {enableHighAccuracy:true}) : toast('อุปกรณ์ไม่รองรับ');
$('#drawPv').onclick = startBuilding;
$('#skipRidge').onclick = () => { if (drawing?.kind !== 'ridge') return; const rf = ridgeFor; endDraw(); ridgeFor = null; pendRidge = null;
  if (!rf){ startDraw('pv'); toast('ไม่มีสัน (ดาดฟ้า) — แตะมุมพื้นที่ทีละจุด'); } };
// ขีดสันหลังคาของอาคารที่มีอยู่ (แท็บ 1): เลือกอาคารไว้ = ขีดเลย · หลายอาคาร = ถามก่อน
function startRidge(a){ setTab('map'); setTimeout(() => map.fitBounds(L.polygon(a.pts).getBounds(), {padding:[40,40], maxZoom:20}), 60);
  ridgeFor = a.id; pendRidge = null; startDraw('ridge'); toast('ขีดสัน ' + a.name + ': แตะปลายสันหลังคา 2 จุด'); }
$('#ridgeBtn').onclick = () => { const L_ = S.areas.filter(a => a.kind === 'pv' && !isRack(a)), s = L_.find(a => a.id === selId);
  if (!L_.length) return toast(S.areas.some(a => a.kind === 'pv') ? 'ดาดฟ้า/พื้นดินไม่มีสันหลังคา' : 'กด "+ อาคาร" ก่อน');
  if (s || L_.length === 1) return startRidge(s || L_[0]);
  openDlg('<h3 style="margin-top:0">ขีดสันหลังคาอาคารไหน?</h3><div class="rfx">' + L_.map(a => `<button data-rdg="${esc(a.id)}">🏢 ${esc(a.name)}</button>`).join('') + '</div>');
  document.querySelectorAll('[data-rdg]').forEach(b => b.onclick = () => { $('#dlg').close(); const a = S.areas.find(x => x.id === b.dataset.rdg); if (a) startRidge(a); }); };
// + สิ่งกีดขวาง → เลือกชนิดก่อน: สกายไลท์/แจ็คหลังคา = ขีดมุม · กล่อง/ต้นไม้ = แตะจุดเดียว
$('#drawEx').onclick = () => {
  openDlg(`<h3 style="margin-top:0">สิ่งกีดขวางชนิดไหน?</h3><div class="rfx">${Object.entries(OBS).map(([k, T]) =>
    `<button data-ot="${k}">${T.icon} ${esc(T.name)}<small>${T.draw === 'pt' ? 'แตะจุดเดียวบนแผนที่' : 'แตะมุมทีละจุด'} · สูง ${T.h} ม. · ห่างแผง ${isRes() && T.clrRes ? T.clrRes : T.clr} ม.</small></button>`).join('')}</div>
    <p><button onclick="this.closest('dialog').close()">ยกเลิก</button></p>`);
  document.querySelectorAll('[data-ot]').forEach(b => b.onclick = () => { $('#dlg').close(); startDraw('ex'); drawing.ot = b.dataset.ot; renderDraw();
    if (OBS[b.dataset.ot].draw === 'pt') $('#hint').textContent = `แตะตรงกลาง${OBS[b.dataset.ot].short}บนแผนที่ (หรือเลื่อนกากบาทแล้วกด "+ วางจุด")`; }); };
$('#undo').onclick = () => { if (drawing){ drawing.pts.pop(); renderDraw(); } };
$('#addPt').onclick = () => { const c = map.getCenter(); addPt([c.lat, c.lng]); };
$('#aim').onclick = () => { drawOpt.aim = !drawOpt.aim; saveDrawOpt(); syncDrawUi(); gPrev.clearLayers(); renderDraw(); };
$('#ortho').onclick = () => { drawOpt.ortho = !drawOpt.ortho; saveDrawOpt(); syncDrawUi(); renderDraw(); toast(drawOpt.ortho ? 'เปิดจัดมุมฉาก' : 'ปิดจัดมุมฉาก'); };
$('#cancel').onclick = endDraw; $('#finish').onclick = finishDraw;

/* ---------- design forms ---------- */
const num = (p, v, lab, step='any', extra='') => `<label class="f">${lab}<input type="number" inputmode="decimal" step="${step}" data-p="${p}" value="${esc(v)}" ${extra}></label>`;
const sel = (p, v, lab, opts) => `<label class="f">${lab}<select data-p="${p}">${opts.map(([k, t]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
function renderForms(){
  $('#pname').textContent = S.name + (S.customer ? ' · ' + S.customer : '');
  $('#catSel').innerHTML = `<b class="cat-h">ประเภทโครงการ${isSplit() ? ' (ทุกอาคาร · แยกรายอาคารได้ที่แท็บ 4)' : ''}</b>${catHtml()}`;
  const L = id => R?.areas.find(x => x.a.id === id);
  $('#areas').innerHTML = S.areas.length ? S.areas.map(a => {
    const lay = L(a.id), cls = `card area ${a.kind === 'ex' ? 'ex' : ''} ${a.id === selId ? 'sel' : ''}`;
    const head = `<div class="top"><input data-p="area.${a.id}.name" value="${esc(a.name)}" aria-label="ชื่อพื้นที่"><button data-act="zoom" data-id="${a.id}">ดู</button><button class="b-del" data-act="del" data-id="${a.id}">ลบ</button></div>`;
    if (a.kind === 'ex'){ const T = OBS[a.ot], pt = T?.draw === 'pt' && a.ctr;
      return `<div class="${cls}">${head}<div class="grid">
        ${sel(`area.${a.id}.ot`, a.ot || 'box', 'ชนิด', Object.entries(OBS).map(([k, t]) => [k, t.icon + ' ' + t.name]))}
        ${a.ot === 'sky' ? '' : num(`area.${a.id}.h`, a.h ?? T?.h ?? 0.8, a.ot === 'tree' ? 'ความสูงต้นไม้ (ม.)' : 'ความสูงจากหลังคา (ม.)', '0.1', 'min="0"')}
        ${pt ? num(`area.${a.id}.w`, a.w, a.ot === 'tree' ? 'ความกว้างทรงพุ่ม (ม.)' : 'กว้าง (ม.)', '0.1', 'min="0.2"') : ''}
        ${pt && a.ot === 'box' ? num(`area.${a.id}.l`, a.l ?? 1, 'ยาว (ม.)', '0.1', 'min="0.2"') : ''}
        ${num(`area.${a.id}.clr`, a.clr ?? 0.3, a.ot === 'tree' ? `ระยะร่นแผงจากทรงพุ่ม (ม.) — แนะนำ ${isRes() ? 1 : 2} ม.` : 'ระยะห่างแผงจากสิ่งกีดขวาง (ม.)', '0.1')}
        <div class="res">${fmt(areaM2(a.pts),1)} ตร.ม.</div></div></div>`; }
    const g = a.mount === 'ground', flat = a.mount !== 'metal', grp = !g && ao(a, 'group') === 'string', rg = flat ? 'none' : ao(a, 'ridge');
    const yn = (k, lab) => sel(`area.${a.id}.${k}`, ao(a, k), lab, [['1','มี'],['0','ไม่มี']]);
    return `<div class="${cls}">${head}<div class="grid">
      ${sel(`area.${a.id}.mount`, a.mount, 'รูปแบบติดตั้ง', Object.entries(MOUNT).map(([k, m]) => [k, m.name]))}
      <div class="full orient">${sel(`area.${a.id}.orient`, a.orient, 'วางแผงแนวไหน', [['P',`แนวตั้ง (Portrait) — ด้านยาวตามแนวลาด${lay ? ` · ${lay.alt.P} แผง` : ''}`],['L',`แนวนอน (Landscape) — ด้านยาวตามแนวสัน${lay ? ` · ${lay.alt.L} แผง` : ''}`],['A',`อัตโนมัติ — เลือกแบบที่ได้แผงมากกว่า${lay && a.orient === 'A' ? ` (ใช้${lay.orient === 'L' ? 'แนวนอน' : 'แนวตั้ง'})` : ''}`]])}</div>
      ${num(`area.${a.id}.tilt`, a.tilt, a.mount === 'metal' ? (rg === 'center' || rg === 'line' ? 'ความชันหลังคาจั่ว (° ทั้ง 2 ฝั่งสัน)' : rg === 'hip' ? 'ความชันหลังคาปั้นหยา (° ทั้ง 4 ฝั่ง)' : rg === 'top' ? 'ความชันหลังคาเพิง (°)' : 'ความชันหลังคา (°)') : 'มุมเอียงแผง (°)', '1')}
      ${sel(`area.${a.id}.fill`, a.fill === 'size' ? 'size' : 'full', 'ขนาดระบบบนอาคารนี้', [['full',`เต็มพื้นที่${lay ? ` · ${lay.cap0 || lay.mods.length} แผง` : ''}`],['size','กำหนดขนาด (kWp) — ลากปุ่ม ✥ ในแท็บ 1 เพื่อย้ายกลุ่มแผง']])}
      ${a.fill === 'size' ? num(`area.${a.id}.kwp`, a.kwp || 0, `ขนาดที่ต้องการ (kWp)${lay?.sizeShort ? ' — เกินพื้นที่ วางได้เต็มที่ ' + fmt((lay.cap0 || 0)*getMod().wp/1000, 1) + ' kWp' : ''}`, '0.5', 'min="0"') + sel(`area.${a.id}.szRows`, a.szRows || '0', 'จำนวนแถวแผง', SZ_ROWS) : ''}
      ${g ? '' : sel(`area.${a.id}.group`, ao(a, 'group'), 'การจัดกลุ่มแผง', [['string', flat ? 'โต๊ะละ 1 สตริง (2 แถว ยาวแนวตะวันออก–ตก)' : 'กลุ่มละ 1 สตริง (คู่ 2 แถว จากสันลงชายคา)'],['grid','วางเต็มพื้นที่']])}
      ${grp ? num(`area.${a.id}.sgap`, ao(a, 'sgap'), 'ระยะห่างระหว่างกลุ่มสตริง (ม.)', '0.1', 'min="0"') : ''}
      ${flat && !grp ? num(`area.${a.id}.rows`, a.rows, 'แผงซ้อนต่อโต๊ะ', '1', 'min="1" max="4"') : flat || grp ? '' : num(`area.${a.id}.walk`, a.walk, 'ทางเดินทุก ๆ (แถว, 0=ไม่มี)', '1', 'min="0"')}
      ${num(`area.${a.id}.setback`, a.setback, 'ระยะร่นจากขอบ (ม.)', '0.1')}
      ${flat ? '' : sel(`area.${a.id}.ridge`, rg, 'สันหลังคา', [...(a.ridgeLn ? [['line','ตามเส้นที่ขีด (แนะนำ)']] : []), ['center','จั่ว — สันกลางหลังคาอัตโนมัติ (ลาด 2 ฝั่ง)'],['hip','ปั้นหยา — สัน+ตะเข้อัตโนมัติ (ลาด 4 ฝั่ง)'],['top','เพิงหมาแหงน — สันขอบด้านเหนือ (ลาดฝั่งเดียว)'],['none','ไม่มีสัน (แผงแนบหลังคา)'],['flat','ดาดฟ้า (ขาตั้งเอียง หันใต้)']])}
      ${flat ? '' : '<div class="full note">ขีดสันหลังคาเอง: แท็บ 1 ปุ่ม ✏️ ขีดสันหลังคา</div>'}
      ${rg !== 'none' ? num(`area.${a.id}.ridgeSb`, ao(a, 'ridgeSb'), 'ระยะห่างจากสันหลังคา (ม.)', '0.1', 'min="0"') : ''}
      ${rg !== 'none' ? yn('wk', 'ทางเดินตามสัน (XS-32 กว้าง 0.4 ม.)') + yn('life', 'สายไลฟ์ไลน์ตามสัน') +yn('tray', 'รางสายไฟตามสัน (HDG 100×100)') + yn('pipe', 'ท่อน้ำล้างแผง PPR 3/4"') : ''}
      ${g ? '' : sel(`area.${a.id}.guard`, ao(a, 'guard'), 'ราวกันตกรอบขอบ (เสาทุก 3 ม.)', [['1','มี — ติดตั้งใหม่ (คิดใน BOQ)'],['0','ไม่มี — ยังไม่มีราว (แจ้งเตือนความปลอดภัย)'],['na','ไม่ต้องการ']])}
      ${g ? '' : num(`area.${a.id}.height`, a.height, a.mount === 'metal' && rg !== 'none' ? 'ความสูงชายคา (ม.)' : 'ความสูงอาคาร (ม.)', '0.5')}
      ${flat ? num(`area.${a.id}.rgap`, ao(a, 'rgap'), 'ช่องว่างระหว่างแถวขั้นต่ำ (ม.)', '0.1', 'min="0.3"') + num(`area.${a.id}.low`, ao(a, 'low'), 'ขอบล่างแผงสูงจากพื้น (ม.)', '0.05', 'min="0"') + num(`area.${a.id}.sun`, a.sun, 'มุมแดดต่ำสุดไม่บังกัน (°, 0 = ใช้ช่องว่างขั้นต่ำ)', '1') : ''}
      ${sel(`area.${a.id}.face`, a.face, 'ทิศที่แผงหัน', [['auto', flat ? 'อัตโนมัติ (ขนานอาคาร ใกล้ทิศใต้ที่สุด)' : 'อัตโนมัติ (ตามขอบยาว)'], ...(flat ? [['south','ทิศใต้ตรง 180°']] : []), ['manual','กำหนดองศา']])}
      ${a.face === 'manual' ? num(`area.${a.id}.faceDeg`, a.faceDeg, 'องศา (0=เหนือ, 180=ใต้)', '1') : ''}
      </div><div class="res" id="res-${a.id}"></div></div>`;
  }).join('') : '<div class="card note">ยังไม่มีพื้นที่ — ไปแท็บ 1 กด "+ อาคาร" แล้วแตะมุมหลังคาบนภาพดาวเทียม</div>';
  const c = S.cfg, brands = [...new Set(INVS.map(i => i.brand))];
  const invOpts = [['auto','เลือกอัตโนมัติ'], ...INVS.filter(i => i.brand === c.brand).map(i => [i.id, `${i.name} (${i.ac} kW ${i.ph}φ)`]), ['custom','กำหนดเอง']];
  $('#cfg').innerHTML = `<div class="grid">
    <div class="full">${sel('cfg.mod', c.mod, 'แผงโซลาร์', [...MODS.map(m => [m.id, m.name]), ['custom','กำหนดเอง']])}</div>
    ${c.mod === 'custom' ? ['wp:กำลัง (W)','L:ยาว (ม.)','W:กว้าง (ม.)','voc:Voc (V)','vmp:Vmp (V)','isc:Isc (A)','imp:Imp (A)','tc:Temp coeff (%/°C)'].map(x => { const [k, t] = x.split(':'); return num('cmod.'+k, S.cmod[k], t); }).join('') : ''}
    ${sel('cfg.brand', c.brand, 'ยี่ห้ออินเวอร์เตอร์', brands.map(b => [b, b]))}
    ${sel('cfg.ph', c.ph, 'ระบบไฟ', [[3,'3 เฟส 400 V'],[1,'1 เฟส 230 V']])}
    <div class="full">${sel('cfg.inv', c.inv, 'รุ่นอินเวอร์เตอร์', invOpts)}</div>
    ${c.inv === 'custom' ? ['ac:AC (kW)','ph:เฟส (1/3)','vmax:Vdc max','vmin:MPPT ต่ำสุด','vmpp:MPPT สูงสุด','mppt:จำนวน MPPT','spm:สตริง/MPPT','isc:Isc max/MPPT (A)'].map(x => { const [k, t] = x.split(':'); return num('cinv.'+k, S.cinv[k], t); }).join('') : ''}
    <div class="full">${sel('cfg.opt', c.opt || '0', 'ออปติไมเซอร์ (Optimizer)', [['0', c.brand === 'SolarEdge' ? 'ค่าเริ่มต้น — SolarEdge P605 (1:1)' : 'ไม่ใช้'],
      ...(window.OPTS || []).filter(x => x.brand === c.brand || (x.brand === '*' && c.brand !== 'SolarEdge')).map(x => [x.id, `${x.name} · ${x.r}:1 · ≤${x.pw} W${x.r > 1 ? '/2 แผง' : ''}, Isc ≤${x.isc} A`])])}</div>
    ${(() => { const op = (window.OPTS || []).find(x => x.id === c.opt) || (c.brand === 'SolarEdge' ? {rsd:true} : null);
      return op?.rsd ? '<div class="full note">ออปติไมเซอร์มีฟังก์ชัน Rapid shutdown ระดับแผงในตัว — ไม่ต้องเลือก RSD แยก</div>'
        : `<div class="full">${sel('cfg.rsd', c.rsd || '0', c.vstd === 'mea' ? 'Rapid shutdown ระดับแผง (กฟน. ข้อ 4.13 แนะนำ)' : 'Rapid shutdown ระดับแผง (วสท. 2568 ข้อ 4.3.12: บังคับเมื่อติดบนอาคาร)', [['0','ไม่ใช้'], ...(window.RSDS || []).map(x => [x.id, `${x.name} · 1 ตัว/${x.r} แผง${x.id === 'sr20d' ? ' (Sungrow SG CX-P2 เท่านั้น)' : ' (ทุกยี่ห้อ + Transmitter)'}`])])}</div>`; })()}
    ${sel('cfg.util', c.util || 'pea', 'การไฟฟ้าในพื้นที่', [['pea','กฟภ. (PEA)'],['mea','กฟน. (MEA) — เพิ่ม RCD Type B']])}
    ${sel('cfg.vstd', c.vstd || '1', 'จำกัดแรงดัน DC ระบบ', [['1', 'วสท. 2568: ≤ 1,000 V บ้าน / 1,500 V อาคารอื่น·ฟาร์ม·ลอยน้ำ'],['mea','กฟน. 10A4-0890 (2559): ≤ 600 V บ้าน / 1,000 V อาคารอื่น'],['0','ตามพิกัดอินเวอร์เตอร์เท่านั้น']])}
    ${pvCount() > 1 ? `<div class="full">${sel('cfg.split', c.split || 'per', `ห้องอินเวอร์เตอร์ (มี ${pvCount()} อาคาร)`, [['per','แยกตามอาคาร — อาคารละอินเวอร์เตอร์/ห้อง INV (แนะนำ)'],['one','รวมห้องเดียวทั้งโครงการ']])}</div>` : ''}
    ${num('cfg.dcac', c.dcac, 'DC/AC เป้าหมาย', '0.05')}
    ${num('cfg.limit', c.limit, 'จำกัดกำลัง kWp (0 = เต็มพื้นที่)', '1')}
    ${num('cfg.dpv', c.dpv, 'ระยะแผง → อินเวอร์เตอร์ (ม.)', '1')}
    ${mdbCount()}${mdbPicks()}
    ${[...new Set(mdbBlds().map(areaMdb))].some(i => !MD(i).ll) || !mdbBlds().length ? num('cfg.dac', c.dac, 'ระยะอินเวอร์เตอร์ → MDB (ม.) — หรือวางหมุด 🔌 MDB แท็บ 1', '1') : '<div class="full note">ระยะสาย AC → ตู้ MDB คิดจากหมุด 🔌 MDB (ลากย้ายได้ที่แท็บ 1)</div>'}
    ${sel('cfg.conn', c.conn, 'จุดเชื่อมต่อการไฟฟ้า', [['lv','แรงต่ำ — ต่อเข้าตู้ MDB เดิม'],['mv','แรงสูง — ปักเสา/พาดสายแรงสูงเพิ่ม']])}
    ${c.conn === 'mv' ? sel('cfg.mvKv', c.mvKv, 'ระดับแรงดัน', [['22','22 kV (กฟภ./กฟน.)'],['24','24 kV (กฟน.)'],['33','33 kV (กฟภ.)']]) + num('cfg.mvBudget', c.mvBudget, 'งบงานแรงสูง (บาท) 300,000–400,000', '10000') : ''}
    ${sel('cfg.zx', c.zx, 'กันไฟย้อน (Zero export)', [['1','มี — มิเตอร์ + CT ด้านแรงต่ำ'],['0','ไม่มี']])}
    ${c.zx !== '0' ? num('cfg.mdbA', c.mdbA, `พิกัดเมนเบรกเกอร์ ${mdbLab(1)} เดิม (AT, 0 = ประมาณให้)`, '50') + mdbList().slice(1).map(i => num(`mdbs.${i}.a`, MD(i).a || 0, `พิกัดเมนเบรกเกอร์ MDB ${i} เดิม (AT, 0 = ประมาณให้)`, '50')).join('') : ''}
    ${num('cfg.yield', c.yield, 'ผลผลิต kWh/kWp/ปี', '10')}
    ${num('cfg.tmin', c.tmin, 'อุณหภูมิต่ำสุด (°C)', '1')}
    ${num('cfg.tcell', c.tcell, 'อุณหภูมิเซลล์สูงสุด (°C)', '1')}
    </div><p class="note">ค่าแผง/อินเวอร์เตอร์เป็นค่าอ้างอิง ตรวจ datasheet ก่อนเสนอราคา</p>`;
  renderResults();
}
// ตารางแยกตามอาคาร (โหมดห้อง INV แยกตามอาคาร)
function bldTable(r, print){ if (!r?.groups) return '';
  const rows = r.groups.map((g, i) => { const rc = RC(g.a.id), s = g.sys;
    return `<tr><th>${esc(g.a.name)}</th><td>${fmt(g.kwp,2)}</td><td>${s ? `${esc(s.iv.name)} × ${s.n}<br><small>${s.st} สตริง × ${strTxt(s)} แผง · DC/AC ${fmt(s.ratio,2)}</small>` : '<span class="err">ไม่มีอินเวอร์เตอร์</span>'}</td>
      <td>INV${i + 1} · ${rc.type === 'in' ? 'ในอาคาร' : 'นอกอาคาร'}${rc.pin ? '' : '<br><small>ยังไม่จิ้มจุด</small>'}</td>${mdbN() > 1 ? `<td>MDB ${mdOf(g)}</td>` : ''}<td>${fmt(g.kwh)}</td></tr>`; }).join('');
  return `<div class="${print ? '' : 'bldt'}"><${print ? 'h2' : 'h3'}>แยกตามอาคาร (ห้อง INV อาคารละ 1 จุด)</${print ? 'h2' : 'h3'}><table class="ptab"><thead><tr><th>อาคาร</th><th>kWp</th><th>อินเวอร์เตอร์</th><th>ห้อง INV</th>${mdbN() > 1 ? '<th>เชื่อมกับ</th>' : ''}<th>kWh/ปี</th></tr></thead><tbody>${rows}</tbody></table></div>`; }
function renderResults(){
  const r = R || {}, sys = r.sys, mod = getMod();
  const usedM2 = (r.mods || []).filter(m => m.on).length*mod.L*mod.W;
  const tot = (r.areas || []).reduce((s, L) => s + L.m2, 0);
  $('#summary').innerHTML = !r.N ? `<div class="big"><b>0 kWp</b><span>ขีดพื้นที่ติดตั้งบนแผนที่เพื่อเริ่มประเมิน</span></div>${(r.warn||[]).map(w => `<div class="warn err">${esc(w)}</div>`).join('')}` :
    `<div class="big"><b>${fmt(r.kwp,2)} kWp</b><span>${fmt(r.N)} แผง × ${mod.wp} W</span></div>
    <dl class="kv">
      <dt>อินเวอร์เตอร์</dt><dd>${esc(invTxt(sys))} (${fmt(acKw(sys))} kW AC)</dd>
      <dt>DC/AC</dt><dd>${fmt(sys.ratio,2)}</dd>
      <dt>สตริง</dt><dd>${sys.st} สตริง × ${strTxt(sys)} แผง (ช่วงได้ ${sys.smin}–${sys.smax})</dd>
      ${sys.lens && sys.kinds.length > 1 ? `<dt>ความยาวสตริง</dt><dd>${sys.kinds.map(k => `${k} แผง × ${sys.lens.filter(x => x === k).length}`).join(', ')}</dd>` : ''}
      <dt>ต่อเครื่อง</dt><dd>${[...new Set(sys.per)].map(k => `${sys.per.filter(x => x === k).length} เครื่อง × ${k} สตริง`).join(', ')}</dd>
      <dt>Voc สตริง (เย็น)</dt><dd>${fmt(sys.s*sys.vocC)} V ≤ ${sys.iv.vmax} V</dd>
      <dt>Vmp สตริง (ร้อน)</dt><dd>${fmt(sys.sLo*sys.vmpH)} V ≥ ${sys.iv.vmin} V</dd>
      <dt>พลังงาน/ปี</dt><dd>≈ ${fmt(r.kwh)} kWh (${fmt(r.kwh/12)} kWh/เดือน)</dd>
      <dt>พื้นที่ขีด</dt><dd>${fmtArea(tot)}</dd>
      <dt>พื้นที่แผง</dt><dd>${fmt(usedM2)} ตร.ม. (${fmt(tot ? usedM2/tot*100 : 0)}%)</dd>
    </dl>${bldTable(r)}${r.warn.map(w => `<div class="warn">${esc(w)}</div>`).join('')}${prodHtml(r.kwh, r.kwp)}`;
  for (const L of r.areas || []){ const el = document.getElementById('res-' + L.a.id); if (!el) continue;
    const on = L.mods.filter(m => m.on).length;
    const nb = L.blockMode ? new Set(L.mods.filter(m => m.on).map(m => m.blk)).size : 0, fl = L.feat.len;
    el.textContent = `${fmtArea(L.m2)} · ${L.orient === 'L' ? 'แนวนอน' : 'แนวตั้ง'} วางได้ ${L.mods.length} แผง (ใช้ ${on}${nb ? ` = ${nb} กลุ่มสตริง` : ''}) = ${fmt(on*mod.wp/1000,2)} kWp · แผงหันทิศ${dirName(L.face)} ${fmt(L.face)}°`
      + (isRack(L.a) ? ` · เอียง ${L.a.tilt}° · ขอบล่างสูง ${fmt(L.low,2)} ม. ขอบบนสูง ${fmt(L.hTop,2)} ม. · ช่องว่างแถว ${fmt(L.rowGap,2)} ม.` : '')
      + (L.faceN != null ? ` และ${dirName(L.faceN)} ${fmt(L.faceN)}°` : '') + (L.dirs?.length > 1 ? ` (ปั้นหยา: ${L.dirs.map(x => `${dirName(x.face)} ${x.n}`).join(' · ')} แผง)` : '')
      + (fl.walk ? ` · ทางเดิน ${fmt(fl.walk,1)} ม.` : '') + (fl.tray ? ` · รางสายไฟ ${fmt(fl.tray,1)} ม.` : '') + (fl.life ? ` · ไลฟ์ไลน์ ${fmt(fl.life,1)} ม.` : '') + (fl.guard ? ` · ราวกันตก ${fmt(fl.guard,1)} ม.` : ''); }
  $('#stats').innerHTML = r.N ? `<span><b>${fmt(r.kwp,2)}</b> kWp</span><span><b>${fmt(r.N)}</b> แผง</span><span>${esc(invTxt(sys))}</span><span>≈ <b>${fmt(r.kwh/1000,1)}</b> MWh/ปี</span>`
    : `<span>${S.areas.length ? 'ยังวางแผงไม่ได้ — ดูแท็บ 2' : 'ค้นหาสถานที่ แล้วกด "+ อาคาร" เพื่อเริ่มขีดหลังคา'}</span>`;
}
document.addEventListener('change', e => {
  const el = e.target, p = el.dataset?.p; if (!p) return;
  let v = el.value; if (el.type === 'number'){ v = parseFloat(v); if (!isFinite(v)) return; }
  const [root, k1, k2] = p.split('.'); let structural = false;
  if (root === 'cfg'){ S.cfg[k1] = k1 === 'ph' ? +v : v; if (k1 === 'brand' || k1 === 'ph'){ S.cfg.inv = 'auto'; } if (k1 === 'brand') S.cfg.opt = '0'; structural = ['mod','inv','brand','ph','split','conn','zx','opt','rsd','vstd','util','mdbN'].includes(k1); }
  else if (root === 'mdbs') MD(+k1)[k2] = v;
  else if (root === 'cmod') S.cmod[k1] = v;
  else if (root === 'cinv') S.cinv[k1] = v;
  else if (root === 'area'){ const a = S.areas.find(x => x.id === k1); if (!a) return; a[k2] = v;
    if (k2 === 'mount') mountDef(a, v); else if (k2 === 'ridge' && v === 'flat') mountDef(a, 'flat', true);
    if (k2 === 'ot' && OBS[v]){ const T = OBS[v], old = Object.values(OBS).find(o => a.name?.startsWith(o.short + ' '));
      if (old) a.name = a.name.replace(old.short, T.short); Object.assign(a, {h:T.h, clr:isRes() && T.clrRes ? T.clrRes : T.clr});
      if (T.draw === 'pt' && !a.ctr){ const P = projOf(a.pts), xy = a.pts.map(P.xy); a.ctr = P.ll([xy.reduce((s, p) => s + p[0], 0)/xy.length, xy.reduce((s, p) => s + p[1], 0)/xy.length]); }
      if (T.draw === 'pt'){ a.w = T.w; if (T.l) a.l = T.l; else delete a.l; }
      if (T.draw === 'poly') delete a.ctr; }
    if (k2 === 'fill' && v === 'size'){ delete a.anc; if (!(+a.kwp > 0)){ const Lr = R?.areas?.find(x => x.a.id === a.id); a.kwp = Math.max(1, Math.round((Lr?.cap0 || Lr?.mods.length || 0)*getMod().wp/2000)); } }
    if (k2 === 'kwp') a.kwp = Math.max(0, v);
    structural = ['mount','face','group','ridge','orient','ot','fill','mdb','szRows'].includes(k2); }
  else if (root === 'proj'){ S[k1] = v; structural = true; }
  else if (root === 'room'){ curRC()[k1] = el.type === 'number' ? Math.max(0, v) : v; }
  compute(); if (structural) renderForms(); else renderResults();
  if (document.getElementById('mdbDlg') && $('#dlg').open) $('#dlgBody').innerHTML = mdbHtml();
  if (root === 'room' || tab === 'room') renderRoom();
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const id = b.dataset.id, a = S.areas.find(x => x.id === id);
  if (b.dataset.act === 'del' && a){ S.areas = S.areas.filter(x => x.id !== id); if (selId === id) selId = null; compute(); renderForms(); toast('ลบ ' + a.name + ' แล้ว'); }
  if (b.dataset.act === 'zoom' && a){ selId = id; setTab('map'); setTimeout(() => map.fitBounds(L.polygon(a.pts).getBounds(), {padding:[40,40], maxZoom:20}), 60); drawAreas(); renderForms(); }
});

/* ---------- ห้องอินเวอร์เตอร์ ---------- */
let photoCache = {}, photoPid = null, photoSlot = null;
async function loadPhotos(){ if (photoPid !== S.id){ photoPid = S.id; photoCache = window.ROOM ? await ROOM.photos.all(S.id) : {}; } return photoCache; }
const roomKeys = L => L?.cat === 'res' ? ['wall','inv','sbox','ww', ...(L.far ? ['ext'] : []), 'clr']
  : ['frame','inv','mdb','logger','svc','rtray','clr','fence', ...(L?.type === 'out' ? ['roof'] : [])];
const mm = v => Math.round(v*1000);
// ประเภทโครงการ: บ้านพักอาศัย (อินเวอร์เตอร์ + ตู้โซลาร์ติดผนัง) / C&I โรงงาน-อาคาร (ห้องอินเวอร์เตอร์ MDB + SmartLogger)
const CAT_ICON = {
  res:`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 23L24 8l18 15" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/><path d="M11 20v20h26V20" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/><rect x="20" y="28" width="8" height="12" fill="currentColor"/><path d="M14 17l9-7 9 7" fill="#f6b73c" stroke="#b7791f" stroke-width="1.2"/></svg>`,
  ci:`<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 41V22l10 6v-6l10 6v-6l10 6V9h8v32z" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/><path d="M11 34h4M20 34h4M29 34h4" stroke="currentColor" stroke-width="3"/><path d="M35 9l4-4h4l-4 4" fill="#f6b73c" stroke="#b7791f" stroke-width="1.2"/></svg>`};
const catOf = rc => (rc?.cat || S.cat) === 'res' ? 'res' : 'ci';
function catHtml(rc){ const c = rc ? catOf(rc) : S.cat;
  return `${rc ? '<p class="note" style="margin:0 0 4px">ประเภทของ<b>อาคารนี้</b> (แต่ละอาคารเลือกได้ไม่เหมือนกัน)</p>' : ''}<div class="cat" role="group" aria-label="ประเภทโครงการ"${rc ? ' data-catb="1"' : ''}>
    <button data-cat="res" class="${c === 'res' ? 'on' : ''}" aria-pressed="${c === 'res'}">${CAT_ICON.res}<b>บ้านพักอาศัย</b><small>Residential · อินเวอร์เตอร์ + ตู้โซลาร์ติดผนัง</small></button>
    <button data-cat="ci" class="${c === 'ci' ? 'on' : ''}" aria-pressed="${c === 'ci'}">${CAT_ICON.ci}<b>โรงงาน / อาคาร</b><small>C&amp;I · ห้องอินเวอร์เตอร์ MDB + SmartLogger</small></button></div>
    ${c ? '' : '<p class="note catask">เลือกประเภทโครงการก่อน — ใช้กำหนดรูปแบบการวางอินเวอร์เตอร์ (ตอนนี้คิดแบบโรงงาน)</p>'}`; }
function askCat(){ openDlg(`<h3 style="margin-top:0">โครงการนี้เป็นประเภทไหน?</h3>${catHtml()}<p class="note">เปลี่ยนภายหลังได้ที่แท็บ 2 หรือแท็บ 4</p>`); }
document.addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return;
  const v = b.dataset.cat, per = b.closest('[data-catb]') && R?.groups;
  const was = new Map(S.areas.filter(a => a.kind === 'pv').map(a => [a.id, areaRes(a)]));
  if (per){ curRC().cat = v; S.cat ||= v; } else { S.cat = v; for (const k in S.rooms || {}) delete S.rooms[k].cat; }   // แท็บ 2 = ทุกอาคาร   // แท็บ 4 แยกอาคาร = ตั้งเฉพาะอาคารที่เลือก
  // ประเภทอาคารเปลี่ยน → ตั้งค่าการวางแผงตามประเภท (บ้าน: ร่นขอบ 0.2 ม. ไม่มีทางเดิน/ท่อน้ำ, โรงงาน: ค่าตั้งต้นเดิม)
  S.areas.forEach(a => { if (was.has(a.id) && was.get(a.id) !== areaRes(a)) applyCat(a, areaRes(a)); });
  b.closest('dialog')?.close(); compute(); renderForms(); renderRoom();
  toast((per ? 'อาคารนี้: ' : '') + (v === 'res' ? 'บ้านพักอาศัย — อินเวอร์เตอร์ + ตู้โซลาร์ติดผนัง' : 'โรงงาน/อาคาร — ห้องอินเวอร์เตอร์')); });
const isRes = () => S.cat === 'res';
function roomInfoRes(L){
  const c = L.c, rq = L.req;
  return `<dl class="kv">
    <dt>อินเวอร์เตอร์</dt><dd>${esc(L.iv.name)} × ${L.n} (ขนาด ${mm(L.w)}×${mm(L.h)}×${mm(L.d)} มม.) ติดผนัง</dd>
    <dt>ตู้โซลาร์</dt><dd>${L.box.k.replace('x', '×')}×20 ซม. วางข้างอินเวอร์เตอร์ (เบรกเกอร์ AC + กันฟ้าผ่า)</dd>
    <dt>ตู้เมนบ้าน</dt><dd>${L.far ? 'อยู่ไกล → เพิ่มกล่องเบรกเกอร์ 20×30×20 ซม. ที่ตู้เมน' : 'อยู่ใกล้ — ต่อสาย AC เข้าตู้เมนโดยตรง'}</dd>
    <dt>ใช้ผนัง</dt><dd>ยาว ${fmt(L.W,2)} ม. · หน้าผนังว่าง ${fmt(L.D,2)} ม. (เล็กที่สุดตามระยะขั้นต่ำ)${L.auto ? ' · ใส่ขนาดผนังจริงเพื่อตรวจ' : ` · ที่มี ${fmt(L.AW,2)} × ${fmt(L.AD,2)} ม.`}</dd>
    <dt>ความสูง</dt><dd>ระดับใช้งาน ${fmt(L.op,2)} ม. (กึ่งกลางตู้โซลาร์/อินเวอร์เตอร์) · ขอบล่างเครื่อง ${fmt(L.bottom,2)} ม. · ขอบบนอุปกรณ์ ${fmt(Math.max(L.top, L.boxTop),2)} ม. · ผนังต้องโล่งถึง ${fmt(rq.H,2)} ม.
      <br><small>ด้ามเบรกเกอร์สูงไม่เกิน 2.0 ม. (NEC 404.8(A)) · คู่มือผู้ผลิต: ห้ามติดในที่เด็กเอื้อมถึง · ที่ว่างหน้าตู้ ≥ 0.9 ม. (NEC 110.26)</small></dd>
    <dt>ระยะตามคู่มือ</dt><dd>ข้าง ${mm(c.side)} · บน ${mm(c.top)} · ล่าง ${mm(c.bottom)} · หน้า ${mm(c.front)} มม.<br><small>${esc(c.src)}</small></dd>
    <dt>ตำแหน่ง</dt><dd>${L.type === 'out' ? 'ผนังนอกบ้าน — ติดใต้ชายคาหรือทำกันสาด' : 'ในบ้าน / โรงรถ — อากาศถ่ายเทได้'}</dd></dl>`;
}
function roomInfo(L){
  if (L.cat === 'res') return roomInfoRes(L);
  const c = L.c, rq = L.req;
  return `<dl class="kv">
    <dt>อินเวอร์เตอร์</dt><dd>${esc(L.iv.name)} × ${L.n} (ขนาด ${mm(L.w)}×${mm(L.h)}×${mm(L.d)} มม.)</dd>
    <dt>การวาง</dt><dd>${L.mode === 2 ? `2 ด้านหลังชนกัน — ด้าน A ${L.nA} เครื่อง · ด้าน B ${L.nB} เครื่อง · ช่องรางสายไฟ ${mm(L.gap - 2*window.ROOM_SPEC.frameD)} มม.` : `ด้านเดียว ${L.nA} เครื่อง`}</dd>
    <dt>ขนาดห้อง</dt><dd>${fmt(L.W,1)} × ${fmt(L.D,1)} ม. = ${fmt(L.W*L.D,1)} ตร.ม. (เล็กที่สุดตามระยะขั้นต่ำ)${L.auto ? ' · ใส่พื้นที่ว่างจริงเพื่อตรวจว่าวางได้' : ` · พื้นที่ว่างที่มี ${fmt(L.AW,1)} × ${fmt(L.AD,1)} ม. = ${fmt(L.AW*L.AD,1)} ตร.ม.`}</dd>
    <dt>ความสูง</dt><dd>โครง ${fmt(L.frameH,2)} ม. · รั้ว ${window.ROOM_SPEC.fenceH} ม.${L.type === 'out' ? (L.roofT === 'arch' ? ` · หลังคาโค้ง ชายคา ${fmt(L.roofLo,2)} ยอด ${fmt(L.roofHi,2)} ม.` : ` · หลังคา ชิดผนัง ${fmt(L.roofHi,2)} → หน้า ${fmt(L.roofLo,2)} ม. (ลาด ${ROOM.SHED_DEG || 5}°)`) : ''}</dd>
    <dt>ขนาดขั้นต่ำ</dt><dd>ด้านเดียว ${fmt(rq.LS,1)}×${fmt(rq.DS,1)} ม. · 2 ด้าน ${fmt(rq.LD,1)}×${fmt(rq.DD,1)} ม.</dd>
    <dt>ระยะตามคู่มือ</dt><dd>ข้าง ${mm(c.side)} · บน ${mm(c.top)} · ล่าง ${mm(c.bottom)} · หน้า ${mm(c.front)} · หลังชนกัน ${mm(c.b2b)} มม.<br><small>${esc(c.src)}</small></dd>
    <dt>ตู้</dt><dd>MDB ${mm(L.mdb.w)}×${mm(L.mdb.h)}×${mm(L.mdb.d)} มม. (กระแสรวม ≈ ${fmt(L.It)} A) · SmartLogger · ตู้ไฟเซอร์วิส</dd>
    <dt>ห้อง</dt><dd>${L.type === 'out' ? `นอกอาคาร: รั้วเชนลิงก์ + ประตู + หลังคาเมทัลชีท${L.roofT === 'arch' ? 'ทรงโค้ง' : 'เพิงหมาแหงน'} + พื้นคอนกรีต` : 'ในอาคาร: รั้วเชนลิงก์ + ประตู ไม่มีหลังคา'}</dd>
  </dl>${L.fit ? L.msgs.map(m => `<div class="warn">${esc(m)}</div>`).join('') : ''}`;
}
// สรุปผลพื้นที่ห้องอินเวอร์เตอร์ (การ์ดในแท็บ / รายงาน PDF / ข้อความส่งลูกค้าทาง LINE)
const RA_HEAD = {ok:['ok','✅ พื้นที่เพียงพอ'], no:['no','❌ พื้นที่ไม่พอสำหรับห้องอินเวอร์เตอร์'], auto:['auto','ℹ️ ยังไม่ได้ใส่ขนาดพื้นที่จริง — ขนาดขั้นต่ำที่ต้องเตรียม']};
const RA_HEAD_RES = {ok:['ok','✅ ผนังเพียงพอสำหรับอินเวอร์เตอร์ + ตู้โซลาร์'], no:['no','❌ ผนัง/พื้นที่ไม่พอสำหรับติดอินเวอร์เตอร์'], auto:['auto','ℹ️ ยังไม่ได้ใส่ขนาดผนังจริง — ขนาดขั้นต่ำที่ต้องเตรียม']};
const raHead = (A, L) => (L.cat === 'res' ? RA_HEAD_RES : RA_HEAD)[A.status];
const roomWord = L => L.cat === 'res' ? 'จุดติดตั้งอินเวอร์เตอร์ (บ้านพักอาศัย)' : 'ห้องอินเวอร์เตอร์';
function roomSumHtml(A, L, nPh = 0){
  if (!A) return '';
  const [cls, head] = raHead(A, L), li = a => a.map(s => `<li>${esc(s)}</li>`).join('');
  const sub = A.status === 'ok' ? (L.cat === 'res' ? `ใช้ผนัง ${fmt(L.W,2)} ม. หน้าว่าง ${fmt(L.D,2)} ม. จากที่มี ${fmt(A.AW,2)} × ${fmt(A.AD,2)} ม. — ติดครบ ${A.n} เครื่อง + ตู้โซลาร์`
      : `ใช้ ${fmt(L.W,1)} × ${fmt(L.D,1)} ม. จากพื้นที่ ${fmt(A.AW,1)} × ${fmt(A.AD,1)} ม. — วางครบ ${A.n} เครื่อง (${L.mode === 2 ? '2 ด้านหลังชนกัน' : 'ด้านเดียว'})`)
    : A.status === 'no' ? `พื้นที่ที่มี ${fmt(A.AW,1)} × ${fmt(A.AD,1)} ม.${A.AH ? ` สูง ${fmt(A.AH,2)} ม.` : ''} · วางได้ ${A.placed}/${A.n} เครื่อง` : '';
  return `<div class="rsum ${cls}"><h3>${head}</h3>${sub ? `<p class="rsub">${esc(sub)}</p>` : ''}
    ${A.lim.length ? `<h4>ข้อจำกัดของพื้นที่</h4><ul>${li(A.lim)}</ul>` : ''}
    <h4>${A.status === 'no' ? 'ต้องการอย่างน้อย' : 'ขนาดขั้นต่ำตามคู่มือ'}</h4><ul>${li(A.need)}</ul>
    ${A.sol.length ? `<h4>ทางเลือกสำหรับลูกค้า</h4><ol>${A.sol.map(s => `<li><b>${esc(s.t)}</b> — ${esc(s.d)}</li>`).join('')}</ol>` : ''}
    ${A.status === 'no' ? `<p class="note">${esc(A.note)}</p>` : ''}
    <p class="note">คำนวณจากขนาดที่วัดและใส่ไว้ · ระยะตาม ${esc(L.c.src)}${nPh ? ` · ภาพหน้างาน ${nPh} ภาพแนบในรายงาน PDF` : ''}</p>
    <p class="tools wrap rs-act"><button data-rs="copy">คัดลอกสรุป</button>${navigator.share ? '<button data-rs="share">แชร์ (LINE ฯลฯ)</button>' : ''}</p></div>`;
}
function roomSumText(A, L, nPh = 0){
  if (!A) return '';
  const o = [`สรุปพื้นที่${roomWord(L)} — ${S.name || ''}${S.customer ? ' (' + S.customer + ')' : ''}`, raHead(A, L)[1],
    L.cat === 'res' ? `อินเวอร์เตอร์ ${L.iv.name} × ${L.n} + ตู้โซลาร์ ${L.box.k.replace('x', '×')}×20 ซม.${L.far ? ' + กล่องเบรกเกอร์ที่ตู้เมน' : ''} · ${L.type === 'out' ? 'ผนังนอกบ้าน' : 'ในบ้าน/โรงรถ'}`
      : `อินเวอร์เตอร์ ${L.iv.name} × ${L.n} · ${L.type === 'out' ? 'นอกอาคาร (มีหลังคา)' : 'ในอาคาร (ไม่มีหลังคา)'}`];
  if (A.measured) o.push(`พื้นที่ที่มี ${fmt(A.AW,1)} × ${fmt(A.AD,1)} ม.${A.AH ? ` สูง ${fmt(A.AH,2)} ม.` : ''} · วางได้ ${A.placed}/${A.n} เครื่อง`);
  if (A.lim.length) o.push('', 'ข้อจำกัด:', ...A.lim.map(s => '• ' + s));
  o.push('', A.status === 'no' ? 'ต้องการอย่างน้อย:' : 'ขนาดขั้นต่ำ:', ...A.need.map(s => '• ' + s));
  if (A.sol.length) o.push('', 'ทางเลือก:', ...A.sol.map((s, i) => `${i + 1}. ${s.t} — ${s.d}`), '', 'หมายเหตุ: ' + A.note);
  if (nPh) o.push(`ภาพหน้างาน ${nPh} ภาพ (ในรายงาน PDF)`);
  return o.join('\n');
}
document.addEventListener('click', async e => { const b = e.target.closest('[data-rs]'); if (!b || !R?.roomA) return;
  const ph = await loadPhotos(), txt = roomSumText(R.roomA, R.room, Object.keys(ph).length);
  if (b.dataset.rs === 'share'){ try { await navigator.share({title:'สรุปพื้นที่' + roomWord(R.room), text:txt}); } catch(err) {} return; }
  try { await navigator.clipboard.writeText(txt); toast('คัดลอกสรุปแล้ว — วางใน LINE/อีเมลได้เลย'); }
  catch(err){ openDlg(`<h3 style="margin-top:0">สรุป (กดค้างเพื่อคัดลอก)</h3><textarea style="width:100%;height:50vh">${esc(txt)}</textarea><p><button onclick="this.closest('dialog').close()">ปิด</button></p>`); }
});
async function renderRoom(){
  const L = R?.room, rm = curRC(), ph = await loadPhotos();
  const ty = rm.type === 'in' ? 'in' : 'out', gs = R?.groups, res = catOf(gs ? rm : null) === 'res', gi = gs ? gs.findIndex(g => g.a.id === roomSel) : -1;
  $('#roomTitle').textContent = (res ? 'จุดติดตั้งอินเวอร์เตอร์ (บ้านพักอาศัย)' : 'ห้องอินเวอร์เตอร์') + (gs ? ` INV${gi + 1} — ${gs[gi]?.a.name || ''}` : '');
  const bsel = gs ? `<div class="rbld"><span>ห้อง INV แยกตามอาคาร:</span>${gs.map((g, i) => `<button data-rsel="${esc(g.a.id)}" class="bchip${i === gi ? ' on' : ''}">INV${i + 1} ${esc(g.a.name)}<small>${g.sys ? esc(g.sys.iv.name) + ' × ' + g.sys.n : 'ไม่มีเครื่อง'} · ${catOf(RC(g.a.id)) === 'res' ? 'บ้านพัก' : 'โรงงาน'} · ${RC(g.a.id).type === 'in' ? 'ในอาคาร' : 'นอกอาคาร'}</small></button>`).join('')}</div>` : '';
  const nt = $('#roomNote'); nt.dataset.ci ??= nt.innerHTML;
  nt.innerHTML = res ? 'บ้านพักอาศัย: อินเวอร์เตอร์ติดผนัง + ตู้โซลาร์วางข้างกัน (ไม่มีห้อง/รั้ว/MDB/SmartLogger) ระยะว่างรอบเครื่องตาม Installation manual ถ้าจุดติดตั้งไกลจากตู้เมนบ้านให้เลือก "ไกล" เพื่อเพิ่มกล่องเบรกเกอร์ที่ตู้เมน ภาพ 3D ดูได้ในแท็บ 3 (ปุ่ม "ห้อง INV")' : nt.dataset.ci;
  $('#roomHead').innerHTML = `${bsel}${catHtml(gs ? rm : null)}<div class="seg" role="group" aria-label="ตำแหน่งติดตั้งอินเวอร์เตอร์">
      <button data-rtype="out" class="${ty === 'out' ? 'on' : ''}" aria-pressed="${ty === 'out'}"><b>Outdoor · ${res ? 'ผนังนอกบ้าน' : 'นอกอาคาร'}</b><small>${res ? 'ใต้ชายคา / ทำกันสาด' : 'รั้วเชนลิงก์ + หลังคาเมทัลชีท (เพิง / โค้ง)'}</small></button>
      <button data-rtype="in" class="${ty === 'in' ? 'on' : ''}" aria-pressed="${ty === 'in'}"><b>Indoor · ${res ? 'ในบ้าน / โรงรถ' : 'ในอาคาร'}</b><small>${res ? 'ผนังในร่ม อากาศถ่ายเทได้' : 'รั้วเชนลิงก์มีประตู ไม่มีหลังคา'}</small></button></div>
    <div class="grid">
    ${num('room.W', rm.W || 0, res ? 'ความยาวผนังที่ว่าง (ม.) · 0 = ให้แอปเสนอ' : 'ความยาวพื้นที่ว่าง (ม.) · 0 = ให้แอปเสนอ', '0.1', 'min="0"')}
    ${num('room.D', rm.D || 0, res ? 'ระยะว่างหน้าผนัง (ม.) · 0 = ให้แอปเสนอ' : 'ความลึกพื้นที่ว่าง (ม.) · 0 = ให้แอปเสนอ', '0.1', 'min="0"')}
    ${num('room.H', rm.H || 0, res ? 'ความสูงผนังที่ใช้ได้ (ม.) · 0 = ไม่จำกัด' : 'ความสูงที่ใช้ได้ (ม.) · 0 = ไม่จำกัด (ใต้คาน/ชายคา)', '0.1', 'min="0"')}
    ${res ? sel('room.box', rm.box || '30x40', 'ขนาดตู้โซลาร์ (ลึก 20 ซม.)', [['30x40','30 × 40 ซม.'],['40x60','40 × 60 ซม.']])
      + sel('room.far', rm.far || '0', 'ระยะถึงตู้เมนบ้าน', [['0','ใกล้ — ต่อเข้าตู้เมนโดยตรง'],['1','ไกล — เพิ่มกล่อง 20×30×20 ซม. ที่ตู้เมน']])
      + sel('room.hop', rm.hop || '1.6', 'ระดับใช้งาน (กึ่งกลางตู้/เครื่อง จากพื้น)', [['1.5','1.50 ม. — ผนังเตี้ย (ควรล็อกฝาตู้)'],['1.6','1.60 ม. — ผู้ใหญ่สูง 160 ซม. ใช้งานสะดวก (แนะนำ)'],['1.7','1.70 ม. — พ้นมือเด็กมากขึ้น'],['1.8','1.80 ม. — สูงสุดที่ยังใช้งานสะดวก']])
      + sel('room.riser', rm.riser || '1', 'รางวายเวย์แนวตั้ง', [['1','ขึ้นฝ้าข้างตู้โซลาร์ (+15 ซม.)'],['0','ไม่มี — เดินสายออกปลายรางแนวนอน']])
      : ty === 'out' ? sel('room.roof', rm.roof || 'shed', 'ทรงหลังคาห้อง INV', [['shed','เพิงหมาแหงน (ลาดเดียว)'],['arch','ทรงโค้ง (Arch)']]) : ''}</div>
    ${L ? roomSumHtml(R.roomA, L, Object.keys(ph).length) + roomInfo(L) : '<p class="note">ยังไม่มีอินเวอร์เตอร์ — ขีดพื้นที่และออกแบบระบบในแท็บ 1–2 ก่อน</p>'}`;
  const RES_T = {site:['ผนังที่จะติดอินเวอร์เตอร์', 'ถ่ายเต็มผนัง เห็นพื้นด้านหน้าและชายคา (ยืนห่าง 3–4 ม.)'], mdb:['ตู้เมนบ้าน (ตู้ Consumer unit)', 'เปิดฝาตู้ เห็นเมนเบรกเกอร์และช่องว่างในตู้']};
  const S2 = ROOM.SLOTS.map(s => res && RES_T[s.k] ? {...s, t:RES_T[s.k][0], h:RES_T[s.k][1]} : s), req = S2.filter(s => s.req), have = k => !!ph[k];
  const slot = s => `<figure class="ph ${s.req ? 'req' : ''} ${have(s.k) ? 'has' : ''}">
    <button class="thumb" data-ph="${s.k}" data-pa="${have(s.k) ? 'view' : 'pick'}" aria-label="${esc(s.t)}">${have(s.k) ? `<img src="${ph[s.k]}" alt="">` : '<span>+ เพิ่มภาพ</span>'}</button>
    <figcaption><b>${esc(s.t)}</b>${s.req ? ' <em>แนะนำ</em>' : ''}${s.h ? `<small>${esc(s.h)}</small>` : ''}
    ${have(s.k) ? `<span class="pact"><button data-ph="${s.k}" data-pa="pick">เปลี่ยน</button><button class="b-del" data-ph="${s.k}" data-pa="del">ลบ</button></span>` : ''}</figcaption></figure>`;
  const nReq = req.filter(s => have(s.k)).length, nOpt = S2.filter(s => !s.req && have(s.k)).length;
  $('#roomPhotos').innerHTML = `<p class="pcount"><b class="${nReq < req.length ? '' : 'ok'}">ภาพแนะนำ ${nReq}/${req.length}</b> · ภาพเพิ่มเติม ${nOpt}/${S2.length - req.length} · ไม่บังคับ แต่ถ้าอัปโหลดได้จะช่วยออกแบบได้แม่นขึ้น</p>
    <h3>ภาพที่แนะนำ (ถ้ามีได้ควรใส่ 2 ภาพนี้)</h3><div class="phgrid">${req.map(slot).join('')}</div>
    <h3>ภายนอกอาคาร 4 ด้าน (ถ้าถ่ายได้)</h3><div class="phgrid">${S2.filter(s => s.g === 'ext').map(slot).join('')}</div>
    <h3>ภายในอาคาร 4 ด้าน (ถ้าถ่ายได้)</h3><div class="phgrid">${S2.filter(s => s.g === 'int').map(slot).join('')}</div>
    <p class="note">ภาพย่อเหลือด้านยาว 1,600 px และเก็บในเครื่องนี้เท่านั้น (ไม่รวมในไฟล์ .json) · ใช้ประกอบรายงาน PDF</p>`;
  $('#roomPlan').innerHTML = L ? `${ROOM.plan(L)}<div class="legend inline">${legendHtml(roomKeys(L))}</div>${ROOM.elev(L)}` : '<p class="note">ยังไม่มีผัง</p>';
}
document.addEventListener('click', e => { const b = e.target.closest('[data-rtype]'); if (!b) return;
  curRC().type = b.dataset.rtype; compute(); renderRoom(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-rsel]'); if (!b) return;   // เลือกอาคารในแท็บห้อง INV
  roomSel = b.dataset.rsel; compute(); renderRoom(); });
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-pa]'); if (!b) return; const k = b.dataset.ph, act = b.dataset.pa;
  if (act === 'pick'){ photoSlot = k; $('#photoFile').click(); }
  if (act === 'del'){ await ROOM.photos.del(S.id, k); delete photoCache[k]; renderRoom(); toast('ลบภาพแล้ว'); }
  if (act === 'view'){ const s = ROOM.SLOTS.find(x => x.k === k); openDlg(`<h3 style="margin-top:0">${esc(s.t)}</h3><img src="${photoCache[k]}" style="width:100%;border-radius:10px" alt=""><p><button onclick="this.closest('dialog').close()">ปิด</button></p>`); }
});
$('#photoFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f || !photoSlot) return;
  try { const u = await ROOM.shrink(f); await ROOM.photos.put(S.id, photoSlot, u); photoCache[photoSlot] = u; renderRoom(); toast('บันทึกภาพแล้ว'); }
  catch(err){ toast('บันทึกภาพไม่ได้: ' + (err.message || err)); } };

/* ---------- BOQ table & exports ---------- */
// ราคาที่จำไว้ (ใช้กับทุกโครงการในเครื่องนี้): key = bk ของรายการ
const BOOK_LS = 'pws-est-pricebook';
const loadBook = () => { try { return JSON.parse(localStorage.getItem(BOOK_LS) || '{}'); } catch(e) { return {}; } };
let BOOK = loadBook();
const saveBook = () => { try { localStorage.setItem(BOOK_LS, JSON.stringify(BOOK)); } catch(e) {} };
function boqRows(){ const pe = S.priceEdit || {};
  return (R?.boq || []).map(s => { const items = s.items.map(it => { const qty = S.boqEdit[it.k] ?? it.qty, p = pe[it.k] ?? BOOK[it.bk] ?? it.p0;
    return {...it, qty, ed:S.boqEdit[it.k] != null, p, ped:pe[it.k] != null, pbook:pe[it.k] == null && BOOK[it.bk] != null, sum:Math.round(qty*p)}; });
    return {...s, items, sum:items.reduce((a, it) => a + it.sum, 0)}; }); }
function boqTotals(rows){
  const cost = rows.reduce((a, s) => a + s.sum, 0), mk = +S.markup || 0, vat = +S.vat || 0, kwp = R?.kwp || 0;
  const sell = Math.round(cost*(1 + mk/100)), tax = Math.round(sell*vat/100);
  return {cost, mk, sell, vat, tax, grand:sell + tax, perWpCost:kwp ? cost/kwp/1000 : 0, perWp:kwp ? sell/kwp/1000 : 0}; }
function renderBoq(){
  const r = R || {}, rows = boqRows(), T = boqTotals(rows);
  $('#boqhead').innerHTML = r.N ? `<div class="big"><b>${fmt(r.kwp,2)} kWp</b><span>${esc(S.name)} · ${fmt(r.N)} แผง · ${esc(invTxt(r.sys))}</span></div>
    <dl class="kv"><dt>ต้นทุนประมาณ</dt><dd>${fmt(T.cost)} บาท · ${fmt(T.perWpCost,2)} บาท/Wp</dd>
    <dt>ราคาขาย (ก่อน VAT)</dt><dd>${fmt(T.sell)} บาท · <b>${fmt(T.perWp,2)} บาท/Wp</b></dd>
    <dt>รวม VAT ${T.vat}%</dt><dd>${fmt(T.grand)} บาท</dd></dl>` : '<div class="note">ยังไม่มีผลคำนวณ — ขีดพื้นที่ก่อน</div>';
  let i = 0;
  const cls = it => it.ped ? 'ed' : it.pbook ? 'bk' : '';
  $('#boq').innerHTML = rows.length ? `<thead><tr><th>#</th><th>รายการ</th><th class="spc">รายละเอียด / สเปก</th><th>จำนวน</th><th>หน่วย</th><th>ราคา/หน่วย</th><th>รวม (บาท)</th><th class="spc">หมายเหตุ</th></tr></thead><tbody>` +
    rows.map(s => `<tr class="sec"><td colspan="8">${esc(s.t)}</td></tr>` + s.items.map(it => `<tr><td class="n">${++i}</td><td>${esc(it.name)}<small class="sp">${esc([it.spec, it.note].filter(Boolean).join(' · '))}</small></td><td class="spc">${esc(it.spec)}</td>
      <td class="n"><input class="q ${it.ed ? 'ed' : ''}" type="number" step="any" data-k="${esc(it.k)}" value="${it.qty}" aria-label="จำนวน ${esc(it.name)}"></td><td>${esc(it.unit)}</td>
      <td class="n"><input class="q pr ${cls(it)}" type="number" step="any" min="0" data-pk="${esc(it.k)}" value="${it.p}" aria-label="ราคาต่อหน่วย ${esc(it.name)}"></td>
      <td class="n">${fmt(it.sum)}</td><td class="spc">${esc(it.note)}</td></tr>`).join('') +
      `<tr class="sub"><td colspan="6" class="lbl">รวม${esc(s.t.replace(/^\d+\.\s*/, ' '))}</td><td class="n">${fmt(s.sum)}</td><td class="spc"></td></tr>`).join('') +
    `</tbody><tfoot>
      <tr><td colspan="6" class="lbl">รวมต้นทุนทั้งหมด</td><td class="n">${fmt(T.cost)}</td><td class="spc"></td></tr>
      <tr><td colspan="6" class="lbl">กำไรและค่าดำเนินการ <input class="q pct" type="number" step="any" min="0" id="markup" value="${T.mk}" aria-label="กำไร %"> %</td><td class="n">${fmt(T.sell - T.cost)}</td><td class="spc"></td></tr>
      <tr><td colspan="6" class="lbl">ราคาขายก่อน VAT (${fmt(T.perWp,2)} บาท/Wp)</td><td class="n"><b>${fmt(T.sell)}</b></td><td class="spc"></td></tr>
      <tr><td colspan="6" class="lbl">VAT <input class="q pct" type="number" step="any" min="0" id="vat" value="${T.vat}" aria-label="VAT %"> %</td><td class="n">${fmt(T.tax)}</td><td class="spc"></td></tr>
      <tr class="grand"><td colspan="6" class="lbl">ราคารวมทั้งสิ้น</td><td class="n">${fmt(T.grand)}</td><td class="spc"></td></tr></tfoot>` : '';
}
$('#boq').addEventListener('change', e => { const t = e.target, v = parseFloat(t.value);
  if (t.id === 'markup' || t.id === 'vat'){ S[t.id] = isFinite(v) ? v : 0; }
  else if (t.dataset.pk){ S.priceEdit ??= {}; if (isFinite(v)) S.priceEdit[t.dataset.pk] = v; else delete S.priceEdit[t.dataset.pk]; }
  else if (t.dataset.k){ if (isFinite(v)) S.boqEdit[t.dataset.k] = v; else delete S.boqEdit[t.dataset.k]; }
  else return;
  save(); renderBoq(); });
$('#boqReset').onclick = () => { S.boqEdit = {}; S.priceEdit = {}; save(); renderBoq(); toast('คืนจำนวนและราคาเป็นค่าที่คำนวณแล้ว'); };
$('#priceSave').onclick = () => { const rows = boqRows().flatMap(s => s.items).filter(it => it.ped);
  if (!rows.length) return toast('ยังไม่มีราคาที่แก้ในโครงการนี้ (ช่องราคาสีเหลือง)');
  rows.forEach(it => { BOOK[it.bk] = it.p; delete S.priceEdit[it.k]; }); saveBook(); save(); renderBoq();
  toast(`จำราคา ${rows.length} รายการแล้ว — ใช้กับทุกโครงการในเครื่องนี้`); };
$('#priceBook').onclick = () => { const n = Object.keys(BOOK).length;
  openDlg(`<h3>ราคาที่จำไว้ (${n} รายการ)</h3><p class="note">ราคาที่กด "จำราคาที่แก้" จะใช้แทนราคาอ้างอิงในทุกโครงการ (ช่องสีฟ้า) · ราคาอ้างอิงตั้งต้นเป็นราคาตลาดประมาณ ${esc(window.PRICE_DATE)} ไม่รวม VAT</p>
    ${n ? `<table><tbody>${Object.entries(BOOK).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${fmt(v)}</td></tr>`).join('')}</tbody></table>` : ''}
    <p class="tools wrap"><button onclick="this.closest('dialog').close()">ปิด</button>${n ? '<button class="b-del" id="bookClear">ล้างราคาที่จำไว้</button>' : ''}</p>`);
  const b = document.getElementById('bookClear'); if (b) b.onclick = () => { if (!confirm('ล้างราคาที่จำไว้ทั้งหมด แล้วกลับไปใช้ราคาอ้างอิง?')) return; BOOK = {}; saveBook(); $('#dlg').close(); renderBoq(); toast('ล้างราคาที่จำไว้แล้ว'); }; };
// ลายน้ำในทุกไฟล์ที่ส่งออก
const WM = 'Designed by Wasun J.';
window.wmDraw = (g, w, h) => { const fs = Math.max(18, Math.round(Math.max(w, h)/32)); g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  g.font = `700 ${fs}px Sarabun, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = fs/14; g.lineJoin = 'round'; g.fillStyle = 'rgba(255,255,255,.42)'; g.strokeStyle = 'rgba(11,29,58,.32)';
  const nx = 2, ny = Math.max(2, Math.round(h/w*3.2));
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++){ g.save(); g.translate(w*(x + 0.5 + (y % 2 ? 0.12 : -0.12))/nx, h*(y + 0.5)/ny); g.rotate(-25*Math.PI/180); g.strokeText(WM, 0, 0); g.fillText(WM, 0, 0); g.restore(); }
  g.restore(); };
function download(name, blob){ const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
const fname = ext => `${(S.name || 'estimate').replace(/[\\/:*?"<>|]/g, '_')}_${new Date().toLocaleDateString('sv')}.${ext}`;
$('#csv').onclick = () => { const rows = boqRows(); if (!rows.length) return toast('ยังไม่มี BOQ');
  const q = s => `"${String(s).replace(/"/g, '""')}"`; let i = 0;
  const T = boqTotals(rows), lines = [['ลำดับ','รายการ','รายละเอียด/สเปก','จำนวน','หน่วย','ราคา/หน่วย (บาท)','รวม (บาท)','หมายเหตุ'].map(q).join(',')];
  rows.forEach(s => { lines.push(q(s.t)); s.items.forEach(it => { i++; lines.push([i, it.name, it.spec, it.qty, it.unit, it.p, it.sum, it.note].map(q).join(',')); });
    lines.push(['', 'รวม' + s.t.replace(/^\d+\.\s*/, ' '), '', '', '', '', s.sum, ''].map(q).join(',')); });
  [['รวมต้นทุนทั้งหมด', T.cost], [`กำไรและค่าดำเนินการ ${T.mk}%`, T.sell - T.cost], [`ราคาขายก่อน VAT (${T.perWp.toFixed(2)} บาท/Wp)`, T.sell], [`VAT ${T.vat}%`, T.tax], ['ราคารวมทั้งสิ้น', T.grand]]
    .forEach(([a, b]) => lines.push(['', a, '', '', '', '', b, ''].map(q).join(',')));
  lines.push(q(`ราคาอ้างอิงตลาดโดยประมาณ ${window.PRICE_DATE} ไม่รวม VAT — ต้องขอใบเสนอราคาจริงก่อนยื่น`));
  lines.push(q('หมายเหตุ: ' + pvNote()));
  lines.push(q(WM));
  download(fname('csv'), new Blob(['﻿' + lines.join('\r\n')], {type:'text/csv;charset=utf-8'})); };
function summaryJson(){
  const r = R || {}, sys = r.sys;
  return {project:S.name, customer:S.customer, date:new Date().toLocaleDateString('sv'),
    module:getMod(), inverter:sys ? (sys.multi ? r.groups.filter(g => g.sys).map(g => ({building:g.a.name, ...g.sys.iv, qty:g.sys.n, strings:g.sys.st, inv_room:RC(g.a.id).type === 'in' ? 'indoor' : 'outdoor'})) : {...sys.iv, qty:sys.n}) : null,
    system: sys ? {kWp:+r.kwp.toFixed(2), modules:r.N, strings:sys.st, modules_per_string:strTxt(sys), dc_ac:+sys.ratio.toFixed(2), kWh_per_year:Math.round(r.kwh)} : null,
    areas:(r.areas || []).map(L => ({name:L.a.name, mount:MOUNT[L.a.mount].name, area_m2:Math.round(L.m2), tilt:L.a.tilt, facing_deg:Math.round(L.face), modules:L.mods.filter(m => m.on).length,
      polygon_latlng:L.a.pts.map(p => [+p[0].toFixed(7), +p[1].toFixed(7)])})),
    obstacles:S.areas.filter(a => a.kind === 'ex').map(a => ({name:a.name, polygon_latlng:a.pts.map(p => [+p[0].toFixed(7), +p[1].toFixed(7)])})),
    boq:boqRows().map(s => ({section:s.t, subtotal_thb:s.sum, items:s.items.map(it => ({name:it.name, spec:it.spec, qty:it.qty, unit:it.unit, unit_price_thb:it.p, total_thb:it.sum, note:it.note}))})),
    cost_summary:(() => { const T = boqTotals(boqRows()); return {cost_thb:T.cost, markup_pct:T.mk, sell_ex_vat_thb:T.sell, thb_per_wp:+T.perWp.toFixed(2), vat_pct:T.vat, grand_total_thb:T.grand,
      price_basis:`ราคาอ้างอิงตลาดโดยประมาณ ${window.PRICE_DATE} ไม่รวม VAT`}; })(), note:pvNote(), warnings:r.warn};
}
$('#claude').onclick = async () => { const t = 'ช่วยตรวจและประเมินราคาจากข้อมูลประเมินเบื้องต้นนี้ (Solar estimated by Wasun.j):\n' + JSON.stringify(summaryJson(), null, 1);
  try { await navigator.clipboard.writeText(t); toast('คัดลอกแล้ว — วางในแชท Claude ได้เลย'); }
  catch(e){ openDlg(`<h3>คัดลอกข้อความนี้</h3><textarea style="width:100%;height:50vh;font-size:13px">${esc(t)}</textarea><p><button onclick="this.closest('dialog').close()">ปิด</button></p>`); } };

/* ---------- 2D layout image ---------- */
function bboxLL(pad){ const all = S.areas.flatMap(a => a.pts); const P = projOf(all);
  const lat = all.map(p => p[0]), lng = all.map(p => p[1]), dl = pad/P.ky, dg = pad/P.kx;
  return {s:Math.min(...lat)-dl, n:Math.max(...lat)+dl, w:Math.min(...lng)-dg, e:Math.max(...lng)+dg, P}; }
const loadImg = url => new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = url; });
// ประกอบภาพดาวเทียมจาก tile ของ Esri ให้ครอบ bbox พอดี (Web Mercator) → canvas + ฟังก์ชันแปลงพิกัดเป็นพิกเซล
window.satCanvas = async (b, maxPx) => {
  const mx = (lng, z) => (lng + 180)/360*256*2**z, my = (lat, z) => { const s = Math.sin(lat*D2R); return (0.5 - Math.log((1+s)/(1-s))/(4*Math.PI))*256*2**z; };
  let z = 19; while (z > 3 && (mx(b.e, z) - mx(b.w, z) > maxPx || my(b.s, z) - my(b.n, z) > maxPx)) z--;
  const x0 = mx(b.w, z), x1 = mx(b.e, z), y0 = my(b.n, z), y1 = my(b.s, z);
  const cv = document.createElement('canvas'); cv.width = Math.round(x1-x0); cv.height = Math.round(y1-y0);
  const g = cv.getContext('2d'); g.fillStyle = '#e8edf3'; g.fillRect(0, 0, cv.width, cv.height);
  const jobs = [];
  for (let tx = Math.floor(x0/256); tx <= Math.floor(x1/256); tx++) for (let ty = Math.floor(y0/256); ty <= Math.floor(y1/256); ty++)
    jobs.push(loadImg(`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${ty}/${tx}`).then(im => { if (im) g.drawImage(im, tx*256 - x0, ty*256 - y0); }));
  await Promise.all(jobs.slice(0, 400));
  let ok = true; try { g.getImageData(0, 0, 1, 1); } catch(e){ ok = false; }
  return {cv, ok, X:p => mx(p[1], z) - x0, Y:p => my(p[0], z) - y0, mpp:(b.e-b.w)*111320*Math.cos((b.n+b.s)/2*D2R)/cv.width};
};
async function layoutImage(wm){
  if (!S.areas.length) return null;
  // ขยายภาพให้กว้างอย่างน้อย 1600 px เพื่อให้เส้นและคำอธิบายสัญลักษณ์คมชัดเท่ากันทุกขนาดพื้นที่
  const b = bboxLL(15), sat = await satCanvas(b, 1800), k = Math.max(1, 1600/sat.cv.width);
  const ex = {w:Math.round(sat.cv.width*k), h:Math.round(sat.cv.height*k)}, cv = document.createElement('canvas'); cv.width = ex.w; cv.height = ex.h;
  const g = cv.getContext('2d'), X = p => sat.X(p)*k, Y = p => sat.Y(p)*k; sat.mpp /= k;
  g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  if (sat.ok) g.drawImage(sat.cv, 0, 0, ex.w, ex.h); else { g.fillStyle = '#e8edf3'; g.fillRect(0, 0, ex.w, ex.h); }
  const path = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p))); g.closePath(); };
  for (const a of S.areas){ path(a.pts); g.lineWidth = 3; g.strokeStyle = a.kind === 'pv' ? EQ.area.c : EQ.ex.c; g.fillStyle = a.kind === 'pv' ? EQ.area.c + '18' : EQ.ex.c + '66'; g.fill(); g.stroke(); }
  for (const m of R?.mods || []){ if (!m.on) continue; path(m.ll); g.fillStyle = EQ.pv.c + 'e0'; g.fill(); g.lineWidth = 0.8; g.strokeStyle = '#cfe3ff'; g.stroke(); }
  for (const Lr of R?.areas || []) for (const f of featList(Lr)){ const ll = f.pts.map(R.P.ll);
    g.beginPath(); ll.forEach((p, i) => i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p))); if (f.closed) g.closePath();
    g.strokeStyle = f.st[0]; g.lineWidth = f.k === 'walk' ? Math.max(3, 0.4/sat.mpp) : f.st[1]*1.5; g.setLineDash(f.st[2] ? f.st[2].split(' ').map(v => v*2) : []); g.stroke(); g.setLineDash([]); }
  if (wm) wmDraw(g, ex.w, ex.h);
  // แถบล่าง: มาตราส่วน + คำอธิบายสัญลักษณ์ + ชื่อโครงการ
  const keys = legendKeys(), CW = 510, cols = Math.max(1, Math.floor((ex.w - 20)/CW)), lgRows = Math.ceil(keys.length/cols), foot = 124 + lgRows*48;
  const out = document.createElement('canvas'); out.width = ex.w; out.height = ex.h + foot; const o = out.getContext('2d');
  o.drawImage(cv, 0, 0, ex.w, ex.h, 0, 0, ex.w, ex.h);
  const gr = o.createLinearGradient(0, ex.h, ex.w, ex.h + foot); gr.addColorStop(0, '#0b1d3a'); gr.addColorStop(0.6, '#13386e'); gr.addColorStop(1, '#0e6e8c');
  o.fillStyle = gr; o.fillRect(0, ex.h, ex.w, foot); o.fillStyle = '#e9c46a'; o.fillRect(0, ex.h, ex.w, 4);
  const imgs = await Promise.all(keys.map(k => loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(EQ[k].svg))));
  o.font = '600 24px Sarabun, sans-serif'; o.textBaseline = 'middle';
  keys.forEach((k, i) => { const x = 20 + (i % cols)*CW, y = ex.h + 36 + Math.floor(i/cols)*48;
    o.fillStyle = '#ffffff'; o.beginPath(); o.roundRect ? o.roundRect(x, y - 19, 38, 38, 8) : o.rect(x, y - 19, 38, 38); o.fill();
    if (imgs[i]) o.drawImage(imgs[i], x + 3, y - 16, 32, 32); o.fillStyle = '#fff'; o.fillText(EQ[k].name, x + 50, y, CW - 60); });
  o.save(); o.font = '600 20px Sarabun, sans-serif'; o.fillStyle = '#ffe8a3'; o.fillText('หมายเหตุ: ' + pvNote(), 20, ex.h + foot - 70, ex.w - 40); o.restore();
  const mpp = sat.mpp, nice = [5,10,20,50,100,200,500].find(v => v/mpp > ex.w*0.12) || 500, bw = nice/mpp, yb = ex.h + foot - 30;
  o.fillStyle = '#e9c46a'; o.fillRect(20, yb - 4, bw, 8); o.fillStyle = '#fff'; o.fillText(`${nice} ม.`, 30 + bw, yb);
  o.textAlign = 'right'; o.fillText(`${S.name} · ${R?.N ? `${fmt(R.N)} แผง · ${fmt(R.kwp,2)} kWp` : ''} · ภาพ: Esri World Imagery`, ex.w - 20, yb); o.textAlign = 'left';
  o.save(); o.translate(ex.w-40, 50); o.fillStyle = '#fff'; o.strokeStyle = '#000'; o.lineWidth = 2;
  o.beginPath(); o.moveTo(0, -26); o.lineTo(12, 14); o.lineTo(0, 6); o.lineTo(-12, 14); o.closePath(); o.fill(); o.stroke();
  o.fillStyle = '#fff'; o.font = '700 22px sans-serif'; o.textBaseline = 'alphabetic'; o.fillText('N', -8, 38); o.restore();
  try { return out.toDataURL('image/jpeg', 0.9); } catch(e){ return null; }
}
$('#png2d').onclick = async () => { const u = await layoutImage(true); if (!u) return toast('ยังไม่มีพื้นที่'); download(fname('jpg'), await (await fetch(u)).blob()); };

/* ---------- report (print → PDF) ---------- */
// kind 'layout' = ผังติดตั้ง + ห้องอินเวอร์เตอร์ (ไม่มีราคา ส่งลูกค้าได้) · 'boq' = รายการและราคา (ใช้ภายใน)
async function makeReport(kind){ const lay = kind !== 'boq';
  if (!R?.N) return toast('ยังไม่มีผลคำนวณ');
  toast('กำลังสร้างรายงาน…');
  const img2 = lay ? await layoutImage() : null, img3 = lay && window.V3 ? await V3.snap(R, S) : null, ph = lay ? await loadPhotos() : {};
  const RMr = R.room, phs = window.ROOM ? ROOM.SLOTS.filter(s => ph[s.k]) : [];
  const oneRoom = (rm, ra, ttl) => `<h2 class="pg">${ttl || roomWord(rm)}</h2><div class="rp-room">${roomSumHtml(ra, rm, phs.length)}${roomInfo(rm)}</div>
    <div class="rp-svg">${ROOM.plan(rm, 700)}</div><div class="rp-legend">${legendHtml(roomKeys(rm))}</div><div class="rp-svg">${ROOM.elev(rm, 700)}</div>`;
  const roomHtml = lay && RMr ? `${R.groups ? R.groups.map((g, i) => g.room ? oneRoom(g.room, g.roomA, `${roomWord(g.room)} INV${i + 1} — ${esc(g.a.name)} (${RC(g.a.id).type === 'in' ? 'ในอาคาร' : 'นอกอาคาร'})`) : '').join('') : oneRoom(RMr, R.roomA)}
    ${phs.length ? `<h2 class="pg">ภาพหน้างาน</h2><div class="rp-photos">${phs.map(s => `<figure><img src="${ph[s.k]}" alt=""><figcaption>${esc(s.t)}</figcaption></figure>`).join('')}</div>` : ''}` : '';
  const r = R, sys = r.sys, mod = getMod(), rows = boqRows(); let i = 0;
  const c = S.areas.flatMap(a => a.pts), lat = c.reduce((s,p) => s+p[0], 0)/c.length, lng = c.reduce((s,p) => s+p[1], 0)/c.length;
  const T0 = lay ? null : boqTotals(rows);
  $('#print').innerHTML = `<div class="rp-wm" aria-hidden="true">${`<span>${WM}</span>`.repeat(3)}</div><div class="rp-cover"><div class="rp-brand">SOLAR ESTIMATED BY WASUN.J</div>
      <h1>${lay ? 'ผังติดตั้งแผงโซลาร์และห้องอินเวอร์เตอร์' : 'รายการอุปกรณ์และราคา (BOQ)'}</h1><div class="rp-proj">${esc(S.name)}</div>
      <div class="rp-meta">${S.customer ? esc(S.customer) + ' · ' : ''}วันที่ ${new Date().toLocaleDateString('th-TH', {dateStyle:'long'})} · พิกัด ${lat.toFixed(6)}, ${lng.toFixed(6)}</div>${lay ? '' : '<div class="rp-int">เอกสารภายใน — มีต้นทุนและกำไร ห้ามส่งลูกค้า</div>'}</div>
    <div class="rp-kpi${lay ? ' k4' : ''}">
      <div><b>${fmt(r.kwp,2)}</b><span>kWp กำลังติดตั้ง</span></div>
      <div><b>${fmt(r.N)}</b><span>แผง × ${mod.wp} W</span></div>
      <div><b>${sys.n}</b><span>${esc(sys.multi ? `อินเวอร์เตอร์ (${sys.list.length} อาคาร)` : sys.iv.name)}</span></div>
      <div><b>${fmt(r.kwh/1000,1)}</b><span>MWh/ปี โดยประมาณ</span></div>
      ${lay ? '' : `<div class="gold"><b>${fmt(T0.grand/1e6,2)}</b><span>ล้านบาท รวม VAT</span></div>`}</div>
    <p style="border:1.5px solid #d97706;background:#fff7e0;color:#7c2d12;border-radius:6px;padding:6px 10px;font-size:12px;font-weight:700;margin:8px 0">หมายเหตุ: ${esc(pvNote())}</p>
    <h2>สรุประบบ</h2><table class="rp-sum"><tbody>
    <tr><th>กำลังติดตั้ง</th><td>${fmt(r.kwp,2)} kWp (${fmt(r.N)} แผง × ${mod.wp} W, ${esc(mod.name)})</td></tr>
    <tr><th>อินเวอร์เตอร์</th><td>${esc(sys.iv.brand)} ${esc(invTxt(sys))} เครื่อง (${fmt(acKw(sys))} kW AC, DC/AC ${fmt(sys.ratio,2)})${sys.multi ? ' · ห้อง INV แยกตามอาคาร' : ''}</td></tr>
    <tr><th>การต่อสตริง</th><td>${sys.st} สตริง × ${strTxt(sys)} แผง · Voc(${S.cfg.tmin}°C) ${fmt(sys.s*sys.vocC)} V · Vmp(${S.cfg.tcell}°C) ${fmt(sys.sLo*sys.vmpH)} V</td></tr>
    <tr><th>พลังงานโดยประมาณ</th><td>${fmt(r.kwh)} kWh/ปี (${fmt(S.cfg.yield)} kWh/kWp/ปี ปรับตามทิศ)</td></tr>
    ${r.areas.map(L => `<tr><th>${esc(L.a.name)}</th><td>${esc(MOUNT[L.a.mount].name)} · ${fmtArea(L.m2)} · ${L.mods.filter(m => m.on).length} แผง · เอียง ${L.a.tilt}° หันทิศ${dirName(L.face)} (${fmt(L.face)}°)</td></tr>`).join('')}
    </tbody></table>${bldTable(r, true)}${r.warn.map(w => `<p class="rp-warn">⚠ ${esc(w)}</p>`).join('')}
    ${lay ? `<h2>ผลการผลิตไฟฟ้าโดยประมาณ</h2>${prodHtml(r.kwh, r.kwp, true)}` : ''}
    ${img2 ? `<h2>ผังวางแผงบนภาพดาวเทียม</h2><img src="${img2}" alt="ผังวางแผง">` : ''}
    ${img3 ? `<h2 class="pg">ภาพจำลอง 3 มิติ</h2><img src="${img3}" alt="ภาพ 3 มิติ"><h3 class="rp-lgh">คำอธิบายสัญลักษณ์</h3><div class="rp-legend big">${legendHtml(legendKeys(RMr ? roomKeys(RMr).filter(k => k !== 'clr') : ['inv','mdb']))}</div>` : ''}
    ${roomHtml}
    ${lay ? '' : `<h2>รายการอุปกรณ์และราคาประมาณการ (BOQ)</h2><table class="rp-boq"><thead><tr><th>#</th><th>รายการ</th><th>รายละเอียด</th><th>จำนวน</th><th>หน่วย</th><th>ราคา/หน่วย</th><th>รวม (บาท)</th></tr></thead><tbody>
    ${rows.map(s => `<tr class="sec"><th colspan="7">${esc(s.t)}</th></tr>` + s.items.map(it => `<tr><td>${++i}</td><td>${esc(it.name)}</td><td>${esc(it.spec)}${it.note ? ' · ' + esc(it.note) : ''}</td><td style="text-align:right">${fmt(it.qty, it.qty % 1 ? 1 : 0)}</td><td>${esc(it.unit)}</td><td style="text-align:right">${fmt(it.p)}</td><td style="text-align:right">${fmt(it.sum)}</td></tr>`).join('')
      + `<tr><td colspan="6" style="text-align:right">รวม${esc(s.t.replace(/^\d+\.\s*/, ' '))}</td><td style="text-align:right"><b>${fmt(s.sum)}</b></td></tr>`).join('')}
    </tbody><tfoot>${(() => { const T = boqTotals(rows); return [['รวมต้นทุนทั้งหมด', T.cost], [`กำไรและค่าดำเนินการ ${T.mk}%`, T.sell - T.cost], [`ราคาขายก่อน VAT (${fmt(T.perWp,2)} บาท/Wp)`, T.sell], [`VAT ${T.vat}%`, T.tax], ['ราคารวมทั้งสิ้น', T.grand]]
      .map(([a, b], j, arr) => `<tr${j === arr.length - 1 ? ' class="grand"' : ''}><th colspan="6" style="text-align:right">${a}</th><th style="text-align:right">${fmt(b)}</th></tr>`).join(''); })()}</tfoot></table>
    <p style="font-size:10px;color:#666">ราคาเป็นราคาตลาดโดยประมาณ ${esc(window.PRICE_DATE)} ไม่รวม VAT ใช้ประเมินงบเบื้องต้น ต้องขอใบเสนอราคาจากผู้จำหน่ายก่อนเสนอราคาจริง</p>`}
    <p style="font-size:10px;color:#666">เอกสารประเมินเบื้องต้นจากภาพดาวเทียม ระยะอาจคลาดเคลื่อน 0.5–2 ม. ต้องสำรวจหน้างาน ตรวจโครงสร้าง และออกแบบยืนยัน (PVsyst/แบบไฟฟ้า) ก่อนเสนอราคาจริง</p>
    <p style="font-size:11px;color:#7c2d12;font-weight:700">หมายเหตุ: ${esc(pvNote())}</p>
    <div class="rp-foot">Solar estimated by Wasun.j</div>`;
  // ชื่อหน้าเว็บ = ชื่อไฟล์ PDF ที่ระบบตั้งให้
  const old = 'Solar estimated by Wasun.j'; document.title = `${lay ? 'ผังติดตั้ง' : 'BOQ-ภายใน'}_${fname('')}`.replace(/\.$/, '');
  addEventListener('afterprint', () => setTimeout(() => { document.title = old; }, 3000), {once:true});
  setTimeout(() => window.print(), 300);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-rep]'); if (b) makeReport(b.dataset.rep); });

/* ---------- projects ---------- */
function openDlg(html){ $('#dlgBody').innerHTML = html; $('#dlg').showModal(); }
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') $('#dlg').close(); });
$('#btnProj').onclick = () => {
  const all = Object.values(loadAll()).sort((a, b) => (b.updated || 0) - (a.updated || 0));
  openDlg(`<h3 style="margin-top:0">โครงการนี้</h3><div class="grid">
    <label class="f full">ชื่อโครงการ<input data-p="proj.name" value="${esc(S.name)}"></label>
    <label class="f full">ลูกค้า / สถานที่<input data-p="proj.customer" value="${esc(S.customer)}"></label></div>
    <div class="tools wrap"><button id="pNew" class="b-ok">+ โครงการใหม่</button><button id="pExp">ส่งออกไฟล์ (.json)</button><button id="pImp">นำเข้าไฟล์</button></div>
    <h3>โครงการที่บันทึกไว้ในเครื่องนี้</h3><div class="plist">${all.map(p => `<button class="p" data-open="${esc(p.id)}"><span>${esc(p.name)}${p.id === S.id ? ' (เปิดอยู่)' : ''}<br><small>${esc(p.customer || '')} · ${(p.areas || []).length} พื้นที่</small></span><small>${p.updated ? new Date(p.updated).toLocaleDateString('th-TH') : ''}</small></button>`).join('') || '<p class="note">ยังไม่มี</p>'}</div>
    ${all.length > 1 ? `<p><button class="b-del" id="pDel">ลบโครงการที่เปิดอยู่</button></p>` : ''}
    <p><button onclick="this.closest('dialog').close()">ปิด</button></p>`);
  $('#pNew').onclick = () => { S = newProject(); S.center = [map.getCenter().lat, map.getCenter().lng]; S.zoom = map.getZoom(); selId = null; save(); $('#dlg').close(); compute(); renderForms(); toast('สร้างโครงการใหม่แล้ว'); };
  $('#pExp').onclick = () => download(fname('json'), new Blob([JSON.stringify({designBy:WM, ...S, designBy:WM}, null, 1)], {type:'application/json'}));
  $('#pImp').onclick = () => $('#importFile').click();
  $('#pDel') && ($('#pDel').onclick = () => { if ($('#pDel').dataset.sure !== '1'){ $('#pDel').dataset.sure = '1'; $('#pDel').textContent = 'กดอีกครั้งเพื่อยืนยันการลบ'; return; }
    const all2 = loadAll(); delete all2[S.id]; saveAll(all2); const nx = Object.values(all2)[0]; openProject(nx || newProject()); $('#dlg').close(); toast('ลบแล้ว'); });
  document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { const p = loadAll()[b.dataset.open]; if (p){ openProject(p); $('#dlg').close(); } });
};
function openProject(p){ S = Object.assign(newProject(), p, {cfg:{...DEF_CFG, ...p.cfg}}); selId = null; photoPid = null; map.setView(S.center, S.zoom); save(); compute(); renderForms();
  if (S.areas.length) setTimeout(() => map.fitBounds(L.polygon(S.areas.flatMap(a => a.pts)).getBounds(), {padding:[40,40], maxZoom:20}), 50); }
$('#importFile').onchange = async e => { const f = e.target.files[0]; if (!f) return;
  try { const p = JSON.parse(await f.text()); if (!Array.isArray(p.areas)) throw 0; p.id = p.id || uid(); openProject(p); $('#dlg').open && $('#dlg').close(); toast('นำเข้าแล้ว'); }
  catch(err){ toast('ไฟล์ไม่ถูกต้อง'); } e.target.value = ''; };

/* ---------- tabs ---------- */
let tab = 'map';
function setTab(t){ tab = t; document.body.dataset.tab = t; document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  if (t === 'map' || t === 'design') setTimeout(() => map.invalidateSize(), 30);
  if (t === 'd3') window.V3 && V3.show(R, S);
  if (t === 'boq') renderBoq();
  if (t === 'room') renderRoom(); }
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => setTab(b.dataset.t));

function compute(){ R = calc(); drawAreas(); drawMods(); drawPin(); drawLegend(); renderResults(); if (tab === 'boq') renderBoq(); if (tab === 'room') renderRoom(); if (tab === 'd3' && window.V3) V3.show(R, S); save(); }
window.PWS = {get R(){ return R; }, get S(){ return S; }, compute, map};

updateEarth(); compute(); renderForms();
if (S.areas.length) map.fitBounds(L.polygon(S.areas.flatMap(a => a.pts)).getBounds(), {padding:[40,40], maxZoom:20});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- เลขเวอร์ชัน + ปุ่มโหลดใหม่ (มือถือค้าง / เน็ตหลุด / ยังเห็นเวอร์ชันเก่า) ---------- */
const APP_VER = '1.15.0';   // ให้ตรงกับ C ใน sw.js
$('#ver').textContent = 'v' + APP_VER;
const APP_FILES = ['./', './index.html', './style.css', './app.js', './data.js', './room.js', './view3d.js', './manifest.json', './sw.js'];
const reloadApp = async () => {
  const btn = $('#btnRefresh'); btn.classList.add('spin');
  clearTimeout(saveT); const all = loadAll(); S.updated = Date.now(); all[S.id] = S; saveAll(all);   // บันทึกโครงการทันที
  try { localStorage.setItem(LS+'-last', S.id); } catch(e) {}
  if (!navigator.onLine){ toast('ไม่มีอินเทอร์เน็ต — บันทึกโครงการไว้ในเครื่องแล้ว · เปิดจากที่เก็บในเครื่อง'); setTimeout(() => location.reload(), 900); return; }
  toast('บันทึกโครงการแล้ว — กำลังโหลดเวอร์ชันล่าสุด…');
  // กันค้าง: ทุกขั้นมีเวลาจำกัด และไม่ว่าเกิดอะไรขึ้น ภายใน 6 วินาทีต้องเปิดหน้าใหม่ (Safari บางรุ่นค้างที่ service worker)
  let gone = false; const go = (ms = 1200) => { if (gone) return; gone = true; setTimeout(() => location.replace(location.pathname + '?r=' + Date.now()), ms); };
  const hard = setTimeout(() => go(0), 6000), tmo = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
  let latest = '';
  try { const t = await tmo(fetch('sw.js?v=' + Date.now(), {cache:'no-store'}).then(r => r.text()), 3000); latest = ((t || '').match(/pws-estimate-([\d.]+)/) || [])[1] || ''; } catch(e) {}
  try { await tmo(Promise.all(APP_FILES.map(f => fetch(f, {cache:'reload'}).catch(() => {}))), 3000); } catch(e) {}   // ล้าง HTTP cache ของไฟล์แอป
  try { if (navigator.serviceWorker) await tmo(navigator.serviceWorker.getRegistration().then(rg => rg?.update()), 1500); } catch(e) {}
  try { if (window.caches) await tmo(caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k)))), 1500); } catch(e) {}
  clearTimeout(hard);
  if (latest && latest !== APP_VER) toast(`พบเวอร์ชันใหม่ v${latest} — กำลังเปิดใหม่…`);
  else if (latest) toast(`เป็นเวอร์ชันล่าสุดแล้ว (v${latest}) — โหลดหน้าใหม่…`);
  go(latest ? 1400 : 700);
};
const isDraft = () => !S.name || S.name === 'โครงการใหม่';
$('#btnRefresh').onclick = () => refreshDlg();
function refreshDlg(){
  const d = isDraft(), n = S.areas.filter(a => a.kind === 'pv').length;
  const sub = d ? `ล้างอาคาร ${n} หลัง สิ่งกีดขวาง และจุด INV ของงานร่างนี้` : `โครงการ "${esc(S.name)}" ตั้งชื่อแล้ว เก็บไว้ไม่ล้าง — เปิดงานร่างใหม่ว่าง ๆ ให้แทน`;
  openDlg(`<h3 style="margin-top:0">โหลดใหม่</h3><div class="rfx"><button id="rfClear" class="b-ex">🧹 ล้างแล้วเริ่มขีดใหม่<small>${sub}</small></button><button id="rfKeep">↻ โหลดแอปใหม่ (เก็บงานไว้)<small>ใช้เมื่อแอปค้าง เน็ตหลุด หรืออยากได้เวอร์ชันล่าสุด — ข้อมูลไม่หาย</small></button></div><p class="note">มั่นใจพื้นที่แล้ว → กด "โครงการ" ตั้งชื่อ เพื่อเก็บเป็นงานจริง</p><p><button onclick="this.closest('dialog').close()">ปิด</button></p>`);
  $('#rfKeep').onclick = () => { $('#dlg').close(); reloadApp(); };
  $('#rfClear').onclick = () => { $('#dlg').close(); clearDraft(); reloadApp(); };
}
function clearDraft(){ hist.length = 0; selId = null;
  if (isDraft()){ S.areas = []; S.room = {type:'out', W:0, D:0}; delete S.rooms; delete S.cat; delete S.mdb; delete S.ctPin; delete S.mdbs; S.cfg.mdbN = 1; }
  else { const c = map.getCenter(); S = newProject(); S.center = [c.lat, c.lng]; S.zoom = map.getZoom(); } }
}
