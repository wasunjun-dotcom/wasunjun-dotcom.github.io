// ภาพ 3 มิติ: พื้นภาพดาวเทียม + อาคารทรงกล่องตามเส้นที่ขีด + แผง (InstancedMesh) + อินเวอร์เตอร์
window.V3 = (() => {
  let rnd, scene, cam, ctl, host, ground, satTex = null, satOn = true, key = '', box = null, buildNo = 0, satP = Promise.resolve();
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
  function build(R, S){
    while (scene.children.length) scene.remove(scene.children[0]);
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
    const height = {};
    for (const L of R.areas){ const a = L.a, h = +a.height || 0; height[a.id] = h;
      if (h > 0) extrude(L.poly, h, 0, a.mount === 'metal' ? 0xd9dde2 : 0xcfc9bf);
      else extrude(L.poly, 0.05, 0, 0x8c9a7a); }
    // obstacles: sit on the roof that contains them
    for (const a of S.areas.filter(x => x.kind === 'ex')){ const pts = a.pts.map(P.xy);
      const host_ = R.areas.find(L => pip(pts[0], L.poly)); extrude(pts, 0.8, host_ ? +host_.a.height || 0 : 0, 0xc0504d, 0.9); }
    // modules
    const on = R.mods.filter(m => m.on), mod = R.mod;
    if (on.length){
      const geo = new THREE.BoxGeometry(1, 0.04, 1), mat = new THREE.MeshStandardMaterial({color:EQ.pv.c, metalness:0.35, roughness:0.35});
      const inst = new THREE.InstancedMesh(geo, mat, on.length); inst.castShadow = true; inst.receiveShadow = true;
      const o = new THREE.Object3D(), Lmap = Object.fromEntries(R.areas.map(L => [L.a.id, L]));
      on.forEach((m, i) => { const L = Lmap[m.ai]; o.position.set(m.c[0], m.z, -m.c[1]); o.rotation.set(L.t, L.ang, 0, 'YXZ');
        o.scale.set(L.mw - 0.01, 1, L.ml - 0.01); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); });
      scene.add(inst);
      // supports for ground / flat mounts
      const legs = on.filter(m => { const L = Lmap[m.ai]; return L.a.mount !== 'metal' && m.i === 0; });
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
    for (const L of R.areas){ const f = L.feat || {}, base = +L.a.height || 0;
      if (f.walk) seg(f.walk[0], f.walk[1], base + 0.1, 0.4, 0.04, EQ.walk.c);
      if (f.tray) seg(f.tray[0], f.tray[1], base + 0.2, 0.1, 0.1, EQ.tray.c);
      if (f.pipe) seg(f.pipe[0], f.pipe[1], base + 0.08, 0.04, 0.04, EQ.pipe.c);
      if (f.life){ const [p, q] = f.life, H = RS.lifeH || 0.45, len = Math.hypot(q[0]-p[0], q[1]-p[1]), k = Math.max(1, Math.ceil(len/(RS.lifePost || 10)));
        seg(p, q, base + 0.12 + H, 0.025, 0.025, EQ.life.c);
        for (let j = 0; j <= k; j++){ const x = p[0] + (q[0]-p[0])*j/k, y = p[1] + (q[1]-p[1])*j/k;
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, H, 0.06), matOf(EQ.life.c, 0.5)); m.position.set(x, base + 0.12 + H/2, -y); scene.add(m); } }
      if (f.guard){ const P_ = f.guard, posts = [];
        P_.forEach((p, i) => { const q = P_[(i+1) % P_.length], len = Math.hypot(q[0]-p[0], q[1]-p[1]), k = Math.max(1, Math.ceil(len/RS.guardPost));
          seg(p, q, base + RS.guardH, 0.05, 0.05, EQ.guard.c); seg(p, q, base + RS.guardH/2, 0.04, 0.04, EQ.guard.c);
          for (let j = 0; j < k; j++) posts.push([p[0] + (q[0]-p[0])*j/k, p[1] + (q[1]-p[1])*j/k]); });
        const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, RS.guardH, 0.06), matOf(EQ.guard.c), posts.length), o2 = new THREE.Object3D();
        posts.forEach((p, i) => { o2.position.set(p[0], base + RS.guardH/2, -p[1]); o2.updateMatrix(); pm.setMatrixAt(i, o2.matrix); }); scene.add(pm); }
    }
    // inverters + MDB next to the first area (outside its south-west corner)
    if (R.sys){ const L0 = R.areas[0], p0 = L0.poly.reduce((b, p) => (p[0]+p[1] < b[0]+b[1] ? p : b));
      const ig = new THREE.BoxGeometry(0.65, 0.9, 0.3), im = new THREE.MeshStandardMaterial({color:EQ.inv.c, roughness:0.45, metalness:0.2});
      for (let i=0; i<R.sys.n; i++){ const b = new THREE.Mesh(ig, im); b.position.set(p0[0] - 1.5 - i*0.9, 1.2, -p0[1] + 1.5); b.castShadow = true; scene.add(b); }
      const mdb = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.9, 0.5), new THREE.MeshStandardMaterial({color:EQ.mdb.c})); mdb.position.set(p0[0] - 1.5 - R.sys.n*0.9 - 0.8, 0.95, -p0[1] + 1.5); mdb.castShadow = true; scene.add(mdb);
    }
    view('iso');
  }
  function pip(p, poly){ let c = false; for (let i=0, j=poly.length-1; i<poly.length; j=i++){ const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]) + a[0]) c = !c; } return c; }
  function applySat(){ if (!ground) return; const m = ground.material; m.map = satOn ? satTex : null; m.color.set(satOn && satTex ? 0xffffff : 0x9aa7a0); m.needsUpdate = true; }
  function view(kind){ if (!box) return; const cx = (box.x0+box.x1)/2, cz = -(box.y0+box.y1)/2, s = Math.max(box.x1-box.x0, box.y1-box.y0);
    ctl.target.set(cx, 0, cz);
    if (kind === 'top') cam.position.set(cx, s*1.15, cz + 0.01); else cam.position.set(cx + s*0.45, s*0.55, cz + s*0.75);
    cam.updateProjectionMatrix(); ctl.update(); }
  function show(R, S){
    const msg = document.getElementById('d3msg');
    if (!ok()){ msg.textContent = 'โหลดไลบรารี 3D ไม่ได้ (ต้องต่ออินเทอร์เน็ต)'; return; }
    if (!R || !R.areas || !R.areas.length){ msg.style.display = ''; if (rnd) rnd.domElement.style.display = 'none'; return; }
    msg.style.display = 'none'; if (!rnd) init(); rnd.domElement.style.display = '';
    const k = JSON.stringify([S.areas, S.cfg, R.N]); if (k !== key){ key = k; build(R, S); }
    resize();
  }
  async function snap(R, S){
    if (!ok() || !R || !R.areas.length) return null;
    if (!rnd) init();
    const k = JSON.stringify([S.areas, S.cfg, R.N]); if (k !== key){ key = k; build(R, S); }
    await Promise.race([satP, new Promise(r => setTimeout(r, 8000))]);
    const w = 1600, h = 900; rnd.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); rnd.render(scene, cam);
    const u = rnd.domElement.toDataURL('image/jpeg', 0.9); resize(); return u;
  }
  document.getElementById('v3top').onclick = () => view('top');
  document.getElementById('v3iso').onclick = () => view('iso');
  document.getElementById('v3sat').onclick = () => { satOn = !satOn; applySat(); };
  document.getElementById('v3png').onclick = () => { if (!rnd) return; const a = document.createElement('a'); a.href = rnd.domElement.toDataURL('image/jpeg', 0.92); a.download = '3D_' + new Date().toLocaleDateString('sv') + '.jpg'; a.click(); };
  return {show, snap};
})();
