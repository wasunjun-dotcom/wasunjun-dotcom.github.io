// ห้องอินเวอร์เตอร์: คำนวณผังจากขนาดพื้นที่หน้างาน + ระยะว่างตาม Installation manual, วาดผัง/รูปด้าน (SVG), เก็บภาพหน้างาน (IndexedDB)
// แนวคิด: โครงเหล็กรางน้ำ C แขวนอินเวอร์เตอร์ (2 รางต่อด้าน) + ตู้ MDB 1 ตู้ + ตู้ SmartLogger + ตู้ไฟเซอร์วิส
//  - ด้านเดียววางไม่พอ → แขวน 2 ด้านหลังชนกัน ตรงกลางเป็นช่องรางสายไฟ (≥ 400 มม. และ ≥ ระยะหลังชนกันตามคู่มือ)
//  - ในอาคาร: รั้วเชนลิงก์ + ประตู ไม่มีหลังคา / นอกอาคาร: + หลังคาเมทัลชีทเพิงหมาแหงน + พื้นคอนกรีต
// พิกัดผัง: x = ตามแนวยาวโครง (กว้าง W), y = จากรั้วด้านประตู (y = 0) เข้าไปด้านใน (ลึก D) หน่วยเมตร
window.ROOM = (() => {
  const Q = () => window.ROOM_SPEC, r2 = v => Math.ceil(v*10 - 1e-6)/10;
  const SHED_DEG = 5;   // หลังคาเพิงห้อง INV นอกอาคาร: สูงชิดผนังอาคาร ลาดลงด้านหน้า (ประตู) 5°

  /* ---------- บ้านพักอาศัย: อินเวอร์เตอร์ติดผนัง + ตู้โซลาร์ข้างกัน (ไม่มีห้อง/รั้ว/MDB/SmartLogger) ----------
     พิกัด: x = ตามแนวผนัง, y = จากด้านหน้า (y = 0) ไปถึงผนัง (y = D) */
  function layoutRes(sys, rm = {}){
    const q = Q(), iv = sys.iv, n = sys.n, [w, h, d] = window.INV_DIM[iv.id] || window.INV_DIM.custom;
    const c = window.INV_CLR_OF(iv), type = rm.type === 'in' ? 'in' : 'out';
    const bk = q.resBox[rm.box] ? rm.box : '30x40', [bw, bh, bd] = q.resBox[bk], far = rm.far === '1';
    // ระดับใช้งาน op = กึ่งกลางตู้โซลาร์ (ด้ามเบรกเกอร์) และกึ่งกลางอินเวอร์เตอร์ — ไม่เกิน 2.0 ม. (NEC 404.8)
    const op = Math.min(2.0, Math.max(1.2, +rm.hop || q.resOp));
    const cm = v => Math.round(v*100)/100;
    const bottom = cm(Math.max(c.bottom, op - h/2)), top = cm(bottom + h), bz = cm(Math.max(0.5, op - bh/2)), boxTop = cm(bz + bh);
    const needH = r2(Math.max(top, boxTop) + c.top + (type === 'out' ? 0.15 : 0));
    // ความยาวผนัง: ระยะข้างตามคู่มือ (ซ้ายสุด + ระหว่างเครื่อง + ถึงตู้โซลาร์) + เครื่อง + ตู้โซลาร์ — ไม่เผื่อปลายด้านนอกตู้โซลาร์ (ตู้ไม่ปล่อยความร้อน)
    // + รางวายเวย์แนวตั้งขึ้นฝ้าข้างตู้โซลาร์ (ถ้ามี)
    const WW = q.resWW, riser = rm.riser !== '0', rW = riser ? WW.gap + WW.w : 0;
    const req = {W:r2(c.side*(n + 1) + n*w + bw + rW), D:r2(Math.max(d, bd) + c.front), H:needH};
    const AW = +rm.W || 0, AD = +rm.D || 0, auto = !(AW > 0 && AD > 0), msgs = [];
    const fit = auto || (AW >= req.W - 1e-6 && AD >= req.D - 1e-6);
    const W = fit ? req.W : r2(AW), D = fit ? req.D : r2(AD);
    const placed = fit ? n : AD >= req.D - 1e-6 ? Math.min(n, Math.max(0, Math.floor((AW - c.side - bw - rW + 1e-6)/(w + c.side)))) : 0;
    if (!fit) msgs.push(`ผนัง ${AW}×${AD} ม. ติดได้ ${placed} จาก ${n} เครื่อง — ต้องการผนังยาว ${req.W} ม. และหน้าผนังว่าง ${req.D} ม.`);
    const P = {inv:[], clr:[], box:null};
    for (let i = 0; i < placed; i++) P.inv.push({face:'A', i:i + 1, x:c.side + i*(w + c.side), y:D - d, w, d});
    const bx = c.side + placed*(w + c.side);
    P.box = {x:bx, y:D - bd, w:bw, h:bh, d:bd, z:bz};
    const eqW = bx + bw - c.side + 0.0001;
    P.clr.push([c.side, D - Math.max(d, bd) - c.front, Math.max(0, eqW), c.front]);
    // รางวายเวย์: แนวนอนใต้อุปกรณ์ (ขอบบนห่างใต้เครื่องตามระยะล่างของคู่มือ) + แนวตั้งขึ้นฝ้าข้างตู้โซลาร์
    const wwTop = cm(Math.max(0.3, bottom - c.bottom)), wwZ = cm(wwTop - WW.h), x0w = (P.inv[0] ? P.inv[0].x : bx) - 0.05;
    const xR = bx + bw + rW, ceil = (+rm.H || 0) > 0 ? +rm.H : needH + 0.1;
    P.ww = {x:x0w, z:wwZ, len:cm(xR - x0w), h:WW.h, d:WW.d, rx:riser ? bx + bw + WW.gap : null, rTop:ceil};
    const wwH = P.ww.len, wwV = riser ? cm(ceil - wwZ) : 0;
    const canopy = type === 'out' ? r2((eqW + 2*q.canopyOver)*(Math.max(d, bd) + q.canopyOver)) : 0;
    return {cat:'res', iv, n, w, h, d, c, type, W, D, AW:auto ? W : AW, AD:auto ? D : AD, AH:+rm.H || 0, auto, fit, req, msgs, P,
      bottom, top, needH, op, boxTop, box:{k:bk, w:bw, h:bh, d:bd}, ext:far ? q.resExt : null, far, nA:placed, nB:0, mode:0,
      riser, rW, frameH:top, roofLo:needH, roofHi:needH, qty:{canopy, eqW, wwH, wwV}};
  }
  function assessRes(L, sys, rm){
    const q = Q(), c = L.c, rq = L.req, n = L.n, AW = +rm.W || 0, AD = +rm.D || 0, AH = +rm.H || 0, measured = AW > 0 && AD > 0;
    const out = L.type === 'out', placed = L.nA, needH = rq.H, hOK = !(AH > 0) || AH >= needH - 1e-6;
    const status = !measured ? 'auto' : (L.fit && hOK ? 'ok' : 'no'), lim = [], need = [], sol = [];
    const best = {W:rq.W, D:rq.D, t:'ติดผนัง อินเวอร์เตอร์ + ตู้โซลาร์ข้างกัน'};
    if (measured && AD < rq.D - 1e-6) lim.push(`ระยะว่างหน้าผนัง ${m1(AD)} ม. ไม่พอ — ขาด ${m1(rq.D - AD)} ม. (ต้องการ ${m1(rq.D)} ม. = ตัวเครื่องลึก ${m1(Math.max(L.d, L.box.d))} + ทางเดินหน้าเครื่อง ${m1(c.front)} ม.)`);
    if (measured && AW < rq.W - 1e-6) lim.push(`ผนังยาว ${m1(AW)} ม. ไม่พอ — ขาด ${m1(rq.W - AW)} ม. (ต้องการ ${m1(rq.W)} ม. = ระยะข้างตามคู่มือ ${m1(c.side)}×${n + 1} + อินเวอร์เตอร์ ${n}×${m1(L.w)} + ตู้โซลาร์ ${m1(L.box.w)}${L.riser ? ` + รางวายเวย์ขึ้นฝ้า ${m1(L.rW)}` : ''} ม.)`);
    if (measured && !L.fit) lim.push(`ติดอินเวอร์เตอร์ได้ ${placed} จาก ${n} เครื่อง`);
    const eqTop = Math.max(L.top, L.boxTop), dOp = L.op - q.resOpMin;
    if (!hOK) lim.push(`ความสูงผนังที่ใช้ได้ ${m1(AH)} ม. ต่ำกว่าที่ต้องการ ${m1(needH)} ม. (ระดับใช้งาน ${m1(L.op)} ม. → ขอบบนอุปกรณ์ ${m1(eqTop)} + เหนือเครื่องว่าง ≥ ${m1(c.top)} ม.${out ? ' + กันสาด' : ''})`);
    need.push(`ผนังยาวอย่างน้อย ${m1(rq.W)} ม. และหน้าผนังว่าง ${m1(rq.D)} ม. (${n > 1 ? `อินเวอร์เตอร์ ${n} เครื่อง` : 'อินเวอร์เตอร์'} + ตู้โซลาร์ ${L.box.k.replace('x', '×')} ซม. วางข้างกัน)`);
    need.push(`ความสูงโล่งของผนังอย่างน้อย ${m1(needH)} ม. (ระดับใช้งาน ${m1(L.op)} ม. — ผู้ใหญ่ใช้งานได้ พ้นมือเด็ก · ด้ามเบรกเกอร์ไม่เกิน 2.0 ม.)`);
    need.push(`ระยะห่างอินเวอร์เตอร์ถึงตู้โซลาร์/เครื่องข้างเคียง ≥ ${Math.round(c.side*1000)} มม. ตามคู่มือ (ลดไม่ได้ — กระทบการระบายความร้อน)`);
    if (L.far) need.push(`กล่องเบรกเกอร์ ${q.resExt.map(v => v*100).join('×')} ซม. ที่ตู้เมนบ้าน — เว้นผนังข้างตู้เมนประมาณ ${m1(q.resExt[0] + 0.2)} × ${m1(q.resExt[1] + 0.2)} ม.`);
    if (status === 'no'){
      if (AW < rq.W - 1e-6){
        const Wn = r2(c.side*(n + 1) + n*L.w), ok = Wn <= AW + 1e-6;
        sol.push({t:'ติดตู้โซลาร์ผนังข้างเคียง', d:`ย้ายตู้โซลาร์ไปผนังมุมตั้งฉาก/ข้างประตู เหลือผนังสำหรับอินเวอร์เตอร์ ${m1(Wn)} ม.${ok ? ' → พอดีกับผนังที่มี' : ' (ยังไม่พอ)'}`});
        if (L.box.k === '40x60'){ const W3 = r2(rq.W - 0.1); sol.push({t:'ใช้ตู้โซลาร์ขนาด 30×40 ซม.', d:`ลดความยาวผนังที่ต้องการเหลือ ${m1(W3)} ม.${W3 <= AW + 1e-6 ? ' → พอดี' : ''} (ถ้าอุปกรณ์ในตู้พอ)`}); }
        if (n > 1 && sys.iv.id !== 'custom'){ const tot = sys.iv.ac*n, big = (window.INVERTERS || []).filter(x => x.brand === sys.iv.brand && x.ph === sys.iv.ph && x.ac >= tot - 1e-6).sort((a, b) => a.ac - b.ac)[0];
          if (big){ const [w2] = window.INV_DIM[big.id] || window.INV_DIM.custom, W2 = r2(c.side*2 + w2 + L.box.w + L.rW);
            sol.push({t:'ใช้อินเวอร์เตอร์เครื่องเดียว', d:`${big.name} × 1 (${big.ac} kW เทียบเดิม ${tot} kW) ใช้ผนัง ${m1(W2)} ม.${W2 <= AW + 1e-6 ? ' → พอดี' : ''} — ต้องตรวจ string/MPPT ใหม่ในแท็บ 2`}); } }
      }
      if (AD < rq.D - 1e-6) sol.push({t:'เปิดพื้นที่หน้าผนัง', d:`ย้ายสิ่งของหน้าผนัง (รถ ชั้นวาง ถังน้ำ) ให้ว่าง ≥ ${m1(rq.D)} ม. หรือเลือกผนังที่ด้านหน้าโล่ง — ต้องเข้าไปบำรุงรักษาได้`});
      if (!L.fit) sol.push({t:'เลือกผนังอื่น', d:`ผนังยาว ≥ ${m1(rq.W)} ม. หน้าว่าง ≥ ${m1(rq.D)} ม. สูงโล่ง ≥ ${m1(needH)} ม. ใกล้ตู้เมนบ้าน (ถ้าไกลต้องเพิ่มกล่องเบรกเกอร์ที่ตู้เมน)`});
      if (!hOK && dOp > 0.01) sol.push({t:`ลดระดับใช้งานเหลือ ${m1(q.resOpMin)} ม.`, d:`ต้องการผนังสูง ${m1(needH - dOp)} ม.${AH >= needH - dOp - 1e-6 ? ' → พอดี' : ' (ยังไม่พอ)'} — ยังพ้นมือเด็กเล็ก ควรล็อกฝาตู้`});
      if (!hOK && out) sol.push({t:'ติดใต้ชายคาเดิม (ไม่ทำกันสาด)', d:`ลดความสูงที่ต้องการลง 0.15 ม. เหลือ ${m1(needH - 0.15)} ม.${AH >= needH - 0.15 - 1e-6 ? ' → พอดี' : ''}`});
      if (!hOK) sol.push({t:'หาผนังที่สูงพอ', d:`ผนังต้องโล่งถึง ${m1(needH)} ม. — ห้ามลดระยะเหนือเครื่อง ≥ ${m1(c.top)} ม. ตามคู่มือ`});
    }
    if (out) sol.push({t:'กันแดด/ฝน', d:'ติดใต้ชายคาหรือทำกันสาดเหนืออินเวอร์เตอร์และตู้โซลาร์ หลีกเลี่ยงแดดบ่ายส่องตรง'});
    return {status, measured, AW, AD, AH, needH, hOK, placed, n, best, lim, need, sol,
      note:'ไม่แนะนำลดระยะว่างตามคู่มือ (ระยะข้าง/บน/หน้าเครื่อง) เพราะกระทบการระบายความร้อน การบำรุงรักษา และการรับประกันของผู้ผลิต'};
  }

  function layout(sys, rm = {}){
    if (!sys) return null;
    if (rm.cat === 'res') return layoutRes(sys, rm);
    const q = Q(), iv = sys.iv, n = sys.n;
    const [w, h, d] = window.INV_DIM[iv.id] || window.INV_DIM.custom;
    const c = window.INV_CLR_OF(iv);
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
    // อินเวอร์เตอร์ชิด MDB ที่สุด (สายสั้น) · ตู้ SmartLogger/เซอร์วิส ย้ายไปท้ายโครงด้าน A
    const cx = x0 + need(nA);
    P.cab.push({k:'logger', x:cx + (q.cabSlot - lw)/2, y:yCab, w:lw, h:lh, d:ld}, {k:'svc', x:cx + q.cabSlot + (q.cabSlot - sw)/2, y:yA + d - sd, w:sw, h:sh, d:sd});
    let xs = x0 + c.side;
    for (let i = 0; i < nA; i++){ P.inv.push({face:'A', i:i + 1, x:xs + i*pitch, y:yA, w, d}); }
    for (let i = 0; i < nB; i++){ P.inv.push({face:'B', i:nA + i + 1, x:x0 + c.side + i*pitch, y:yB - d, w, d}); }
    if (nA) P.clr.push([x0, yA - c.front, need(nA), c.front]);
    if (nB) P.clr.push([x0, yB, need(nB), c.front]);
    P.door = [W - q.door - 0.25, q.door];
    // ความสูงต่ำสุด: โครงสูงพอสำหรับเครื่อง + รางบนโครง + ตู้ SmartLogger/เซอร์วิส (ติดที่ 1.2 ม.)
    // หลังคา: ด้านต่ำ ≥ เหนือเครื่องตามคู่มือ, ≥ โครง + 0.2, ≥ 2.4 ม. (ลอดประตูได้) · ลาด 0.4 ม.
    const bottom = Math.max(c.bottom, 0.5), top = bottom + h;
    const frameH = r2(Math.max(top + 0.25, 1.2 + Math.max(lh, sh) + 0.15, mdb.h));
    // หลังคา: shed = เพิงหมาแหงน สูงชิดผนังอาคาร (ด้านหลัง) ลาดลงด้านหน้า 5° — น้ำฝนจากผนังไหลออกหน้า ไม่สาดเข้าด้านข้าง
    //         arch = ทรงโค้ง ยกกลาง ~10% ของช่วง (อย่างน้อย 0.5 ม.)
    const roofT = rm.roof === 'arch' ? 'arch' : 'shed', spanR = W + 2*q.roofOver, depR = D + 2*q.roofOver;
    const roofLo = r2(Math.max(2.4, frameH + 0.2, top + c.top)), roofHi = r2(roofLo + (roofT === 'arch' ? Math.max(0.5, spanR*0.1) : Math.max(0.15, depR*Math.tan(SHED_DEG*Math.PI/180))));
    // ปริมาณงาน
    const fLen = Math.max(0, fEnd - x0), lines = mode, posts = (Math.ceil(fLen/q.postEvery) + 1)*lines;
    const cch = posts*frameH + q.railsPerFace*lines*fLen + (mode === 2 ? (Math.ceil(fLen/q.postEvery) + 1)*2*gap : 0);
    const qty = {cch, bases:posts, trayM:fLen + (mode === 2 ? 0.3 : 0) + 2.5, fence:Math.max(0, 2*(W + D) - q.door),
      roof:type === 'out' ? spanR*(D + 2*q.roofOver)*(roofT === 'arch' ? 1 + 8/3*((roofHi - roofLo)/spanR)**2 : 1) : 0, slab:type === 'out' ? W*D : 0, frameLen:fLen, posts};
    return {iv, n, w, h, d, c, mdb, gap, mode, W:r2(W), D:r2(D), auto, type, nA, nB, fit, req, msgs, P, yA, yB, x0, fEnd, bottom, top, qty, It,
      frameH, roofLo, roofHi, roofT, AW:auto ? r2(W) : AW, AD:auto ? r2(D) : AD, AH:+rm.H || 0};
  }

  /* ---------- วิเคราะห์พื้นที่ไม่พอ → ข้อจำกัด + ขนาดขั้นต่ำ + ทางเลือกให้ลูกค้า ---------- */
  const m1 = v => (Math.round(v*100)/100).toLocaleString('th-TH', {maximumFractionDigits:2});
  function assess(L, sys, rm = {}){
    if (!L || !sys) return null;
    if (L.cat === 'res') return assessRes(L, sys, rm);
    const q = Q(), c = L.c, rq = L.req, n = L.n, AW = +rm.W || 0, AD = +rm.D || 0, AH = +rm.H || 0, measured = AW > 0 && AD > 0;
    const out = L.type === 'out', placed = L.nA + L.nB, cab = 2*q.cabSlot;
    const needH = out ? L.roofHi : r2(Math.max(L.frameH, L.top + c.top));
    const hOK = !(AH > 0) || AH >= needH - 1e-6;
    const best = rq.LS*rq.DS <= rq.LD*rq.DD ? {W:rq.LS, D:rq.DS, t:'แขวนด้านเดียว'} : {W:rq.LD, D:rq.DD, t:'แขวน 2 ด้านหลังชนกัน'};
    const status = !measured ? 'auto' : (L.fit && hOK ? 'ok' : 'no');
    const lim = [], need = [], sol = [];
    const lenParts = `MDB ${m1(L.mdb.w)} + ช่องว่าง ${m1(q.mdbGap)} + อินเวอร์เตอร์ ${n}×(${m1(L.w)}+${m1(c.side)})+${m1(c.side)} + ตู้ SL/SV ${m1(cab)} + ขอบ ${m1(q.margin*2)} ม.`;
    const depParts = `ขอบ ${m1(q.margin)} + โครง ${m1(q.frameD)} + ตัวเครื่องลึก ${m1(L.d)} + ทางเดินหน้าเครื่อง ${m1(c.front)} ม.`;
    if (measured && !L.fit){
      if (AD < rq.DS) lim.push(`ความลึก ${m1(AD)} ม. ไม่พอแม้แขวนด้านเดียว — ขาด ${m1(rq.DS - AD)} ม. (ต้องการ ${m1(rq.DS)} ม. = ${depParts})`);
      else if (AD < rq.DD){
        lim.push(`ความลึก ${m1(AD)} ม. พอสำหรับแขวนด้านเดียวเท่านั้น (แขวน 2 ด้านหลังชนกันต้องลึก ${m1(rq.DD)} ม.)`);
        if (AW < rq.LS) lim.push(`ความยาว ${m1(AW)} ม. แขวนด้านเดียวได้ ${placed} เครื่อง — ขาด ${m1(rq.LS - AW)} ม. (ต้องการ ${m1(rq.LS)} ม. = ${lenParts})`); }
      else if (AW < rq.LD) lim.push(`แม้แขวน 2 ด้านหลังชนกัน ความยาว ${m1(AW)} ม. ยังขาด ${m1(rq.LD - AW)} ม. (ต้องการ ${m1(rq.LD)} ม.)`);
      lim.push(`วางอินเวอร์เตอร์ได้ ${placed} จาก ${n} เครื่อง — ขาด ${n - placed} เครื่อง`);
    }
    if (!hOK) lim.push(`ความสูงที่ใช้ได้ ${m1(AH)} ม. ต่ำกว่าที่ต้องการ ${m1(needH)} ม. (เครื่องสูงจากพื้น ${m1(L.bottom)} + ตัวเครื่อง ${m1(L.h)} + เหนือเครื่องว่าง ≥ ${m1(c.top)} ม.${out ? (L.roofT === 'arch' ? ' + หลังคาโค้ง' : ' + หลังคาเพิงหมาแหงน') : ''})`);
    // ขนาดขั้นต่ำที่ต้องการ
    need.push(`พื้นที่อย่างน้อย ${m1(best.W)} × ${m1(best.D)} ม. = ${m1(best.W*best.D)} ตร.ม. (${best.t})`);
    const alt = best.W === rq.LS ? {W:rq.LD, D:rq.DD, t:'แขวน 2 ด้านหลังชนกัน'} : {W:rq.LS, D:rq.DS, t:'แขวนด้านเดียว'};
    need.push(`หรือ ${m1(alt.W)} × ${m1(alt.D)} ม. = ${m1(alt.W*alt.D)} ตร.ม. (${alt.t})`);
    if (measured && !L.fit){
      const lenAtD = AD >= rq.DD ? Math.min(rq.LS, rq.LD) : AD >= rq.DS ? rq.LS : null;
      const depAtW = AW >= rq.LS ? rq.DS : AW >= rq.LD ? rq.DD : null;
      if (lenAtD) need.push(`ถ้าความลึกคงเดิม ${m1(AD)} ม. → ต้องยาวอย่างน้อย ${m1(lenAtD)} ม. (เพิ่ม ${m1(lenAtD - AW)} ม.)`);
      if (depAtW) need.push(`ถ้าความยาวคงเดิม ${m1(AW)} ม. → ต้องลึกอย่างน้อย ${m1(depAtW)} ม. (เพิ่ม ${m1(depAtW - AD)} ม.)`);
    }
    need.push(`ความสูงโล่งอย่างน้อย ${m1(needH)} ม.${out ? ' (รวมหลังคา)' : ''}`);
    // ทางเลือกให้ลูกค้า (เฉพาะเมื่อไม่พอ)
    if (status === 'no'){
      const fits = (Wn, Dn) => Wn <= AW + 1e-6 && Dn <= AD + 1e-6;
      if (!L.fit) sol.push({t:'ขยายพื้นที่', d:`ให้ได้อย่างน้อย ${m1(best.W)} × ${m1(best.D)} ม. — รื้อ/ย้ายสิ่งของ หรือขยับแนวรั้ว`});
      // เปลี่ยนเป็นรุ่นใหญ่ขึ้น (จำนวนเครื่องน้อยลง)
      if (!L.fit && sys.iv.id !== 'custom'){
        const tot = sys.iv.ac*n, curA = best.W*best.D; let near = null, done = false;
        for (const iv of (window.INVERTERS || []).filter(x => x.brand === sys.iv.brand && x.ph === sys.iv.ph && x.ac > sys.iv.ac).sort((a, b) => a.ac - b.ac)){
          const n2 = Math.ceil(tot/iv.ac - 1e-6), Lx = layout({iv, n:n2}, rm);
          if (!Lx) continue;
          if (Lx.fit){ sol.push({t:'ใช้อินเวอร์เตอร์รุ่นใหญ่ขึ้น', d:`${iv.name} × ${n2} เครื่อง (รวม ${iv.ac*n2} kW เทียบเดิม ${tot} kW) วางในพื้นที่เดิมได้ ห้อง ${m1(Lx.W)} × ${m1(Lx.D)} ม. — ต้องตรวจ string/MPPT ใหม่ในแท็บ 2`}); done = true; break; }
          const r = Lx.req, o = r.LS*r.DS <= r.LD*r.DD ? [r.LS, r.DS] : [r.LD, r.DD];
          if (o[0]*o[1] < curA - 0.01 && (!near || o[0]*o[1] < near.a)) near = {iv, n2, W:o[0], D:o[1], a:o[0]*o[1]};
        }
        if (!done && near) sol.push({t:'ใช้อินเวอร์เตอร์รุ่นใหญ่ขึ้น (ลดพื้นที่)', d:`${near.iv.name} × ${near.n2} เครื่อง ต้องการพื้นที่ลดลงเหลือ ${m1(near.W)} × ${m1(near.D)} ม. — ยังไม่พอกับพื้นที่ที่มี ใช้ร่วมกับทางเลือกอื่น · ต้องตรวจ string/MPPT ใหม่`});
      }
      // ย้าย MDB ออกนอกห้อง
      const save = L.mdb.w + q.mdbGap;
      if (!L.fit && AD >= rq.DS - 1e-6){ const ok = fits(rq.LS - save, rq.DS) || fits(rq.LD - save, rq.DD);
        sol.push({t:'ย้ายตู้ MDB ออกนอกห้อง', d:`ติดตั้ง MDB ชิดผนังอาคาร/ใช้ตู้ MDB เดิม ลดความยาวได้ ${m1(save)} ม.${ok ? ' → พอดีกับพื้นที่ที่มี' : ' (ยังไม่พอ ต้องใช้ร่วมกับทางเลือกอื่น)'}`}); }
      // แยก 2 จุด
      if (!L.fit && placed > 0 && placed < n){ const rest = n - placed;
        sol.push({t:'แยกเป็น 2 จุด', d:`จุดนี้วาง ${placed} เครื่อง + MDB/SL/SV · จุดที่ 2 วาง ${rest} เครื่อง ใช้พื้นที่อย่างน้อย ${m1(r2(c.side + rest*(L.w + c.side) + 2*q.margin))} × ${m1(rq.DS)} ม. (แขวนด้านเดียว) — สาย AC ไป MDB ยาวขึ้น`}); }
      // แขวนที่ผนัง/ใกล้แผง
      if (!L.fit){ const Wm = r2(L.x0 + cab + q.margin), Dm = r2(q.margin + Math.max(L.mdb.d, q.frameD + 0.3) + c.front);
        sol.push({t:'แขวนอินเวอร์เตอร์ที่ผนังอาคาร / ใต้หลังคาใกล้แผง', d:`ห้องนี้เหลือเฉพาะ MDB + SL + SV ขนาดประมาณ ${m1(Wm)} × ${m1(Dm)} ม.${fits(Wm, Dm) ? ' (พอดีกับพื้นที่ที่มี)' : ''} — อินเวอร์เตอร์ยังต้องมีระยะว่างตามคู่มือ และกันแดด/ฝนตรง`}); }
      if (!hOK){
        if (out && AH >= Math.max(L.frameH, L.top + c.top) - 1e-6) sol.push({t:'เปลี่ยนรูปแบบหลังคา', d:`ใช้หลังคาแบน/ใต้ชายคาอาคารเดิม (เลือก Indoor) — ต้องการเพียง ${m1(Math.max(L.frameH, L.top + c.top))} ม.`});
        else sol.push({t:'หาจุดที่สูงพอ', d:`ลดความสูงโครงไม่ได้ เพราะเครื่องต้องสูงจากพื้น ≥ ${m1(L.bottom)} ม. และเหนือเครื่องว่าง ≥ ${m1(c.top)} ม. → ต้องใช้จุดที่สูงอย่างน้อย ${m1(needH)} ม.`});
      }
    }
    return {status, measured, AW, AD, AH, needH, hOK, placed, n, best, lim, need, sol,
      note:'ไม่แนะนำลดระยะว่างตามคู่มือ (ทางเดินหน้าเครื่อง ระยะข้าง/บน) เพราะกระทบการระบายความร้อน การบำรุงรักษา และการรับประกันของผู้ผลิต'};
  }

  /* ---------- ภาพผัง (มุมบน) ---------- */
  const EQ = () => window.EQUIP, T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.fs || 11}" fill="${o.c || '#16202c'}" text-anchor="${o.a || 'middle'}" ${o.w ? `font-weight="${o.w}"` : ''} ${o.r ? `transform="rotate(${o.r} ${x} ${y})"` : ''}>${s}</text>`;
  const f2 = v => (+v).toFixed(2).replace(/\.?0+$/, '');
  function dimH(x1, x2, y, label, up = true){ const t = up ? -4 : 13;
    return `<path d="M${x1} ${y}H${x2}M${x1} ${y-4}v8M${x2} ${y-4}v8" stroke="#13386e" stroke-width="1"/>${T((x1+x2)/2, y + t, label, {fs:11, c:'#13386e', w:600})}`; }
  function dimV(x, y1, y2, label){ return `<path d="M${x} ${y1}V${y2}M${x-4} ${y1}h8M${x-4} ${y2}h8" stroke="#13386e" stroke-width="1"/>${T(x - 5, (y1+y2)/2, label, {fs:11, c:'#13386e', w:600, r:-90})}`; }
  let sid = 0;   // id ของ pattern ต้องไม่ซ้ำ (ภาพเดียวกันอาจอยู่ทั้งในแท็บและในรายงาน)
  // บ้านพักอาศัย — ผังมุมบนของผนัง: ผนังอยู่บนสุดของภาพ อุปกรณ์ชิดผนัง ระยะว่างหน้าเครื่องอยู่ด้านล่าง
  function planRes(L, px){
    const AW = Math.max(L.AW, L.W), AD = Math.max(L.AD, L.D), big = AW > L.W + 0.05 || AD > L.D + 0.05;
    const u = ++sid, E = EQ(), pad = 46, s = Math.min((px - 2*pad)/AW, 260/AD), Wp = AW*s + 2*pad, Hp = AD*s + 2*pad + 30;
    const X = x => pad + x*s, Y = y => pad + 14 + y*s;             // y = D (ผนัง) อยู่บน → กลับแกน
    const Yr = y => Y(AD - y), R = (x, y, w, d, fill, st, ex = '') => `<rect x="${X(x)}" y="${Yr(y + d)}" width="${w*s}" height="${d*s}" fill="${fill}" stroke="${st}" ${ex}/>`;
    const oy = AD - L.D;                                           // อุปกรณ์อยู่ชิดผนังของพื้นที่ว่าง
    let g = `<defs><pattern id="ht${u}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v6" stroke="${E.clr.c}" stroke-width="1" stroke-opacity=".5"/></pattern></defs><rect width="${Wp}" height="${Hp}" fill="#fff"/>`;
    if (big){ g += `<rect x="${X(0)}" y="${Yr(AD)}" width="${AW*s}" height="${AD*s}" fill="#e5e9ef" stroke="#9aa6b2" stroke-dasharray="8 5"/>`;
      g += T(X(AW) - 6, Yr(0) - 6, `พื้นที่ว่างที่มี ${f2(AW)}×${f2(AD)} ม. · ใช้จริง ${f2(L.W)}×${f2(L.D)} ม.`, {fs:10.5, c:'#55606e', a:'end', w:600}); }
    g += `<rect x="${X(-0.2)}" y="${Yr(AD) - 12}" width="${(AW + 0.4)*s}" height="12" fill="${E.wall.c2}" stroke="${E.wall.c}"/>` + T(X(AW/2), Yr(AD) - 16, 'ผนังอาคาร', {fs:10.5, c:E.wall.c, w:700});
    for (const r of L.P.clr) g += R(r[0], r[1] + oy, r[2], r[3], `url(#ht${u})`, E.clr.c, 'stroke-dasharray="4 3"') + T(X(r[0] + r[2]/2), Yr(r[1] + oy + r[3]/2) + 4, `ทางเดินหน้าเครื่อง ≥ ${f2(L.c.front)} ม.`, {fs:10, c:'#166534'});
    for (const v of L.P.inv) g += R(v.x, v.y + oy, v.w, v.d, E.inv.c, '#4c2ab3', 'rx="2"') + T(X(v.x + v.w/2), Yr(v.y + oy + v.d/2) + 4, 'INV' + (L.n > 1 ? v.i : ''), {fs:Math.min(11, v.w*s/3.2), c:'#fff', w:700});
    const b = L.P.box; g += R(b.x, b.y + oy, b.w, b.d, E.sbox.c, E.sbox.c, 'rx="2"') + T(X(b.x + b.w/2), Yr(b.y + oy) + 12, 'ตู้โซลาร์', {fs:9.5, c:E.sbox.c, w:700});
    const ww = L.P.ww; if (ww.rx != null) g += R(ww.rx, L.D - ww.d + oy, Q().resWW.w, ww.d, E.ww.c2, E.ww.c);
    g += dimH(X(0), X(L.W), Yr(oy) + 18, `${f2(L.W)} ม.`, false) + dimV(pad - 18, Yr(AD), Yr(oy), `${f2(L.D)} ม.`);
    g += T(Wp - 6, Hp - 4, `ผังจุดติดตั้ง (มุมบน) · บ้านพักอาศัย · ${L.type === 'out' ? 'ผนังนอกบ้าน' : 'ในบ้าน/โรงรถ'}`, {fs:10.5, c:'#6b7785', a:'end'});
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wp.toFixed(1)} ${Hp.toFixed(1)}" width="100%" font-family="Sarabun, sans-serif">${g}</svg>`;
  }
  // บ้านพักอาศัย — รูปด้านผนัง
  function elevRes(L, px){
    const u = ++sid, E = EQ(), q = Q(), pad = 46, extW = L.ext ? 0.9 : 0, Hm = Math.max(L.needH + 0.4, L.AH > 0 ? L.AH + 0.2 : 0, 2.4);
    const Wt = L.W + extW, s = Math.min((px - 2*pad)/Wt, 300/Hm), Wp = Wt*s + 2*pad, Hp = Hm*s + 2*pad + 10;
    const X = x => pad + x*s, Z = z => pad + (Hm - z)*s;
    const B = (x, z, w, h, fill, st, ex = '') => `<rect x="${X(x)}" y="${Z(z + h)}" width="${w*s}" height="${h*s}" fill="${fill}" stroke="${st}" ${ex}/>`;
    let g = `<rect width="${Wp}" height="${Hp}" fill="#fff"/>` + B(0, 0, L.W, Hm - 0.1, E.wall.c2, E.wall.c) + `<path d="M${X(-0.3)} ${Z(0)}H${X(Wt + 0.1)}" stroke="#16202c" stroke-width="2"/>`;
    if (L.type === 'out'){ const cz = L.top + L.c.top, o = q.canopyOver, x1 = Math.max(0, L.c.side - o), x2 = Math.min(L.W, L.P.box.x + L.P.box.w + o);
      g += `<path d="M${X(x1)} ${Z(cz + 0.08)}L${X(x2)} ${Z(cz)}" stroke="${E.roof.c}" stroke-width="5"/>` + T(X((x1 + x2)/2), Z(cz + 0.08) - 6, 'กันสาด / ชายคา', {fs:10, c:'#4b5563'}); }
    for (const v of L.P.inv){ g += `<rect x="${X(v.x)}" y="${Z(L.top + L.c.top)}" width="${v.w*s}" height="${L.c.top*s}" fill="${E.clr.c2}" fill-opacity=".45" stroke="${E.clr.c}" stroke-dasharray="3 2"/>`;
      g += B(v.x, L.bottom, v.w, L.h, E.inv.c, '#4c2ab3', 'rx="3"') + T(X(v.x + v.w/2), Z(L.bottom + L.h/2) + 4, 'INV' + (L.n > 1 ? v.i : ''), {fs:Math.min(11, v.w*s/3.2), c:'#fff', w:700}); }
    const b = L.P.box; g += B(b.x, b.z, b.w, b.h, E.sbox.c, E.sbox.c, 'rx="2"') + T(X(b.x + b.w/2), Z(b.z + b.h/2) + 4, 'SB', {fs:10, c:'#fff', w:700});
    // รางวายเวย์ + สายลงราง
    const ww = L.P.ww;
    for (const v of L.P.inv) for (const f of [0.25, 0.5, 0.75]) g += `<path d="M${X(v.x + v.w*f)} ${Z(L.bottom)}V${Z(ww.z + ww.h)}" stroke="#1f2937" stroke-width="1.6"/>`;
    g += `<path d="M${X(b.x + b.w/2)} ${Z(b.z)}V${Z(ww.z + ww.h)}" stroke="#1f2937" stroke-width="1.6"/>`;
    g += B(ww.x, ww.z, ww.len, ww.h, E.ww.c2, E.ww.c);
    if (ww.rx != null){ g += B(ww.rx, ww.z, Q().resWW.w, ww.rTop - ww.z, E.ww.c2, E.ww.c);
      g += T(X(ww.rx + Q().resWW.w) + 9, Z((ww.z + ww.rTop)/2), L.ext ? 'ขึ้นฝ้า → กล่องที่ตู้เมน' : 'ขึ้นฝ้า → ตู้เมนบ้าน', {fs:9.5, c:'#334155', a:'middle', r:-90}); }
    g += T(X(ww.x + ww.len/2), Z(ww.z) + 13, `รางวายเวย์ ${f2(ww.len)} ม.${ww.rx != null ? ` + แนวตั้ง ${f2(ww.rTop - ww.z)} ม.` : ''}`, {fs:9.5, c:E.ww.c, w:700});
    g += `<path d="M${X(0)} ${Z(L.op)}H${X(L.W)}" stroke="#2563eb" stroke-width="1" stroke-dasharray="2 3"/>` + dimV(X(b.x + b.w + L.rW) + (L.riser ? 30 : 14), Z(L.op), Z(0), `ระดับใช้งาน ${f2(L.op)}`);
    const v0 = L.P.inv[0];
    if (v0){ g += dimV(X(v0.x) - 8, Z(L.bottom), Z(0), f2(L.bottom)) + dimV(X(v0.x) - 8, Z(L.top), Z(L.bottom), f2(L.h)) + T(X(v0.x + v0.w/2), Z(L.top + L.c.top/2) + 4, `≥${f2(L.c.top)}`, {fs:9.5, c:'#166534'});
      if (L.P.inv.length > 1 || b) g += dimH(X(v0.x + v0.w), X(L.P.inv[1] ? L.P.inv[1].x : b.x), Z(L.top) - 6, f2(L.c.side), true); }
    if (L.ext){ const ex = L.W + 0.35, [ew, eh] = L.ext; g += `<path d="M${X(L.W + 0.15)} ${Z(0)}V${Z(Hm - 0.3)}" stroke="#94a3b8" stroke-dasharray="2 4"/>`;
      g += B(ex, 1.3, ew, eh, E.ext.c2, E.ext.c, 'rx="2"') + T(X(ex + ew/2), Z(1.3) + 13, 'กล่องเพิ่ม', {fs:9.5, c:E.ext.c, w:700}) + T(X(ex + ew/2), Z(1.3 + eh) - 5, 'ที่ตู้เมนบ้าน', {fs:9.5, c:E.ext.c, w:700}); }
    if (L.AH > 0){ const ok = L.AH >= L.needH - 1e-6, col = ok ? '#166534' : '#dc2626';
      g += `<path d="M${X(-0.3)} ${Z(L.AH)}H${X(L.W)}" stroke="${col}" stroke-width="1.5" stroke-dasharray="7 4"/>` + T(X(L.W), Z(L.AH) - 4, `ความสูงที่ใช้ได้ ${f2(L.AH)} ม.${ok ? '' : ' (ไม่พอ)'}`, {fs:10, c:col, a:'end', w:700}); }
    g += dimH(X(0), X(L.W), Hp - 12, `${f2(L.W)} ม.`, true) + T(Wp - 6, 14, 'รูปด้านผนัง — อินเวอร์เตอร์และตู้โซลาร์วางข้างกัน', {fs:10.5, c:'#6b7785', a:'end'});
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wp.toFixed(1)} ${Hp.toFixed(1)}" width="100%" font-family="Sarabun, sans-serif">${g}</svg>`;
  }
  function plan(L, px = 640){
    if (!L) return '';
    if (L.cat === 'res') return planRes(L, px);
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

  // ความสูงหลังคาที่ตำแหน่ง x (0..W) — arch: พาราโบลา ชายคาเท่ากัน 2 ข้าง ยอดกลาง · shed: ไม่ลาดตาม x (ลาดตามความลึก ใช้ roofY)
  function roofZ(L, o){ const lo = L.roofLo, hi = L.roofHi, span = L.W + 2*o;
    return L.roofT === 'arch' ? x => { const t = (x + o)/span*2 - 1; return lo + (hi - lo)*(1 - t*t); } : () => lo; }
  // shed: ความสูงที่ระยะ y จากด้านหน้า (y = 0 หน้า ต่ำ → y = D หลังชิดผนัง สูง)
  function roofY(L, o){ const lo = L.roofLo, hi = L.roofHi, dep = L.D + 2*o; return y => lo + (hi - lo)*(y + o)/dep; }

  /* ---------- รูปด้านหน้า (ด้าน A) ---------- */
  function elev(L, px = 640){
    if (!L) return '';
    if (L.cat === 'res') return elevRes(L, px);
    const u = ++sid, E = EQ(), q = {...Q(), frameH:L.frameH, roofLo:L.roofLo, roofHi:L.roofHi}, pad = 46,
      Hm = Math.max(L.type === 'out' ? q.roofHi + 0.2 : Math.max(q.fenceH, q.frameH) + 0.3, L.AH > 0 ? L.AH + 0.2 : 0);
    const s = Math.min((px - 2*pad)/L.W, 300/Hm), Wp = L.W*s + 2*pad, Hp = Hm*s + 2*pad + 10;
    const X = x => pad + x*s, Z = z => pad + (Hm - z)*s;
    const B = (x, z, w, h, fill, st, ex = '') => `<rect x="${X(x)}" y="${Z(z + h)}" width="${w*s}" height="${h*s}" fill="${fill}" stroke="${st}" ${ex}/>`;
    let g = `<defs><pattern id="cl2-${u}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0l8 8M8 0L0 8" stroke="${E.fence.c}" stroke-width=".5" stroke-opacity=".6"/></pattern></defs><rect width="${Wp}" height="${Hp}" fill="#fff"/>`;
    g += `<path d="M${X(-0.3)} ${Z(0)}H${X(L.W + 0.3)}" stroke="#16202c" stroke-width="2"/>`;
    g += B(0, 0, L.W, q.fenceH, `url(#cl2-${u})`, E.fence.c, 'stroke-dasharray="5 3"');
    if (L.type === 'out'){ const o = q.roofOver, z = roofZ(L, o), arch = L.roofT === 'arch';
      g += arch ? `<path d="M${X(-o)} ${Z(q.roofLo)}Q${X(L.W/2)} ${Z(2*q.roofHi - q.roofLo)} ${X(L.W + o)} ${Z(q.roofLo)}" fill="none" stroke="${E.roof.c}" stroke-width="5"/>`
        // มองจากด้านหน้า: ขอบหน้าต่ำ (เส้นหนา) + ขอบหลังชิดผนังสูง (เส้นบาง) — หลังคาลาดเข้าหาผู้มอง
        : `<path d="M${X(-o)} ${Z(q.roofHi)}H${X(L.W + o)}" stroke="${E.roof.c}" stroke-width="1.5" stroke-dasharray="6 3"/><path d="M${X(-o)} ${Z(q.roofHi)}L${X(-o)} ${Z(q.roofLo)}M${X(L.W + o)} ${Z(q.roofHi)}L${X(L.W + o)} ${Z(q.roofLo)}" stroke="${E.roof.c}" stroke-width="1.5"/><path d="M${X(-o)} ${Z(q.roofLo)}H${X(L.W + o)}" stroke="${E.roof.c}" stroke-width="5"/>`;
      g += `<path d="M${X(0)} ${Z(0)}V${Z(z(0))}M${X(L.W)} ${Z(0)}V${Z(z(L.W))}" stroke="${E.roof.c}" stroke-width="3"/>`;
      g += T(X(L.W/2), Z(q.roofHi) - 8, arch ? 'หลังคาเมทัลชีททรงโค้ง' : `หลังคาเมทัลชีทเพิงหมาแหงน — สูงชิดผนัง ลาดลงด้านหน้า ${SHED_DEG}°`, {fs:10.5, c:'#4b5563'}); }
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
    if (L.AH > 0){ const ok = L.AH >= (L.type === 'out' ? q.roofHi : Math.max(q.frameH, L.top + L.c.top)) - 1e-6, col = ok ? '#166534' : '#dc2626';
      g += `<path d="M${X(-0.3)} ${Z(L.AH)}H${X(L.W + 0.3)}" stroke="${col}" stroke-width="1.5" stroke-dasharray="7 4"/>` + T(X(L.W + 0.3), Z(L.AH) - 4, `ความสูงที่ใช้ได้ ${f2(L.AH)} ม.${ok ? '' : ' (ไม่พอ)'}`, {fs:10, c:col, a:'end', w:700}); }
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

  return {layout, assess, plan, elev, roofZ, roofY, SLOTS, photos, shrink, SHED_DEG};
})();
