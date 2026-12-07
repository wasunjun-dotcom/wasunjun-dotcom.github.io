// ห้องอินเวอร์เตอร์: คำนวณผังจากขนาดพื้นที่หน้างาน + ระยะว่างตาม Installation manual, วาดผัง/รูปด้าน (SVG), เก็บภาพหน้างาน (IndexedDB)
// แนวคิด: โครงเหล็กรางน้ำ C แขวนอินเวอร์เตอร์ (2 รางต่อด้าน) + ตู้ MDB 1 ตู้ + ตู้ SmartLogger + ตู้ไฟเซอร์วิส
//  - ด้านเดียววางไม่พอ → แขวน 2 ด้านหลังชนกัน ตรงกลางเป็นช่องรางสายไฟ (≥ 400 มม. และ ≥ ระยะหลังชนกันตามคู่มือ)
//  - ในอาคาร: รั้วเชนลิงก์ + ประตู ไม่มีหลังคา / นอกอาคาร: + หลังคาเมทัลชีทเพิงหมาแหงน + พื้นคอนกรีต
// พิกัดผัง: x = ตามแนวยาวโครง (กว้าง W), y = จากรั้วด้านประตู (y = 0) เข้าไปด้านใน (ลึก D) หน่วยเมตร
window.ROOM = (() => {
  const Q = () => window.ROOM_SPEC, r2 = v => Math.ceil(v*10 - 1e-6)/10;

  function layout(sys, rm = {}){
    if (!sys) return null;
    const q = Q(), iv = sys.iv, n = sys.n;
    const [w, h, d] = window.INV_DIM[iv.id] || window.INV_DIM.custom;
    const c = window.INV_CLR[iv.brand] || window.INV_CLR[''];
    const It = iv.ac*1000/(iv.ph === 3 ? Math.sqrt(3)*400 : 230)*n;
    const ms = window.MDB_SIZE.find(x => It <= x[0]) || window.MDB_SIZE.at(-1), mdb = {w:ms[1], h:ms[2], d:ms[3]};
    const gap = Math.max(c.b2b, q.tray + 2*q.frameD);           // ระยะหลังเครื่องถึงหลังเครื่อง (รวมโครง 2 ฝั่ง + ช่องราง)
    const pitch = w + c.side, need = k => k ? c.side + k*pitch : 0, cab = 2*q.cabSlot;
    const x0 = q.margin + mdb.w + q.mdbGap;                        // จุดเริ่มโครง
    const nB2 = Math.floor(n/2), nA2 = n - nB2;
    const req = {
      LS: r2(x0 + cab + need(n) + q.margin),
      DS: r2(Math.max(q.margin + q.frameD + d + c.front, q.margin + mdb.d + c.front)),
      LD: r2(x0 + Math.max(cab + need(nA2), need(nB2)) + q.endPass),
      DD: r2(c.front + d + gap + d + c.front)};
    const type = rm.type === 'in' ? 'in' : 'out', msgs = [];
    // พื้นที่ว่างที่มี (AW×AD) ≠ ขนาดห้อง: ห้องทำเล็กที่สุดตามระยะขั้นต่ำ แล้ววางไว้มุมหนึ่งของพื้นที่ว่าง
    const AW = +rm.W || 0, AD = +rm.D || 0, auto = !(AW > 0 && AD > 0);
    const opts = [{mode:1, W:req.LS, D:req.DS, nA:n, nB:0}, {mode:2, W:req.LD, D:req.DD, nA:nA2, nB:nB2}]
      .filter(o => auto || (o.W <= AW + 1e-6 && o.D <= AD + 1e-6)).sort((a, b) => a.W*a.D - b.W*b.D);
    let W = AW, D = AD, mode, nA, nB, fit = true;
    if (opts.length){ ({mode, W, D, nA, nB} = opts[0]);
      if (!auto && mode === 2) msgs.push(`ความยาว ${AW} ม. แขวนด้านเดียวไม่พอ (ต้องการ ${req.LS} ม.) → แขวน 2 ด้านหลังชนกัน`); }
    else {
      const capS = Math.max(0, Math.floor((W - x0 - cab - q.margin - c.side)/pitch));
      const capA = Math.max(0, Math.floor((W - x0 - cab - q.endPass - c.side)/pitch)), capB = Math.max(0, Math.floor((W - x0 - q.endPass - c.side)/pitch));
      if (D >= req.DD && capA + capB >= n){ mode = 2; nB = Math.min(capB, nB2); nA = n - nB; if (nA > capA){ nA = capA; nB = n - nA; } }
      else { fit = false;
        if (D >= req.DD){ mode = 2; nA = capA; nB = Math.min(capB, n - capA); }
        else if (D >= req.DS){ mode = 1; nA = Math.min(capS, n); nB = 0; }
        else { mode = 1; nA = 0; nB = 0; }
        msgs.push(`พื้นที่ ${W}×${D} ม. วางได้ ${nA + nB} จาก ${n} เครื่อง — ต้องการอย่างน้อย ${req.LS}×${req.DS} ม. (ด้านเดียว) หรือ ${req.LD}×${req.DD} ม. (2 ด้านหลังชนกัน)`);
        if (D < req.DS) msgs.push(`ความลึก ${D} ม. น้อยกว่าที่ต้องการ ${req.DS} ม. (โครง + เครื่องลึก ${d} ม. + ทางเดินหน้าเครื่อง ${c.front} ม.)`); }
    }
    // ตำแหน่งในผัง
    const P = {inv:[], cab:[], clr:[], frame:[], tray:null, mdb:null, door:null}, fEnd = W - (mode === 2 ? q.endPass : q.margin);
    let yA, yB = null;                                             // yA = หน้าเครื่องด้าน A (หันเข้าหา y = 0)
    if (mode === 1){ yA = D - q.margin - q.frameD - d; P.frame.push([x0, D - q.margin - q.frameD, fEnd - x0, q.frameD]);
      P.mdb = [q.margin, D - q.margin - mdb.d, mdb.w, mdb.d]; P.tray = [x0, D - q.margin - q.frameD, fEnd - x0, q.frameD, 'top']; }
    else { const ex = Math.max(0, D - req.DD)/2; yA = c.front + ex; yB = yA + d + gap + d;     // yB = หน้าเครื่องด้าน B (หันเข้าหา y = D)
      P.frame.push([x0, yA + d, fEnd - x0, q.frameD], [x0, yA + d + gap - q.frameD, fEnd - x0, q.frameD]);
      P.tray = [x0 - 0.3, yA + d + q.frameD, fEnd - x0 + 0.3, gap - 2*q.frameD, 'mid']; P.mdb = [q.margin, yA, mdb.w, mdb.d]; }
    const [lw, lh, ld] = q.logger, [sw, sh, sd] = q.svc, yCab = mode === 1 ? yA + d - ld : yA + d - ld;
    P.cab.push({k:'logger', x:x0 + (q.cabSlot - lw)/2, y:yCab, w:lw, h:lh, d:ld}, {k:'svc', x:x0 + q.cabSlot + (q.cabSlot - sw)/2, y:yA + d - sd, w:sw, h:sh, d:sd});
    let xs = x0 + cab + c.side;
    for (let i = 0; i < nA; i++){ P.inv.push({face:'A', i:i + 1, x:xs + i*pitch, y:yA, w, d}); }
    for (let i = 0; i < nB; i++){ P.inv.push({face:'B', i:nA + i + 1, x:x0 + c.side + i*pitch, y:yB - d, w, d}); }
    if (nA) P.clr.push([x0 + cab, yA - c.front, need(nA), c.front]);
    if (nB) P.clr.push([x0, yB, need(nB), c.front]);
    P.door = [W - q.door - 0.25, q.door];
    // ความสูงต่ำสุด: โครงสูงพอสำหรับเครื่อง + รางบนโครง + ตู้ SmartLogger/เซอร์วิส (ติดที่ 1.2 ม.)
    // หลังคา: ด้านต่ำ ≥ เหนือเครื่องตามคู่มือ, ≥ โครง + 0.2, ≥ 2.4 ม. (ลอดประตูได้) · ลาด 0.4 ม.
    const bottom = Math.max(c.bottom, 0.5), top = bottom + h;
    const frameH = r2(Math.max(top + 0.25, 1.2 + Math.max(lh, sh) + 0.15, mdb.h));
    const roofLo = r2(Math.max(2.4, frameH + 0.2, top + c.top)), roofHi = r2(roofLo + 0.4);
    // ปริมาณงาน
    const fLen = Math.max(0, fEnd - x0), lines = mode, posts = (Math.ceil(fLen/q.postEvery) + 1)*lines;
    const cch = posts*frameH + q.railsPerFace*lines*fLen + (mode === 2 ? (Math.ceil(fLen/q.postEvery) + 1)*2*gap : 0);
    const qty = {cch, bases:posts, trayM:fLen + (mode === 2 ? 0.3 : 0) + 2.5, fence:Math.max(0, 2*(W + D) - q.door),
      roof:type === 'out' ? (W + 2*q.roofOver)*(D + 2*q.roofOver) : 0, slab:type === 'out' ? W*D : 0, frameLen:fLen, posts};
    return {iv, n, w, h, d, c, mdb, gap, mode, W:r2(W), D:r2(D), auto, type, nA, nB, fit, req, msgs, P, yA, yB, x0, fEnd, bottom, top, qty, It,
      frameH, roofLo, roofHi, AW:auto ? r2(W) : AW, AD:auto ? r2(D) : AD};
  }

  /* ---------- ภาพผัง (มุมบน) ---------- */
  const EQ = () => window.EQUIP, T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.fs || 11}" fill="${o.c || '#16202c'}" text-anchor="${o.a || 'middle'}" ${o.w ? `font-weight="${o.w}"` : ''} ${o.r ? `transform="rotate(${o.r} ${x} ${y})"` : ''}>${s}</text>`;
  const f2 = v => (+v).toFixed(2).replace(/\.?0+$/, '');
  function dimH(x1, x2, y, label, up = true){ const t = up ? -4 : 13;
    return `<path d="M${x1} ${y}H${x2}M${x1} ${y-4}v8M${x2} ${y-4}v8" stroke="#13386e" stroke-width="1"/>${T((x1+x2)/2, y + t, label, {fs:11, c:'#13386e', w:600})}`; }
  function dimV(x, y1, y2, label){ return `<path d="M${x} ${y1}V${y2}M${x-4} ${y1}h8M${x-4} ${y2}h8" stroke="#13386e" stroke-width="1"/>${T(x - 5, (y1+y2)/2, label, {fs:11, c:'#13386e', w:600, r:-90})}`; }
  let sid = 0;   // id ของ pattern ต้องไม่ซ้ำ (ภาพเดียวกันอาจอยู่ทั้งในแท็บและในรายงาน)
  function plan(L, px = 640){
    if (!L) return '';
    const AW = Math.max(L.AW, L.W), AD = Math.max(L.AD, L.D), big = AW > L.W + 0.05 || AD > L.D + 0.05;
    const u = ++sid, E = EQ(), pad = 46, s = Math.min((px - 2*pad)/AW, 420/AD), Wp = AW*s + 2*pad, Hp = AD*s + 2*pad + 18;
    const X = x => pad + x*s, Y = y => pad + (AD - y)*s;            // y = 0 (ด้านประตู) อยู่ล่างภาพ, ห้องอยู่มุมซ้ายล่างของพื้นที่ว่าง
    const R = (r, fill, stroke, extra = '') => `<rect x="${X(r[0])}" y="${Y(r[1] + r[3])}" width="${r[2]*s}" height="${r[3]*s}" fill="${fill}" stroke="${stroke}" ${extra}/>`;
    let g = `<defs><pattern id="cl${u}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0l8 8M8 0L0 8" stroke="${E.fence.c}" stroke-width=".6"/></pattern>
      <pattern id="ht${u}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v6" stroke="${E.clr.c}" stroke-width="1" stroke-opacity=".5"/></pattern></defs>`;
    g += `<rect x="0" y="0" width="${Wp}" height="${Hp}" fill="#fff"/>`;
    if (big){ g += `<rect x="${X(0)}" y="${Y(AD)}" width="${AW*s}" height="${AD*s}" fill="#e5e9ef" stroke="#9aa6b2" stroke-dasharray="8 5"/>`;
      g += T(X(AW) - 6, Y(AD) + 16, `พื้นที่ว่างที่มี ${f2(AW)}×${f2(AD)} ม. = ${f2(AW*AD)} ตร.ม. · ใช้จริง ${f2(L.W)}×${f2(L.D)} ม. = ${f2(L.W*L.D)} ตร.ม.`, {fs:10.5, c:'#55606e', a:'end', w:600}); }
    g += `<rect x="${X(0)}" y="${Y(L.D)}" width="${L.W*s}" height="${L.D*s}" fill="#fff"/>`;
    if (L.type === 'out'){ const o = Q().roofOver; g += `<rect x="${X(-o)}" y="${Y(L.D + o)}" width="${(L.W + 2*o)*s}" height="${(L.D + 2*o)*s}" fill="${E.roof.c2}" fill-opacity=".45" stroke="${E.roof.c}" stroke-dasharray="6 4"/>`; }
    // รั้ว (เว้นช่องประตู)
    const [dx, dw] = L.P.door, fw = 5;
    g += `<path d="M${X(dx)} ${Y(0)}H${X(0)}V${Y(L.D)}H${X(L.W)}V${Y(0)}H${X(dx + dw)}" fill="none" stroke="url(#cl${u})" stroke-width="${fw}"/>`;
    g += `<path d="M${X(dx)} ${Y(0)}H${X(0)}V${Y(L.D)}H${X(L.W)}V${Y(0)}H${X(dx + dw)}" fill="none" stroke="${E.fence.c}" stroke-width="1"/>`;
    g += `<path d="M${X(dx + dw)} ${Y(0)}L${X(dx + dw)} ${Y(dw)}M${X(dx + dw)} ${Y(dw)}A${dw*s} ${dw*s} 0 0 0 ${X(dx)} ${Y(0)}" fill="none" stroke="${E.fence.c}" stroke-dasharray="3 2"/>`;
    g += T(X(dx + dw/2), Y(0) + 14, 'ประตู', {fs:10, c:E.fence.c});
    for (const r of L.P.clr) g += R(r, `url(#ht${u})`, E.clr.c, 'stroke-dasharray="4 3"');
    if (L.P.clr[0]) g += T(X(L.P.clr[0][0] + L.P.clr[0][2]/2), Y(L.P.clr[0][1] + L.P.clr[0][3]/2) + 4, `ทางเดินหน้าเครื่อง ≥ ${f2(L.c.front)} ม.`, {fs:10, c:'#166534'});
    if (L.P.clr[1]) g += T(X(L.P.clr[1][0] + L.P.clr[1][2]/2), Y(L.P.clr[1][1] + L.P.clr[1][3]/2) + 4, `ทางเดินหน้าเครื่อง ≥ ${f2(L.c.front)} ม.`, {fs:10, c:'#166534'});
    if (L.P.tray) g += R(L.P.tray, E.tray.c2, E.tray.c) + (L.mode === 2 ? T(X(L.P.tray[0] + L.P.tray[2]/2), Y(L.P.tray[1] + L.P.tray[3]/2) + 4, `รางสายไฟ ${Math.round((L.gap - 2*Q().frameD)*1000)} มม.`, {fs:9.5, c:'#7c2d12', w:600}) : '');
    for (const f of L.P.frame) g += R(f, E.frame.c, E.frame.c);
    for (const v of L.P.inv){ g += R([v.x, v.y, v.w, v.d], E.inv.c, '#4c2ab3', 'rx="2"') + T(X(v.x + v.w/2), Y(v.y + v.d/2) + 4, 'INV' + v.i, {fs:Math.min(11, v.w*s/3.6), c:'#fff', w:700}); }
    for (const cb of L.P.cab) g += R([cb.x, cb.y, cb.w, cb.d], E[cb.k].c, E[cb.k].c) + T(X(cb.x + cb.w/2), Y(cb.y) + 12, cb.k === 'logger' ? 'SL' : 'SV', {fs:9, c:E[cb.k].c, w:700});
    const m = L.P.mdb; g += R(m, E.mdb.c, '#2b323b', 'rx="2"') + T(X(m[0] + m[2]/2), Y(m[1] + m[3]/2) + 4, 'MDB', {fs:11, c:'#fff', w:700});
    // มิติ
    g += dimH(X(0), X(L.W), Y(L.D) - 10, `${f2(L.W)} ม.`) + dimV(pad - 18, Y(L.D), Y(0), `${f2(L.D)} ม.`);
    if (L.P.inv.length > 1){ const a = L.P.inv.filter(v => v.face === 'A'); if (a.length > 1) g += dimH(X(a[0].x + a[0].w), X(a[1].x), Y(a[0].y + a[0].d) - 6, `${f2(L.c.side)}`, true); }
    g += T(Wp - 6, Hp - 6, `ผังห้องอินเวอร์เตอร์ (มุมบน) · ${L.type === 'out' ? 'นอกอาคาร มีหลังคา' : 'ในอาคาร ไม่มีหลังคา'} · ${L.mode === 2 ? '2 ด้านหลังชนกัน' : 'ด้านเดียว'}`, {fs:10.5, c:'#6b7785', a:'end'});
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wp.toFixed(1)} ${Hp.toFixed(1)}" width="100%" font-family="Sarabun, sans-serif">${g}</svg>`;
  }

  /* ---------- รูปด้านหน้า (ด้าน A) ---------- */
  function elev(L, px = 640){
    if (!L) return '';
    const u = ++sid, E = EQ(), q = {...Q(), frameH:L.frameH, roofLo:L.roofLo, roofHi:L.roofHi}, pad = 46, Hm = L.type === 'out' ? q.roofHi + 0.2 : Math.max(q.fenceH, q.frameH) + 0.3;
    const s = Math.min((px - 2*pad)/L.W, 300/Hm), Wp = L.W*s + 2*pad, Hp = Hm*s + 2*pad + 10;
    const X = x => pad + x*s, Z = z => pad + (Hm - z)*s;
    const B = (x, z, w, h, fill, st, ex = '') => `<rect x="${X(x)}" y="${Z(z + h)}" width="${w*s}" height="${h*s}" fill="${fill}" stroke="${st}" ${ex}/>`;
    let g = `<defs><pattern id="cl2-${u}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0l8 8M8 0L0 8" stroke="${E.fence.c}" stroke-width=".5" stroke-opacity=".6"/></pattern></defs><rect width="${Wp}" height="${Hp}" fill="#fff"/>`;
    g += `<path d="M${X(-0.3)} ${Z(0)}H${X(L.W + 0.3)}" stroke="#16202c" stroke-width="2"/>`;
    g += B(0, 0, L.W, q.fenceH, `url(#cl2-${u})`, E.fence.c, 'stroke-dasharray="5 3"');
    if (L.type === 'out'){ const o = q.roofOver; g += `<path d="M${X(-o)} ${Z(q.roofHi)}L${X(L.W + o)} ${Z(q.roofLo)}" stroke="${E.roof.c}" stroke-width="5"/>`;
      g += `<path d="M${X(0)} ${Z(0)}V${Z(q.roofHi - o*(q.roofHi - q.roofLo)/(L.W + 2*o))}M${X(L.W)} ${Z(0)}V${Z(q.roofLo + o*(q.roofHi - q.roofLo)/(L.W + 2*o))}" stroke="${E.roof.c}" stroke-width="3"/>`;
      g += T(X(L.W/2), Z((q.roofHi + q.roofLo)/2) - 8, 'หลังคาเมทัลชีทเพิงหมาแหงน', {fs:10.5, c:'#4b5563'}); }
    // โครง: เสา + ราง 2 ชั้น
    const fl = L.fEnd - L.x0, k = Math.ceil(fl/q.postEvery);
    for (let i = 0; i <= k; i++) g += B(L.x0 + fl*i/k - 0.03, 0, 0.06, q.frameH, E.frame.c, E.frame.c);
    const zr1 = L.bottom + 0.12, zr2 = L.top - 0.12;
    g += B(L.x0, zr1 - 0.03, fl, 0.06, E.frame.c2, E.frame.c) + B(L.x0, zr2 - 0.03, fl, 0.06, E.frame.c2, E.frame.c);
    g += B(L.x0, q.frameH - 0.1, fl, 0.1, E.tray.c2, E.tray.c);
    for (const v of L.P.inv.filter(v => v.face === 'A')) g += B(v.x, L.bottom, v.w, L.h, E.inv.c, '#4c2ab3', 'rx="3"') + T(X(v.x + v.w/2), Z(L.bottom + L.h/2) + 4, 'INV' + v.i, {fs:Math.min(11, v.w*s/3.6), c:'#fff', w:700});
    for (const cb of L.P.cab) g += B(cb.x, 1.2, cb.w, cb.h, E[cb.k].c, E[cb.k].c, 'rx="2"') + T(X(cb.x + cb.w/2), Z(1.2 + cb.h/2) + 4, cb.k === 'logger' ? 'SL' : 'SV', {fs:9, c:'#fff', w:700});
    g += B(L.P.mdb[0], 0.1, L.mdb.w, L.mdb.h, E.mdb.c, '#2b323b', 'rx="2"') + T(X(L.P.mdb[0] + L.mdb.w/2), Z(0.1 + L.mdb.h/2), 'MDB', {fs:11, c:'#fff', w:700});
    const v0 = L.P.inv.find(v => v.face === 'A');
    if (v0){ g += dimV(X(v0.x) - 8, Z(L.bottom), Z(0), `${f2(L.bottom)}`) + dimV(X(v0.x) - 8, Z(L.top), Z(L.bottom), `${f2(L.h)}`);
      g += `<rect x="${X(v0.x)}" y="${Z(L.top + L.c.top)}" width="${v0.w*s}" height="${L.c.top*s}" fill="${E.clr.c2}" fill-opacity=".45" stroke="${E.clr.c}" stroke-dasharray="3 2"/>` + T(X(v0.x + v0.w/2), Z(L.top + L.c.top/2) + 4, `≥${f2(L.c.top)}`, {fs:9.5, c:'#166534'}); }
    g += dimH(X(0), X(L.W), Hp - 12, `${f2(L.W)} ม.`, true);
    g += T(Wp - 6, 14, `รูปด้านหน้า (ด้าน A)${L.mode === 2 ? ' — ด้าน B แขวนอีกฝั่งของโครง' : ''}`, {fs:10.5, c:'#6b7785', a:'end'});
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wp.toFixed(1)} ${Hp.toFixed(1)}" width="100%" font-family="Sarabun, sans-serif">${g}</svg>`;
  }

  /* ---------- ภาพหน้างาน (IndexedDB — ไม่ใส่ใน localStorage เพราะเต็มเร็ว) ---------- */
  const SLOTS = [
    {k:'site', t:'จุดที่จะตั้งห้องอินเวอร์เตอร์', h:'ถ่ายมุมกว้าง เห็นพื้นที่ว่างทั้งหมด (ยืนที่มุมห้อง)', req:true},
    {k:'mdb',  t:'ตู้ MDB / ตู้ไฟเดิมที่จะเชื่อมต่อ', h:'เปิดฝาตู้ เห็นบัสบาร์ เบรกเกอร์ และป้ายชื่อตู้', req:true},
    {k:'exN', t:'ภายนอกอาคาร ด้านทิศเหนือ', g:'ext'}, {k:'exE', t:'ภายนอกอาคาร ด้านทิศตะวันออก', g:'ext'},
    {k:'exS', t:'ภายนอกอาคาร ด้านทิศใต้', g:'ext'}, {k:'exW', t:'ภายนอกอาคาร ด้านทิศตะวันตก', g:'ext'},
    {k:'in1', t:'ภายในอาคาร ผนังด้านที่ 1', g:'int'}, {k:'in2', t:'ภายในอาคาร ผนังด้านที่ 2', g:'int'},
    {k:'in3', t:'ภายในอาคาร ผนังด้านที่ 3', g:'int'}, {k:'in4', t:'ภายในอาคาร ผนังด้านที่ 4', g:'int'}];
  let dbP = null;
  const db = () => dbP ??= new Promise((res, rej) => { const r = indexedDB.open('pws-est-photos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('p', mode), st = t.objectStore('p'), out = fn(st);
    t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); }); };
  const photos = {
    put:(pid, k, url) => tx('readwrite', s => s.put(url, pid + '|' + k)),
    del:(pid, k) => tx('readwrite', s => s.delete(pid + '|' + k)),
    async all(pid){ const out = {}; try { const d = await db(); await new Promise(res => { const t = d.transaction('p'), rq = t.objectStore('p').openCursor();
      rq.onsuccess = () => { const c = rq.result; if (!c) return res(); const [p, k] = String(c.key).split('|'); if (p === pid) out[k] = c.value; c.continue(); }; rq.onerror = () => res(); }); } catch(e) {}
      return out; }
  };
  // ย่อภาพให้ด้านยาวไม่เกิน 1600 px (JPEG) ก่อนเก็บ
  const shrink = file => new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, 1600/Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width*k); cv.height = Math.round(im.height*k);
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); res(cv.toDataURL('image/jpeg', 0.82)); };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('อ่านไฟล์ภาพไม่ได้')); }; im.src = u; });

  return {layout, plan, elev, SLOTS, photos, shrink};
})();
