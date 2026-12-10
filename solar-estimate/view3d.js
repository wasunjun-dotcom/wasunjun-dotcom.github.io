// ภาพ 3 มิติ: พื้นภาพดาวเทียม + อาคารทรงกล่องตามเส้นที่ขีด + แผง (InstancedMesh) + อินเวอร์เตอร์
window.V3 = (() => {
  let rnd, scene, cam, ctl, host, ground, satTex = null, satOn = true, key = '', box = null, buildNo = 0, satP = Promise.resolve(), roomC = null, G = null, bMesh = {}, modMesh = null;
  const ok = () => window.THREE && THREE.OrbitControls, EQ = window.EQUIP;
  function init(){
    host = document.getElementById('d3host');
    rnd = new THREE.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
    rnd.setPixelRatio(Math.min(devicePixelRatio, 2)); rnd.shadowMap.enabled = true; rnd.outputEncoding = THREE.sRGBEncoding; rnd.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(rnd.domElement);
    scene = new THREE.Scene(); scene.background = new THREE.Color(0xcfe0f0);
    cam = new THREE.PerspectiveCamera(45, 1, 0.3, 8000);
    ctl = new THREE.OrbitControls(cam, rnd.domElement); ctl.enableDamping = true; ctl.maxPolarAngle = Math.PI*0.495;
    new ResizeObserver(resize).observe(host);
    (function loop(){ requestAnimationFrame(loop); if (!host.offsetWidth) return; ctl.update(); rnd.render(scene, cam); })();
  }
  function resize(){ const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; rnd.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); }
  const shape = pts => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); return s; };
  function extrude(pts, h, base, color, op=1){
    const g = new THREE.ExtrudeGeometry(shape(pts), {depth:h, bevelEnabled:false}); g.rotateX(-Math.PI/2);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color, roughness:0.85, transparent:op < 1, opacity:op}));
    m.position.y = base; m.castShadow = m.receiveShadow = true; scene.add(m); return m;
  }
  // อาคารหลังคาจั่ว/เพิง: ผนังสูงถึงชายคา, หลังคา 2 ระนาบแยกที่สัน (y = yr ในกรอบหมุน) ลาดตามมุมที่กำหนด
  const rot = (p, a) => [p[0]*Math.cos(a) - p[1]*Math.sin(a), p[0]*Math.sin(a) + p[1]*Math.cos(a)];
  const hipZ = (h, p) => h.base + h.k*Math.max(0, Math.min(...h.E.map(e => e.n[0]*(p[0]-e.p[0]) + e.n[1]*(p[1]-e.p[1]))));
  const roofAt = (L, p) => L?.gab ? L.gab.top - L.gab.k*Math.abs(rot(p, -L.gab.ang)[1] - L.gab.yr) : L?.hip ? hipZ(L.hip, p) : +L?.a.height || 0;
  // อาคารหลังคาปั้นหยา: ผนังสูงเท่าชายคาทุกด้าน + หลังคาระนาบละขอบ
  // คานยาว (ครอบสัน/ครอบตะเข้) ระหว่างจุด 3 มิติ A → B
  function bar(A, B, wd, ht, color){ const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), len = a.distanceTo(b); if (len < 0.05) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(wd, ht, len), new THREE.MeshStandardMaterial({color, roughness:0.6, metalness:0.2}));
    m.position.copy(a).add(b).multiplyScalar(0.5); m.lookAt(b); m.castShadow = true; scene.add(m); }
  /* อาคารหลังคาลาด: walls = [u, v, z_u, z_v] (ผนังจากพื้นถึงขอบหลังคา), faces = ระนาบหลังคา (รูปบนแปลน), zf = ความสูงผิวหลังคา
     แต่ละระนาบใส่เฉดสีตามทิศที่หัน (เห็นรูปทรงชัดแม้หลังคาลาดน้อย) + ครอบสัน/ตะเข้ สีเข้ม ตรงเส้นที่ 2 ระนาบชนกัน */
  function slopedBuilding(walls, faces, zf){ const V = [], C = [], w = (p, z) => [p[0], z, -p[1]];
    const put = (pts, c) => { for (const p of pts){ V.push(...p); C.push(c.r, c.g, c.b); } }, wc = new THREE.Color(0xe7e9ec);
    for (const [u, v, zu, zv] of walls) put([w(u, 0), w(v, 0), w(v, zv), w(u, 0), w(v, zv), w(u, zu)], wc);
    const seen = {}, caps = [], K = p => p[0].toFixed(2) + ',' + p[1].toFixed(2);
    for (const F of faces){ const P3 = F.map(p => w(p, zf(p)));
      let nx = 0, ny = 0, nz = 0; P3.forEach((a, i) => { const b = P3[(i+1) % P3.length]; nx += (a[1]-b[1])*(a[2]+b[2]); ny += (a[2]-b[2])*(a[0]+b[0]); nz += (a[0]-b[0])*(a[1]+b[1]); });
      if (ny < 0){ nx = -nx; nz = -nz; }
      const hl = Math.hypot(nx, nz), d = hl > 1e-9 ? (nx*0.5 + nz*0.87)/hl : 0;   // แสงจากทิศใต้ค่อนตะวันออก
      const col = new THREE.Color(0xaab7c4).multiplyScalar(0.8 + 0.2*d);
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(F.map(p => new THREE.Vector2(p[0], p[1])), [])) put([P3[a], P3[b], P3[c]], col);
      F.forEach((p, i) => { const q = F[(i+1) % F.length], k = [K(p), K(q)].sort().join('|'); if (k.split('|')[0] === k.split('|')[1]) return;
        if (seen[k]) caps.push([p, q]); else seen[k] = 1; }); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color:0xffffff, vertexColors:true, roughness:0.85, side:THREE.DoubleSide}));
    m.castShadow = m.receiveShadow = true; scene.add(m);
    for (const [p, q] of caps) bar(w(p, zf(p) + 0.06), w(q, zf(q) + 0.06), 0.35, 0.1, 0x5f6b78);   // ครอบสัน / ครอบตะเข้
    return m; }
  // อาคารหลังคาปั้นหยา: ผนังสูงเท่าชายคาทุกด้าน + หลังคาระนาบละขอบ
  function hipRoof(L){ const h = L.hip;
    return slopedBuilding(L.poly.map((p, i) => [p, L.poly[(i+1) % L.poly.length], h.base, h.base]), h.faces, p => hipZ(h, p)); }
  function gable(L){ const g = L.gab, poly = L.poly, R_ = p => rot(p, -g.ang), z = p => g.top - g.k*Math.abs(R_(p)[1] - g.yr), walls = [];
    // ผนัง: แบ่งขอบตรงจุดข้ามสันเพื่อให้ขอบบนหักตามจั่ว
    poly.forEach((p, i) => { const q = poly[(i+1) % poly.length], yp = R_(p)[1] - g.yr, yq = R_(q)[1] - g.yr;
      const parts = yp*yq < 0 ? (s => { const x = [p[0] + (q[0]-p[0])*s, p[1] + (q[1]-p[1])*s]; return [[p, x], [x, q]]; })(yp/(yp - yq)) : [[p, q]];
      for (const [u, v] of parts) walls.push([u, v, z(u), z(v)]); });
    // หลังคา: ตัดรูปเป็น 2 ฝั่งของสัน (ผิวเรียบเป็นระนาบ)
    const clip = sgn => { const out = [];
      poly.forEach((p, i) => { const q = poly[(i+1) % poly.length], dp = sgn*(R_(p)[1] - g.yr), dq = sgn*(R_(q)[1] - g.yr);
        if (dp >= 0) out.push(p); if (dp*dq < 0){ const s = dp/(dp - dq); out.push([p[0] + (q[0]-p[0])*s, p[1] + (q[1]-p[1])*s]); } }); return out; };
    return slopedBuilding(walls, [clip(-1), clip(1)].filter(f => f.length >= 3), z); }
  // กลุ่มของห้อง/ผนังอินเวอร์เตอร์: พิกัดภายใน x = แนวยาว, y = ลึก (ด้านหลัง y = D ชิดผนังอาคาร)
  // มีจุดที่จิ้มบนแผนที่ (R.place) → ย้าย+หมุนไปตรงนั้น · ไม่มี → วางนอกมุมตะวันตกเฉียงใต้ของพื้นที่แรกแบบเดิม
  function roomGroup(R, p0, AW, AD){ G = new THREE.Group(); const p = R.place;
    if (p){ G.position.set(p.O[0], 0, -p.O[1]); G.rotation.y = p.ang; } else G.position.set(p0[0] - 3 - AW, 0, -(p0[1] - 3 - AD));
    scene.add(G); G.updateMatrixWorld(true); return G; }
  function roomFocus(R, cx, cy, s){ const c = G.localToWorld(new THREE.Vector3(cx, 0, -cy)), f = new THREE.Vector3(0, 0, 1).applyQuaternion(G.quaternion);
    const p = R.place;
    return {x:c.x, z:c.z, s, fx:f.x, fz:f.z, indoor:!!p?.indoor, hostId:p?.hostId}; }
  // มุมมองห้อง INV ในอาคาร: ทำอาคารและแผงบนหลังคาให้โปร่ง เพื่อมองทะลุเข้าไปเห็นจุดติดตั้ง
  function cutaway(on){ for (const [id, m] of Object.entries(bMesh)){ const x = !!(on && roomC?.indoor && id === String(roomC.hostId));
      m.material.transparent = x; m.material.opacity = x ? 0.22 : 1; m.material.depthWrite = !x; m.castShadow = !x; m.material.needsUpdate = true; if (m.userData.ed) m.userData.ed.visible = x; }
    if (modMesh){ const x = !!(on && roomC?.indoor); modMesh.material.transparent = x; modMesh.material.opacity = x ? 0.18 : 1; modMesh.material.depthWrite = !x; modMesh.material.needsUpdate = true; } }
  function build(R, S){
    while (scene.children.length) scene.remove(scene.children[0]);
    bMesh = {}; modMesh = null;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6b7785, 0.75));
    const sun = new THREE.DirectionalLight(0xffffff, 0.85); scene.add(sun);
    const P = R.P, all = S.areas.flatMap(a => a.pts).map(P.xy);
    const xs = all.map(p => p[0]), ys = all.map(p => p[1]), pad = 25;
    box = {x0:Math.min(...xs)-pad, x1:Math.max(...xs)+pad, y0:Math.min(...ys)-pad, y1:Math.max(...ys)+pad};
    const W = box.x1-box.x0, H = box.y1-box.y0, cx = (box.x0+box.x1)/2, cy = (box.y0+box.y1)/2, size = Math.max(W, H);
    sun.position.set(cx + size*0.3, size*1.2, -cy + size*0.6); sun.target.position.set(cx, 0, -cy); scene.add(sun.target);
    sun.castShadow = true; Object.assign(sun.shadow.camera, {left:-size, right:size, top:size, bottom:-size, near:1, far:size*4}); sun.shadow.mapSize.set(2048, 2048);
    // ground with satellite texture
    const gg = new THREE.PlaneGeometry(W, H); gg.rotateX(-Math.PI/2);
    ground = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({color:0x9aa7a0, roughness:1})); ground.position.set(cx, 0, -cy); ground.receiveShadow = true; scene.add(ground);
    const ll0 = P.ll([box.x0, box.y0]), ll1 = P.ll([box.x1, box.y1]);
    satTex = null; const myBuild = ++buildNo;
    satP = window.satCanvas({w:ll0[1], s:ll0[0], e:ll1[1], n:ll1[0]}, 2048).then(sat => { if (!sat.ok || myBuild !== buildNo) return;
      const t = new THREE.CanvasTexture(sat.cv); t.anisotropy = 8; t.encoding = THREE.sRGBEncoding; satTex = t; applySat(); });
    // buildings
    const height = {}, ZA = roofAt;
    for (const L of R.areas){ const a = L.a, h = +a.height || 0; height[a.id] = h;
      if (h > 0){ const m = bMesh[a.id] = L.gab ? gable(L) : L.hip ? hipRoof(L) : extrude(L.poly, h, 0, a.mount === 'metal' ? 0xd9dde2 : 0xcfc9bf);
        const ed = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({color:0x1f2a44})); ed.position.copy(m.position); ed.visible = false; m.userData.ed = ed; scene.add(ed); }
      else extrude(L.poly, 0.05, 0, 0x8c9a7a); }
    // obstacles: sit on the roof that contains them
    for (const a of S.areas.filter(x => x.kind === 'ex')){ const pts = a.pts.map(P.xy);
      const c = pts.reduce((s, p) => [s[0] + p[0]/pts.length, s[1] + p[1]/pts.length], [0, 0]);
      const host_ = R.areas.find(L => pip(c, L.poly)), base = host_ ? ZA(host_, c) : 0, h = Math.max(+a.h || 0, 0.05);
      if (a.ot === 'sky') extrude(pts, 0.06, base, 0x8fd0ff, 0.75);                       // สกายไลท์: เรียบไปกับหลังคา
      else if (a.ot === 'jack'){ extrude(pts, h, base, 0xb9c2cb); extrude(pts, 0.12, base + h, 0x8a96a3); }   // แจ็คหลังคา: ยกเป็นสเต็ป + หลังคาบน
      else if (a.ot === 'box') extrude(pts, h, base, 0x9a9da2);   // กล่อง: ปล่องลิฟต์/ห้องเครื่อง/ถังน้ำ
      else if (a.ot === 'tree'){ const w = Math.max(+a.w || 3, 0.5), trunk = Math.max(h - w*0.8, 0.6);
        const tg = new THREE.CylinderGeometry(0.15, 0.22, trunk, 8), tm = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({color:0x6b4a2b, roughness:1}));
        tm.position.set(c[0], base + trunk/2, -c[1]); tm.castShadow = true; scene.add(tm);
        const cg = new THREE.SphereGeometry(w/2, 14, 10); cg.scale(1, Math.max((h - trunk)/w, 0.5), 1);
        const cm = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({color:0x3f7d3a, roughness:0.9}));
        cm.position.set(c[0], base + trunk + Math.max(h - trunk, w*0.5)/2, -c[1]); cm.castShadow = cm.receiveShadow = true; scene.add(cm); }
      else extrude(pts, 0.8, base, 0xc0504d, 0.9); }
    // modules
    const on = R.mods.filter(m => m.on), mod = R.mod;
    if (on.length){
      const geo = new THREE.BoxGeometry(1, 0.04, 1), mat = new THREE.MeshStandardMaterial({color:EQ.pv.c, metalness:0.35, roughness:0.35});
      const inst = new THREE.InstancedMesh(geo, mat, on.length); inst.castShadow = true; inst.receiveShadow = true;
      const o = new THREE.Object3D(), Lmap = Object.fromEntries(R.areas.map(L => [L.a.id, L]));
      on.forEach((m, i) => { const L = Lmap[m.ai]; o.position.set(m.c[0], m.z, -m.c[1]); o.rotation.set(m.tl ?? L.t, m.ang ?? L.ang, 0, 'YXZ');
        o.scale.set(L.mw - 0.01, 1, L.ml - 0.01); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); });
      scene.add(inst); modMesh = inst;
      // supports for ground / flat mounts
      const legs = on.filter(m => { const L = Lmap[m.ai]; return L.a.mount !== 'metal'; }).flatMap(m => { const L = Lmap[m.ai], an = m.ang ?? L.ang, e = L.ml*0.4, p = s => ({ai:m.ai, z:m.z + s*e*Math.sin(L.t), c:[m.c[0] - s*e*Math.cos(L.t)*Math.sin(an), m.c[1] + s*e*Math.cos(L.t)*Math.cos(an)]});
        return [...(m.i === 0 ? [p(-1)] : []), ...(m.i === L.n - 1 ? [p(1)] : [])]; });   // ขาหน้า + ขาหลัง
      if (legs.length){ const lg = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1, 0.06), new THREE.MeshStandardMaterial({color:0x9097a0, metalness:0.5}), legs.length);
        legs.forEach((m, i) => { const L = Lmap[m.ai], base = +L.a.height || 0, top = m.z - base; o.position.set(m.c[0], base + top/2, -m.c[1]); o.rotation.set(0, 0, 0); o.scale.set(1, top, 1); o.updateMatrix(); lg.setMatrixAt(i, o.matrix); });
        scene.add(lg); }
    }
    // งานเสริมบนหลังคา: ทางเดิน / รางสายไฟ / ท่อน้ำ / ราวกันตก
    const mats = {}, matOf = (c, m=0.3) => mats[c] ??= new THREE.MeshStandardMaterial({color:c, metalness:m, roughness:0.6});
    const seg = (a, b, y, w, h, color) => { const dx = b[0]-a[0], dy = b[1]-a[1], len = Math.hypot(dx, dy); if (len < 0.05) return;
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, h, w), matOf(color)); m.position.set((a[0]+b[0])/2, y, -(a[1]+b[1])/2);
      m.rotation.y = Math.atan2(dy, dx); m.castShadow = true; scene.add(m); };
    const RS = window.ROOF_SPEC || {guardPost:3, guardH:1.1};
    // เส้นตรงที่ปลายสูงไม่เท่ากัน (ราวกันตกตามแนวลาดหลังคา)
    const seg3 = (a, b, za, zb, w, color) => { const A = new THREE.Vector3(a[0], za, -a[1]), B = new THREE.Vector3(b[0], zb, -b[1]), len = A.distanceTo(B); if (len < 0.05) return;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, w, len), matOf(color)); m.position.copy(A).add(B).multiplyScalar(0.5); m.lookAt(B); m.castShadow = true; scene.add(m); };
    for (const L of R.areas){ const f = L.feat || {}, za = p => ZA(L, p), mid = l => [(l[0][0]+l[1][0])/2, (l[0][1]+l[1][1])/2];
      if (f.walk) seg(f.walk[0], f.walk[1], za(mid(f.walk)) + 0.1, 0.4, 0.04, EQ.walk.c);
      if (f.tray) seg(f.tray[0], f.tray[1], za(mid(f.tray)) + 0.2, 0.1, 0.1, EQ.tray.c);
      if (f.pipe) seg(f.pipe[0], f.pipe[1], za(mid(f.pipe)) + 0.08, 0.04, 0.04, EQ.pipe.c);
      if (f.life){ const [p, q] = f.life, base = za(mid(f.life)), H = RS.lifeH || 0.45, len = Math.hypot(q[0]-p[0], q[1]-p[1]), k = Math.max(1, Math.ceil(len/(RS.lifePost || 10)));
        seg(p, q, base + 0.12 + H, 0.025, 0.025, EQ.life.c);
        for (let j = 0; j <= k; j++){ const x = p[0] + (q[0]-p[0])*j/k, y = p[1] + (q[1]-p[1])*j/k;
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, H, 0.06), matOf(EQ.life.c, 0.5)); m.position.set(x, base + 0.12 + H/2, -y); scene.add(m); } }
      if (f.guard){ const P_ = f.guard, posts = [];
        // แบ่งขอบตรงจุดที่ข้ามสัน แล้วเดินราวตามแนวลาดหลังคา
        const cut = (p, q) => { if (!L.gab) return [[p, q]]; const g = L.gab, yp = rot(p, -g.ang)[1] - g.yr, yq = rot(q, -g.ang)[1] - g.yr;
          if (yp*yq >= 0) return [[p, q]]; const s = yp/(yp - yq), x = [p[0] + (q[0]-p[0])*s, p[1] + (q[1]-p[1])*s]; return [[p, x], [x, q]]; };
        P_.forEach((p, i) => { const q = P_[(i+1) % P_.length], len = Math.hypot(q[0]-p[0], q[1]-p[1]), k = Math.max(1, Math.ceil(len/RS.guardPost));
          for (const [u, v] of cut(p, q)){ const zu = za(u), zv = za(v);
            seg3(u, v, zu + RS.guardH, zv + RS.guardH, 0.05, EQ.guard.c); seg3(u, v, zu + RS.guardH/2, zv + RS.guardH/2, 0.04, EQ.guard.c); }
          for (let j = 0; j < k; j++) posts.push([p[0] + (q[0]-p[0])*j/k, p[1] + (q[1]-p[1])*j/k]); });
        const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, RS.guardH, 0.06), matOf(EQ.guard.c), posts.length), o2 = new THREE.Object3D();
        posts.forEach((p, i) => { o2.position.set(p[0], za(p) + RS.guardH/2, -p[1]); o2.updateMatrix(); pm.setMatrixAt(i, o2.matrix); }); scene.add(pm); }
    }
    // ห้องอินเวอร์เตอร์ (ผังจาก room.js) วางนอกมุมตะวันตกเฉียงใต้ของพื้นที่แรก
    roomC = null; G = null;
    const buildRoom = R => {   // R = ทั้งโครงการ หรือ อาคารเดียว (ห้อง INV แยกตามอาคาร)
    if (R.room && R.room.cat === 'res'){ const L = R.room, p0 = R.areas[0].poly.reduce((b, p) => (p[0]+p[1] < b[0]+b[1] ? p : b));
      // บ้านพักอาศัย: ผนัง (แนว x) อุปกรณ์ติดผนังหันออกทาง y = 0
      const AW = Math.max(L.AW, L.W), AD = Math.max(L.AD, L.D), ox = 0, oy = 0, wy = AD; roomGroup(R, p0, AW, AD);
      const bx = (x, y, z, w, d, h, color, o = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
          o.op ? new THREE.MeshStandardMaterial({color, transparent:true, opacity:o.op, roughness:0.8, side:THREE.DoubleSide, depthWrite:false}) : matOf(color, o.metal ?? 0.3));
        m.position.set(ox + x + w/2, z + h/2, -(oy + y + d/2)); m.castShadow = !o.op; m.receiveShadow = true; G.add(m); return m; };
      const tag = (txt, x, y, z, w, bg) => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d');
        g.fillStyle = bg; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.font = '700 60px Sarabun, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 68, 240);
        const t = new THREE.CanvasTexture(cv), lw = Math.min(w*0.9, 0.5); t.encoding = THREE.sRGBEncoding;
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(lw, lw/2), new THREE.MeshBasicMaterial({map:t})); pl.position.set(ox + x, z, -(oy + y) + 0.006); G.add(pl);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:t, depthTest:false})); sp.scale.set(0.5, 0.25, 1); sp.renderOrder = 10; sp.position.set(ox + x, z + 0.55, -(oy + y)); G.add(sp); };
      bx(0, 0, 0, AW, AD, 0.02, 0xc3cad3, {op:0.6});
      const wallH = Math.max(L.needH + 0.4, 2.6); bx(-0.3, wy, 0, AW + 0.6, 0.2, wallH, EQ.wall.c2);
      const oyE = AD - L.D;
      for (const v of L.P.inv){ bx(v.x, v.y + oyE, L.bottom, v.w, v.d, L.h, EQ.inv.c, {metal:0.2}); tag('INV' + (L.n > 1 ? v.i : ''), v.x + v.w/2, v.y + oyE, L.bottom + L.h*0.55, v.w, '#4c2ab3'); }
      const b = L.P.box; bx(b.x, b.y + oyE, b.z, b.w, b.d, b.h, EQ.sbox.c); tag('SB', b.x + b.w/2, b.y + oyE, b.z + b.h*0.6, b.w, EQ.sbox.c);
      for (const c of L.P.clr) bx(c[0], c[1] + oyE, 0.03, c[2], c[3], 0.01, EQ.clr.c, {op:0.35});
      const ww = L.P.ww, WWs = window.ROOM_SPEC.resWW;               // รางวายเวย์ใต้อุปกรณ์ + แนวตั้งขึ้นฝ้า
      bx(ww.x, AD - ww.d, ww.z, ww.len, ww.d, ww.h, EQ.ww.c, {metal:0.5});
      if (ww.rx != null) bx(ww.rx, AD - ww.d, ww.z, WWs.w, ww.d, ww.rTop - ww.z, EQ.ww.c, {metal:0.5});
      if (L.type === 'out'){ const o = window.ROOM_SPEC.canopyOver, x1 = Math.max(-0.2, L.c.side - o), x2 = b.x + b.w + o, dd = Math.max(L.d, b.d) + o;
        bx(x1, wy - dd, L.top + L.c.top, x2 - x1, dd, 0.04, EQ.roof.c2, {metal:0.4}); }
      roomC = roomFocus(R, AW/2, AD/2, Math.max(AW, 3));
    }
    else if (R.room){ const L = R.room, q = {...window.ROOM_SPEC, frameH:L.frameH, roofLo:L.roofLo, roofHi:L.roofHi}, p0 = R.areas[0].poly.reduce((b, p) => (p[0]+p[1] < b[0]+b[1] ? p : b));
      const AW = Math.max(L.AW, L.W), AD = Math.max(L.AD, L.D), ox = 0, oy = 0, base = L.type === 'out' ? 0.1 : 0.02; roomGroup(R, p0, AW, AD);
      const bx = (x, y, z, w, d, h, color, o = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
          o.op ? new THREE.MeshStandardMaterial({color, transparent:true, opacity:o.op, roughness:0.8, side:THREE.DoubleSide, depthWrite:false}) : matOf(color, o.metal ?? 0.3));
        m.position.set(ox + x + w/2, z + h/2, -(oy + y + d/2)); m.castShadow = !o.op; m.receiveShadow = true; G.add(m); return m; };
      if (AW > L.W + 0.05 || AD > L.D + 0.05) bx(0, 0, 0, AW, AD, 0.01, 0xc3cad3, {op:0.6});   // พื้นที่ว่างที่มี (สีเทา)
      if (L.type === 'out') bx(0, 0, 0, L.W, L.D, 0.1, 0xb9b4aa);
      else bx(0, 0, 0, L.W, L.D, 0.02, 0xd6d9de);
      // รั้วเชนลิงก์ (แผงโปร่ง + เสา) เว้นช่องประตูด้านหน้า
      const fH = q.fenceH, [dx, dw] = L.P.door, fc = EQ.fence.c, side = (x1, y1, x2, y2) => { const len = Math.hypot(x2-x1, y2-y1); if (len < 0.05) return;
        const along = Math.abs(x2 - x1) > Math.abs(y2 - y1);
        bx(Math.min(x1, x2), Math.min(y1, y2), base, along ? len : 0.02, along ? 0.02 : len, fH, EQ.fence.c2, {op:0.28});
        const k = Math.max(1, Math.ceil(len/2.5)); for (let i = 0; i <= k; i++){ const t = i/k; bx(x1 + (x2-x1)*t - 0.025, y1 + (y2-y1)*t - 0.025, base, 0.05, 0.05, fH, fc, {metal:0.5}); }
        bx(Math.min(x1, x2) - 0.01, Math.min(y1, y2) - 0.01, base + fH - 0.03, along ? len : 0.03, along ? 0.03 : len, 0.03, fc); };
      side(0, 0, dx, 0); side(dx + dw, 0, L.W, 0); side(0, 0, 0, L.D); side(L.W, 0, L.W, L.D); side(0, L.D, L.W, L.D);
      bx(dx + 0.02, -0.02, base, dw - 0.04, 0.03, fH - 0.05, EQ.fence.c2, {op:0.45});
      // หลังคาเพิงหมาแหงน (สูงชิดผนังอาคาร ลาดลงด้านหน้า 5°)
      // หลังคาทรงโค้ง (arch): ต่อแผ่นสั้น ๆ ตามโค้งพาราโบลา ชายคา 2 ข้างเท่ากัน
      if (L.type === 'out'){ const o = q.roofOver, span = L.W + 2*o, zAt = window.ROOM.roofZ(L, o), mat = new THREE.MeshStandardMaterial({color:EQ.roof.c2, metalness:0.4, roughness:0.5, side:THREE.DoubleSide});
        const arch = L.roofT === 'arch', zY = window.ROOM.roofY ? window.ROOM.roofY(L, o) : () => L.roofLo;
        if (arch) for (let i = 0; i < 16; i++){ const xa = -o + span*i/16, xb = -o + span*(i + 1)/16, za = zAt(xa), zb = zAt(xb);
          const rf = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(xb - xa, zb - za) + 0.01, 0.04, L.D + 2*o), mat);
          rf.position.set(ox + (xa + xb)/2, (za + zb)/2, -(oy + L.D/2)); rf.rotation.z = Math.atan2(zb - za, xb - xa); rf.castShadow = true; G.add(rf); }
        else { // เพิง: สูงด้านหลัง (y = D ชิดผนังอาคาร) ลาดลงด้านหน้า (y = 0 ประตู)
          const dep = L.D + 2*o, rise = L.roofHi - L.roofLo, rf = new THREE.Mesh(new THREE.BoxGeometry(span, 0.04, Math.hypot(dep, rise) + 0.01), mat);
          rf.position.set(ox + L.W/2, (L.roofLo + L.roofHi)/2, -(oy + L.D/2)); rf.rotation.x = Math.atan2(rise, dep); rf.castShadow = true; G.add(rf); }
        const nx = Math.max(1, Math.ceil(L.W/q.roofPost));
        for (let i = 0; i <= nx; i++){ const x = L.W*i/nx; for (const y of [0, L.D]) bx(x - 0.05, y - 0.05, 0, 0.1, 0.1, (arch ? zAt(x) : zY(y)) - 0.02, EQ.roof.c, {metal:0.5}); } }
      // โครงเหล็กรางน้ำ: เสา + ราง 2 ชั้นต่อด้าน
      const fl = L.fEnd - L.x0, k = Math.max(1, Math.ceil(fl/q.postEvery));
      for (const [fx, fy, fw, fd] of L.P.frame){
        for (let i = 0; i <= k; i++) bx(fx + fw*i/k - 0.05, fy, base, 0.1, fd, q.frameH, EQ.frame.c, {metal:0.5});
        for (const z of [L.bottom + 0.12, L.top - 0.12]) bx(fx, fy, base + z - 0.025, fw, fd, 0.05, EQ.frame.c2, {metal:0.5}); }
      if (L.mode === 2){ const t = L.P.tray; bx(t[0], t[1], base + q.frameH - 0.15, t[2], t[3], 0.1, EQ.tray.c); bx(t[0], t[1], base + 0.1, 0.3, t[3], q.frameH - 0.2, EQ.tray.c); }
      else { const f = L.P.frame[0]; bx(f[0], f[1] - 0.15, base + q.frameH - 0.1, f[2], 0.4, 0.1, EQ.tray.c); }
      // ป้ายชื่อบนหน้าเครื่อง/หน้าตู้ (INV1, INV2, … , MDB, SL, SV) — ด้าน A หันไปทาง y = 0, ด้าน B หันไปทาง y = D
      const tag = (txt, x, y, z, w, h, back, bg, float = true) => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d');
        g.fillStyle = bg; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.font = '700 64px Sarabun, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 68, 240);
        const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
        const lw = Math.min(w*0.9, h*1.6), pl = new THREE.Mesh(new THREE.PlaneGeometry(lw, lw/2), new THREE.MeshBasicMaterial({map:t}));
        pl.position.set(ox + x, z, -(oy + y) + (back ? -0.006 : 0.006)); if (back) pl.rotation.y = Math.PI; G.add(pl);
        // ป้ายลอยหันเข้ากล้องเสมอ มองเห็นทะลุรั้ว/หลังคา
        if (!float) return;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:t, depthTest:false})); sp.scale.set(0.56, 0.28, 1); sp.renderOrder = 10;
        sp.position.set(ox + x, z + h*0.45 + 0.3, -(oy + y)); G.add(sp); };
      for (const v of L.P.inv){ bx(v.x, v.y, base + L.bottom, v.w, v.d, L.h, EQ.inv.c, {metal:0.2});
        const B_ = v.face === 'B'; tag('INV' + v.i, v.x + v.w/2, B_ ? v.y + v.d : v.y, base + L.bottom + L.h*0.55, v.w, L.h, B_, '#4c2ab3'); }
      for (const cb of L.P.cab){ bx(cb.x, cb.y, base + 1.2, cb.w, cb.d, cb.h, EQ[cb.k].c); tag(cb.k === 'logger' ? 'SL' : 'SV', cb.x + cb.w/2, cb.y, base + 1.2 + cb.h*0.6, cb.w, cb.h, false, EQ[cb.k].c, false); }
      const m = L.P.mdb; bx(m[0], m[1], base, m[2], m[3], L.mdb.h, EQ.mdb.c); tag('MDB', m[0] + m[2]/2, m[1], base + L.mdb.h*0.7, m[2], 0.5, false, '#2b323b');
      roomC = roomFocus(R, L.W/2, L.D/2, Math.max(L.W, L.D, 4));
    }
    else if (R.sys){ const L0 = R.areas[0], p0 = L0.poly.reduce((b, p) => (p[0]+p[1] < b[0]+b[1] ? p : b));
      const ig = new THREE.BoxGeometry(0.65, 0.9, 0.3), im = new THREE.MeshStandardMaterial({color:EQ.inv.c, roughness:0.45, metalness:0.2});
      for (let i=0; i<R.sys.n; i++){ const b = new THREE.Mesh(ig, im); b.position.set(p0[0] - 1.5 - i*0.9, 1.2, -p0[1] + 1.5); b.castShadow = true; scene.add(b); }
      const mdb = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.9, 0.5), new THREE.MeshStandardMaterial({color:EQ.mdb.c})); mdb.position.set(p0[0] - 1.5 - R.sys.n*0.9 - 0.8, 0.95, -p0[1] + 1.5); mdb.castShadow = true; scene.add(mdb);
    }
    };
    // ห้อง INV แยกตามอาคาร: สร้างห้องของทุกอาคาร · กล้อง "ห้อง INV" ไปที่อาคารที่เลือกในแท็บ 4
    const rooms = R.groups ? R.groups.filter(g => g.sys).map(g => ({...R, room:g.room, place:g.place, areas:g.areas, sys:g.sys, sel:g === R.selG})) : [R]; let selC = null;
    for (const Rx of rooms){ roomC = null; G = null; buildRoom(Rx); if (!R.groups || Rx.sel) selC = roomC; }
    roomC = selC || roomC;
    view('iso');
  }
  function pip(p, poly){ let c = false; for (let i=0, j=poly.length-1; i<poly.length; j=i++){ const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]) + a[0]) c = !c; } return c; }
  function applySat(){ if (!ground) return; const m = ground.material; m.map = satOn ? satTex : null; m.color.set(satOn && satTex ? 0xffffff : 0x9aa7a0); m.needsUpdate = true; }
  function view(kind){ if (!box) return;
    if (kind === 'room'){ if (!roomC) return; const s = roomC.s, d = s*1.5 + (roomC.indoor ? 4 : 1.5), sx = -roomC.fz, sz = roomC.fx;   // มองจากด้านหน้า เฉียงเล็กน้อย
      cutaway(true); ctl.target.set(roomC.x, 1.1, roomC.z);
      cam.position.set(roomC.x + roomC.fx*d + sx*s*0.45, roomC.indoor ? s*0.7 + 3 : s*0.8 + 1.8, roomC.z + roomC.fz*d + sz*s*0.45);
      cam.updateProjectionMatrix(); ctl.update(); return; }
    cutaway(false);
    const cx = (box.x0+box.x1)/2, cz = -(box.y0+box.y1)/2, s = Math.max(box.x1-box.x0, box.y1-box.y0);
    ctl.target.set(cx, 0, cz);
    if (kind === 'top') cam.position.set(cx, s*1.15, cz + 0.01); else cam.position.set(cx + s*0.45, s*0.55, cz + s*0.75);
    cam.updateProjectionMatrix(); ctl.update(); }
  function show(R, S){
    const msg = document.getElementById('d3msg');
    if (!ok()){ msg.textContent = 'โหลดไลบรารี 3D ไม่ได้ (ต้องต่ออินเทอร์เน็ต)'; return; }
    if (!R || !R.areas || !R.areas.length){ msg.style.display = ''; if (rnd) rnd.domElement.style.display = 'none'; return; }
    msg.style.display = 'none'; if (!rnd) init(); rnd.domElement.style.display = '';
    const k = JSON.stringify([S.areas, S.cfg, R.N, S.room, S.rooms, S.cat, R.selG?.a.id]); if (k !== key){ key = k; build(R, S); }
    resize();
  }
  async function snap(R, S){
    if (!ok() || !R || !R.areas.length) return null;
    if (!rnd) init();
    const k = JSON.stringify([S.areas, S.cfg, R.N, S.room, S.rooms, S.cat, R.selG?.a.id]); if (k !== key){ key = k; build(R, S); }
    await Promise.race([satP, new Promise(r => setTimeout(r, 8000))]);
    const w = 1600, h = 900; rnd.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); rnd.render(scene, cam);
    const u = rnd.domElement.toDataURL('image/jpeg', 0.9); resize(); return u;
  }
  document.getElementById('v3top').onclick = () => view('top');
  document.getElementById('v3iso').onclick = () => view('iso');
  document.getElementById('v3room').onclick = () => view('room');
  document.getElementById('v3sat').onclick = () => { satOn = !satOn; applySat(); };
  document.getElementById('v3png').onclick = () => { if (!rnd) return; const cv = document.createElement('canvas'), src = rnd.domElement; cv.width = src.width; cv.height = src.height; const g = cv.getContext('2d'); g.drawImage(src, 0, 0); window.wmDraw?.(g, cv.width, cv.height);
    const a = document.createElement('a'); a.href = cv.toDataURL('image/jpeg', 0.92); a.download = '3D_' + new Date().toLocaleDateString('sv') + '.jpg'; a.click(); };
  return {show, snap};
})();