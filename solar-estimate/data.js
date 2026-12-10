// ข้อมูลอ้างอิงแผง / อินเวอร์เตอร์ / รูปแบบติดตั้ง — แก้ที่นี่ที่เดียว
// ค่าทางไฟฟ้าเป็นค่าอ้างอิงจาก datasheet ทั่วไป ตรวจสอบกับ datasheet รุ่นที่จะใช้จริงก่อนยื่นราคา
// L = ด้านยาว (ม.), W = ด้านกว้าง (ม.), tc = สัมประสิทธิ์แรงดันต่ออุณหภูมิ (%/°C)

window.PV_MODULES = [
  {id:'n580',  name:'N-type 580 W (2278×1134)',     wp:580, L:2.278, W:1.134, voc:51.5, vmp:42.6, isc:14.20, imp:13.62, tc:-0.25},
  {id:'n620',  name:'N-type 620 W (2382×1134)',     wp:620, L:2.382, W:1.134, voc:55.6, vmp:46.0, isc:14.10, imp:13.48, tc:-0.25},
  {id:'abc650',name:'ABC 650 W (2382×1134)',        wp:650, L:2.382, W:1.134, voc:53.6, vmp:45.0, isc:15.30, imp:14.45, tc:-0.24},
  {id:'n700',  name:'N-type 700 W (2384×1303)',     wp:700, L:2.384, W:1.303, voc:49.3, vmp:41.3, isc:18.10, imp:16.95, tc:-0.25},
  {id:'p550',  name:'Mono PERC 550 W (2279×1134)',  wp:550, L:2.279, W:1.134, voc:49.6, vmp:41.9, isc:14.00, imp:13.13, tc:-0.27},
  {id:'n600',  name:'N-type TOPCon 600 W (2382×1134)', wp:600, L:2.382, W:1.134, voc:53.9, vmp:44.6, isc:14.18, imp:13.46, tc:-0.25},
  {id:'p670',  name:'PERC 670 W 210 mm (2384×1303)',  wp:670, L:2.384, W:1.303, voc:46.1, vmp:38.2, isc:18.62, imp:17.55, tc:-0.34},
  {id:'n690',  name:'N-type TOPCon 690 W (2384×1303)', wp:690, L:2.384, W:1.303, voc:48.3, vmp:40.1, isc:18.18, imp:17.21, tc:-0.29},
  {id:'h720',  name:'HJT 720 W (2384×1303)',          wp:720, L:2.384, W:1.303, voc:50.1, vmp:41.5, isc:18.22, imp:17.35, tc:-0.24}
];

// ac = kW AC, ph = เฟส, vmax = แรงดัน DC สูงสุด, vmin/vmpp = ช่วง MPPT, mppt = จำนวน MPPT,
// spm = สตริงต่อ MPPT, isc = กระแสลัดวงจรสูงสุดต่อ MPPT (A)
window.INVERTERS = [
  {id:'h5',   brand:'Huawei', name:'SUN2000-5KTL-L1',   ac:5,   ph:1, vmax:600,  vmin:90,  vmpp:560,  mppt:2,  spm:1, isc:18},
  {id:'h6',   brand:'Huawei', name:'SUN2000-6KTL-L1',   ac:6,   ph:1, vmax:600,  vmin:90,  vmpp:560,  mppt:2,  spm:1, isc:18},
  {id:'h10',  brand:'Huawei', name:'SUN2000-10KTL-M1',  ac:10,  ph:3, vmax:1100, vmin:140, vmpp:980,  mppt:2,  spm:2, isc:22},
  {id:'h20',  brand:'Huawei', name:'SUN2000-20KTL-M2',  ac:20,  ph:3, vmax:1080, vmin:200, vmpp:1000, mppt:2,  spm:2, isc:30},
  {id:'h30',  brand:'Huawei', name:'SUN2000-30KTL-M3',  ac:30,  ph:3, vmax:1100, vmin:200, vmpp:1000, mppt:4,  spm:2, isc:40},
  {id:'h50',  brand:'Huawei', name:'SUN2000-50KTL-M3',  ac:50,  ph:3, vmax:1100, vmin:200, vmpp:1000, mppt:4,  spm:2, isc:40},
  {id:'h100', brand:'Huawei', name:'SUN2000-100KTL-M2', ac:100, ph:3, vmax:1100, vmin:200, vmpp:1000, mppt:10, spm:2, isc:40},
  {id:'s6',   brand:'Solis',  name:'S6-GR1P6K',         ac:6,   ph:1, vmax:600,  vmin:90,  vmpp:520,  mppt:2,  spm:1, isc:20},
  {id:'s10',  brand:'Solis',  name:'S5-GR3P10K',        ac:10,  ph:3, vmax:1100, vmin:160, vmpp:1000, mppt:2,  spm:1, isc:20},
  {id:'s30',  brand:'Solis',  name:'S5-GC30K',          ac:30,  ph:3, vmax:1100, vmin:180, vmpp:1000, mppt:3,  spm:2, isc:40},
  {id:'s50',  brand:'Solis',  name:'S5-GC50K',          ac:50,  ph:3, vmax:1100, vmin:180, vmpp:1000, mppt:5,  spm:2, isc:40},
  {id:'s110', brand:'Solis',  name:'S6-GC110K',         ac:110, ph:3, vmax:1100, vmin:180, vmpp:1000, mppt:10, spm:2, isc:40},
  {id:'g5',   brand:'Sungrow', name:'SG5.0RS',           ac:5,   ph:1, vmax:600,  vmin:40,  vmpp:560,  mppt:2,  spm:1, isc:20},
  {id:'g10',  brand:'Sungrow', name:'SG10RT',            ac:10,  ph:3, vmax:1100, vmin:160, vmpp:1000, mppt:2,  spm:1, isc:20},
  {id:'g20',  brand:'Sungrow', name:'SG20RT',            ac:20,  ph:3, vmax:1100, vmin:160, vmpp:1000, mppt:2,  spm:2, isc:32},
  {id:'g33',  brand:'Sungrow', name:'SG33CX-P2',         ac:33,  ph:3, vmax:1100, vmin:200, vmpp:1000, mppt:3,  spm:2, isc:40},
  {id:'g50',  brand:'Sungrow', name:'SG50CX-P2',         ac:50,  ph:3, vmax:1100, vmin:160, vmpp:1000, mppt:4,  spm:2, isc:40},
  {id:'g110', brand:'Sungrow', name:'SG110CX',           ac:110, ph:3, vmax:1100, vmin:200, vmpp:1000, mppt:9,  spm:2, isc:40},
  {id:'d5',   brand:'Deye',    name:'SUN-5K-G05',        ac:5,   ph:1, vmax:550,  vmin:80,  vmpp:500,  mppt:2,  spm:1, isc:20},
  {id:'d10',  brand:'Deye',    name:'SUN-10K-G05',       ac:10,  ph:3, vmax:1000, vmin:200, vmpp:850,  mppt:2,  spm:1, isc:20},
  {id:'d20',  brand:'Deye',    name:'SUN-20K-G05',       ac:20,  ph:3, vmax:1000, vmin:200, vmpp:850,  mppt:2,  spm:2, isc:40},
  {id:'d50',  brand:'Deye',    name:'SUN-50K-G03',       ac:50,  ph:3, vmax:1100, vmin:200, vmpp:1000, mppt:4,  spm:3, isc:40},
  {id:'d110', brand:'Deye',    name:'SUN-110K-G03',      ac:110, ph:3, vmax:1100, vmin:200, vmpp:1000, mppt:10, spm:2, isc:40},
  {id:'w6',   brand:'Growatt', name:'MIN 6000TL-X',      ac:6,   ph:1, vmax:550,  vmin:80,  vmpp:550,  mppt:2,  spm:1, isc:17},
  {id:'w10',  brand:'Growatt', name:'MOD 10KTL3-X',      ac:10,  ph:3, vmax:1100, vmin:140, vmpp:1000, mppt:2,  spm:1, isc:17},
  {id:'w20',  brand:'Growatt', name:'MID 20KTL3-X',      ac:20,  ph:3, vmax:1100, vmin:200, vmpp:1000, mppt:2,  spm:2, isc:32},
  {id:'w50',  brand:'Growatt', name:'MAX 50KTL3 LV',     ac:50,  ph:3, vmax:1100, vmin:200, vmpp:1000, mppt:6,  spm:2, isc:32},
  {id:'w110', brand:'Growatt', name:'MAX 110KTL3-X LV',  ac:110, ph:3, vmax:1100, vmin:200, vmpp:1000, mppt:10, spm:2, isc:40},
  // SolarEdge: ต่อ Power Optimizer ทุกแผง แรงดันสตริงคงที่ → ความยาวสตริงคิดจากจำนวนออปติไมเซอร์ (opt.min–opt.max) และกำลังต่อสตริง (opt.pw W)
  {id:'e5',   brand:'SolarEdge', name:'SE5000H',         ac:5,   ph:1, vmax:480,  vmin:380, vmpp:380,  mppt:1,  spm:2, isc:45, opt:{min:8,  max:25, pw:5700}},
  {id:'e10',  brand:'SolarEdge', name:'SE10K',           ac:10,  ph:3, vmax:900,  vmin:750, vmpp:750,  mppt:1,  spm:2, isc:45, opt:{min:16, max:50, pw:11250}},
  {id:'e17',  brand:'SolarEdge', name:'SE17K',           ac:17,  ph:3, vmax:900,  vmin:750, vmpp:750,  mppt:1,  spm:3, isc:45, opt:{min:16, max:50, pw:11250}},
  {id:'e25',  brand:'SolarEdge', name:'SE25K',           ac:25,  ph:3, vmax:900,  vmin:750, vmpp:750,  mppt:1,  spm:3, isc:45, opt:{min:16, max:50, pw:13500}},
  {id:'e33',  brand:'SolarEdge', name:'SE33.3K',         ac:33.3,ph:3, vmax:1000, vmin:850, vmpp:850,  mppt:1,  spm:3, isc:45, opt:{min:16, max:50, pw:15000}}
];
// AFCI ด้าน DC (วสท. 022013-25 ข้อ 4.3.11 · IEC 63027 / UL 1699B): 1 = มีในตัวเป็นมาตรฐาน, 'o' = เป็น option ต้องสั่งรุ่นที่มี AFCI
// ค่าจากข้อมูลผู้ผลิตทั่วไป — ตรวจกับ datasheet รุ่นที่ใช้จริงก่อนยื่นราคา
window.INV_AFCI = {
  h5:1, h6:1, h10:1, h20:1, h30:1, h50:1, h100:1,
  s6:'o', s10:'o', s30:'o', s50:'o', s110:'o',
  g5:1, g10:'o', g20:'o', g33:1, g50:1, g110:'o',
  d5:'o', d10:'o', d20:'o', d50:'o', d110:'o',
  w6:'o', w10:'o', w20:'o', w50:'o', w110:'o',
  e5:1, e10:1, e17:1, e25:1, e33:1
};

// ขนาดตัวเครื่อง กว้าง×สูง×ลึก (ม.) จาก datasheet — ใช้วางผังห้องอินเวอร์เตอร์ (ตรวจกับ datasheet รุ่นที่ใช้จริง)
window.INV_DIM = {
  h5:[0.365,0.365,0.156], h6:[0.365,0.365,0.156], h10:[0.525,0.470,0.166], h20:[0.525,0.470,0.262],
  h30:[0.640,0.530,0.270], h50:[0.640,0.530,0.270], h100:[1.035,0.700,0.365],
  s6:[0.333,0.505,0.249], s10:[0.310,0.563,0.219], s30:[0.647,0.629,0.252], s50:[0.691,0.578,0.338], s110:[1.065,0.567,0.344],
  g5:[0.410,0.270,0.150], g10:[0.370,0.480,0.195], g20:[0.370,0.480,0.195], g33:[0.645,0.575,0.245], g50:[0.645,0.575,0.245], g110:[1.051,0.660,0.362],
  d5:[0.330,0.410,0.175], d10:[0.400,0.500,0.180], d20:[0.450,0.520,0.230], d50:[0.700,0.575,0.300], d110:[0.930,0.680,0.340],
  w6:[0.375,0.350,0.160], w10:[0.480,0.425,0.194], w20:[0.505,0.453,0.198], w50:[0.860,0.600,0.300], w110:[1.000,0.680,0.340],
  e5:[0.450,0.370,0.174], e10:[0.317,0.540,0.260], e17:[0.317,0.540,0.260], e25:[0.540,0.740,0.290], e33:[0.540,0.740,0.290],
  custom:[0.700,0.600,0.300]
};
// ระยะว่างรอบเครื่องตาม Installation manual (ม.): side = ซ้าย/ขวา และระหว่างเครื่อง, top/bottom = บน/ล่าง,
// front = ด้านหน้า (ทางเดินบำรุงรักษา), b2b = ระยะระหว่างเครื่องเมื่อแขวนหลังชนกันบนโครงเดียว
// Huawei SUN2000-50KTL-M3 User Manual (ธ.ค. 2026): ซ้าย/ขวา ≥300, บน ≥500, ล่าง ≥600, หน้า ≥1000 มม., หลังชนกัน ≥500 มม.
// Solis S5-GC: ≥500 มม. รอบเครื่อง (ค่าทั่วไปจากคู่มือรุ่น 25–50K — ตรวจคู่มือรุ่นที่ใช้จริง)
window.INV_CLR = {
  Huawei:{side:0.3, top:0.5, bottom:0.6, front:1.0, b2b:0.5, src:'Huawei SUN2000-50KTL-M3 User Manual: Installation Clearance Requirements'},
  Solis: {side:0.5, top:0.5, bottom:0.5, front:1.0, b2b:0.5, src:'Solis S5-GC (25-50)K Manual: ≥500 mm รอบเครื่อง (ตรวจคู่มือรุ่นที่ใช้)'},
  '':    {side:0.5, top:0.5, bottom:0.6, front:1.0, b2b:0.5, src:'ค่าทั่วไป — ตรวจกับ Installation manual'}
};
// ระยะเฉพาะรุ่น (ใช้แทนค่าตามยี่ห้อ) — Huawei SUN2000-(2KTL-6KTL)-L1 User Manual (อัปเดต 16 พ.ย. 2026) Figure 4-2/4-3:
// ซ้าย/ขวา ≥350 มม. (รวมระหว่างเครื่องและวัตถุข้างเคียง เช่น ตู้โซลาร์), บน ≥300, ล่าง ≥400 มม.; ด้านหน้าคู่มือไม่ระบุ → ใช้ที่ว่างปฏิบัติงาน 0.9 ม.
window.INV_CLR_ID = {
  h5:{side:0.35, top:0.3, bottom:0.4, front:0.9, b2b:0.5, src:'Huawei SUN2000-(2KTL-6KTL)-L1 User Manual Fig. 4-2/4-3: ข้าง ≥350, บน ≥300, ล่าง ≥400 มม.'},
  h6:{side:0.35, top:0.3, bottom:0.4, front:0.9, b2b:0.5, src:'Huawei SUN2000-(2KTL-6KTL)-L1 User Manual Fig. 4-2/4-3: ข้าง ≥350, บน ≥300, ล่าง ≥400 มม.'}
};
window.INV_CLR_OF = iv => (window.INV_CLR_ID || {})[iv.id] || window.INV_CLR[iv.brand] || window.INV_CLR[''];
// ห้องอินเวอร์เตอร์: โครงเหล็กรางน้ำ (C-channel) แขวนอินเวอร์เตอร์ + ตู้ MDB 1 ตู้ + ตู้ SmartLogger + ตู้ไฟเซอร์วิส
// ในอาคาร = รั้วเชนลิงก์มีประตู ไม่มีหลังคา, นอกอาคาร = รั้วเชนลิงก์ + หลังคาเมทัลชีททรงเพิงหมาแหงน + พื้นคอนกรีต
window.ROOM_SPEC = {
  tray:0.4,          // ช่องรางสายไฟกลางโครง (หลังชนกัน) อย่างน้อย 0.4 ม. (ใช้ค่ามากกว่าระหว่างนี้กับ b2b ของคู่มือ)
  frameD:0.1,        // ความลึกโครงเหล็กรางน้ำ C 100×50 มม.
  frameH:2.2,        // ความสูงเสาโครง
  postEvery:1.5,     // ระยะเสาโครง
  railsPerFace:2,    // รางแขวนต่อด้าน (บน/ล่าง) — 2 ด้าน = 4 ราง
  margin:0.15,       // ระยะห่างจากรั้วถึงอุปกรณ์
  endPass:0.7,       // ทางเดินอ้อมปลายโครง (กรณีวาง 2 ด้าน)
  mdbGap:0.3,        // ระยะ MDB ถึงโครง
  cabSlot:0.55,      // ช่องบนโครงสำหรับตู้ SmartLogger / ตู้ไฟเซอร์วิส (รวมระยะข้าง)
  logger:[0.40,0.50,0.20], svc:[0.40,0.50,0.15],   // ขนาดตู้ กว้าง×สูง×ลึก (ม.)
  fenceH:2.0, door:0.9, roofOver:0.3, roofHi:3.0, roofLo:2.6, roofPost:3.0,
  // บ้านพักอาศัย: อินเวอร์เตอร์ติดผนัง + ตู้โซลาร์ (เบรกเกอร์ AC/กันฟ้าผ่า) วางข้างกัน · ไกลจากตู้เมนบ้าน → เพิ่มกล่องเบรกเกอร์ที่ตู้เมน
  resBox:{'30x40':[0.30,0.40,0.20], '40x60':[0.40,0.60,0.20]},   // ตู้โซลาร์ กว้าง×สูง×ลึก (ม.)
  resExt:[0.20,0.30,0.20],                                         // กล่องเพิ่มที่ตู้เมนบ้าน
  canopyOver:0.3,                                                  // กันสาดเหนือเครื่อง (นอกบ้าน) ยื่นเลยอุปกรณ์รอบด้าน
  // ระดับใช้งาน (กึ่งกลางตู้โซลาร์/ด้ามเบรกเกอร์ และกึ่งกลางอินเวอร์เตอร์) — ผู้ใหญ่สูง ~160 ซม. ใช้งานสะดวก, สูงพ้นมือเด็ก
  // เพดาน: ด้ามสับเบรกเกอร์ ณ ตำแหน่งสูงสุดต้องไม่เกิน 2.0 ม. จากพื้น (NEC 404.8(A); มาตรฐาน วสท. อ้างอิงแนวเดียวกัน)
  // คู่มือ Huawei L1: ห้ามติดตั้งในที่เด็กเอื้อมถึง · ที่ว่างหน้าตู้ไฟ ≥ 0.9 ม. (NEC 110.26(A)(1) ≤ 600 V, Condition 1)
  resOp:1.6, resOpMin:1.5, resOpMax:1.8, resFront:0.9,
  // รางวายเวย์ (ตามงานจริง): แนวนอนใต้อินเวอร์เตอร์+ตู้โซลาร์ รับสายจากด้านล่าง แล้วเลี้ยวขึ้นแนวตั้งข้างตู้โซลาร์ไปฝ้า/ชายคา
  resWW:{h:0.065, d:0.065, w:0.10, gap:0.05, name:'รางวายเวย์ 2½″×2½″ (65×65 มม.) พ่นสีกันสนิม พร้อมฝา'}
};
// ตู้ MDB ตามกระแสรวม (A): [กระแสสูงสุด, กว้าง, สูง, ลึก]
window.MDB_SIZE = [[250,0.8,1.8,0.4],[630,1.0,2.0,0.5],[1600,1.2,2.1,0.6],[99999,1.6,2.2,0.8]];

// รูปแบบการติดตั้ง: tilt = มุมเอียง (°), orient P=แนวตั้ง L=แนวนอน, rows = จำนวนแผงซ้อนในโต๊ะ,
// setback = ระยะร่นจากขอบ (ม.), height = ความสูงหลังคา (ม.), walk = ทางเดินทุกกี่แถว (0=ไม่มี),
// sun = มุมแดดต่ำสุดที่ไม่ให้แถวบังกัน (° , 0 = ติดชิดไม่เว้นระยะเงา), lift = ความสูงแผงจากผิว (ม.)
// group: string = จัดแผงเป็นกลุ่มละ 1 สตริง (คู่ 2 แถวจากสันลงชายคา) เว้น sgap ระหว่างกลุ่ม, grid = วางเต็มพื้นที่
// ridge: center = สันกลางหลังคา (จั่ว), top = สันอยู่ขอบด้านเหนือ (เพิงหมาแหงน), none = ไม่มีสัน
// ridgeSb = ระยะห่างจากสัน (ม.), wk/pipe/tray/guard = ทางเดินตามสัน / ท่อน้ำ / รางสายไฟตามสัน / ราวกันตกรอบขอบ ('1' = มี)
window.MOUNTS = {
  metal:  {name:'หลังคาเมทัลชีท (ยึดแนบหลังคา)', tilt:5,  orient:'L', rows:1, setback:1.2, height:6, walk:0, sun:0,  lift:0.12,
           group:'string', sgap:0.5, ridge:'center', ridgeSb:1.2, wk:'1', life:'1', pipe:'1', tray:'1', guard:'1'},
  flat:   {name:'ดาดฟ้าคอนกรีต (ขาตั้งเอียง)',     tilt:14, orient:'P', rows:2, setback:1.0, height:9, walk:0, sun:45, lift:0.4, low:0.4, rgap:0.6,
           group:'string', sgap:0.5, ridge:'none', ridgeSb:1.2, wk:'0', life:'0', pipe:'1', tray:'1', guard:'1'},
  ground: {name:'พื้นดิน / Solar farm',            tilt:14, orient:'P', rows:2, setback:3.0, height:0, walk:0, sun:45, lift:0.4, low:0.4, rgap:0.6,
           group:'grid', sgap:0.5, ridge:'none', ridgeSb:0, wk:'0', life:'0', pipe:'0', tray:'0', guard:'0'}
};
// ข้อกำหนดงานเสริมบนหลังคา
window.ROOF_SPEC = {
  walkW:0.4, walkSec:2.4,          // ทางเดิน กว้าง 0.4 ม. ท่อนละ 2.4 ม.
  tapEvery:25, pumpRun:15,         // ก๊อกทุก 25 ม., ท่อเมนไปปั๊ม 15 ม. (+ ความสูงอาคาร)
  guardPost:3, guardH:1.1,         // ราวกันตก เสาทุก 3 ม. สูง 1.1 ม.
  traySup:1.5,                     // ขายึดรางทุก 1.5 ม.
  lifePost:10, lifeH:0.45          // ไลฟ์ไลน์ เสายึดทุก 10 ม. สายสูงจากหลังคา 0.45 ม.
  // ตำแหน่งในช่วงระยะห่างจากสัน (หลังคาจั่ว): ทางเดินกลางสัน, ท่อน้ำด้านหนึ่ง, ไลฟ์ไลน์ + รางสายไฟอีกด้าน
};

// สีและสัญลักษณ์ของอุปกรณ์ — ใช้ชุดเดียวกันทั้งแผนที่ ภาพผัง ภาพ 3D คำอธิบายสัญลักษณ์ และรายงาน
// c = สีหลัก, c2 = สีไล่เฉด, svg = สัญลักษณ์ 24×24
window.EQUIP = (() => {
  const S = b => `<svg viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
  const E = {
    area:  {name:'พื้นที่ติดตั้ง', c:'#f5c518', c2:'#ffe27a'},
    pv:    {name:'แผงโซลาร์', c:'#1f4ea8', c2:'#4f8df5'},
    ex:    {name:'สิ่งกีดขวาง (ช่องแสง ถังน้ำ ห้องเครื่อง)', c:'#e0484f', c2:'#ff8a8f'},
    walk:  {name:'ทางเดินเหล็กฉีก XS-32', c:'#9aa6b2', c2:'#dfe5ea'},
    tray:  {name:'รางสายไฟ HDG 100×100', c:'#f08c00', c2:'#ffc061'},
    pipe:  {name:'ท่อน้ำล้างแผง PPR ¾"', c:'#0ea5c6', c2:'#67e3f9'},
    life:  {name:'สายไลฟ์ไลน์ (Lifeline)', c:'#0a3cff', c2:'#7d9bff'},
    guard: {name:'ราวกันตก (เสาทุก 3 ม.)', c:'#d62f5b', c2:'#ff7aa0'},
    inv:   {name:'อินเวอร์เตอร์', c:'#7c4dff', c2:'#b9a2ff'},
    mdb:   {name:'ตู้ไฟ MDB / ตู้ AC', c:'#55606e', c2:'#9aa6b2'},
    frame: {name:'โครงเหล็กรางน้ำ C แขวนอินเวอร์เตอร์', c:'#3d5a80', c2:'#98c1d9'},
    rtray: {name:'รางสายไฟ HDG 400×100 (ห้อง INV)', c:'#f08c00', c2:'#ffc061'},
    logger:{name:'ตู้ SmartLogger', c:'#00a884', c2:'#7ff0d3'},
    svc:   {name:'ตู้ไฟเซอร์วิส', c:'#c2410c', c2:'#fdba74'},
    fence: {name:'รั้วเชนลิงก์ + ประตู', c:'#6b7785', c2:'#c9d2dc'},
    roof:  {name:'หลังคาห้อง INV (เมทัลชีท)', c:'#8a94a3', c2:'#e3e8ee'},
    clr:   {name:'ระยะว่างตามคู่มือ (ห้ามวางของ)', c:'#16a34a', c2:'#bbf7d0'},
    sbox:  {name:'ตู้โซลาร์ (เบรกเกอร์ AC + กันฟ้าผ่า)', c:'#0e7490', c2:'#67e8f9'},
    ext:   {name:'กล่องเบรกเกอร์เพิ่มที่ตู้เมนบ้าน', c:'#a16207', c2:'#fde047'},
    wall:  {name:'ผนังอาคาร', c:'#8b8378', c2:'#e7e2da'},
    ww:    {name:'รางวายเวย์ (ใต้อุปกรณ์ + ขึ้นฝ้า)', c:'#5b6470', c2:'#a3acb7'}
  };
  const G = (k, c, c2) => `<defs><linearGradient id="g-${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c2}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>`;
  const body = {
    area:  c => `<path d="M4 6 L19 3 L21 18 L6 21 Z" fill="${c}22" stroke="${c}" stroke-width="2" stroke-dasharray="3 2" stroke-linejoin="round"/>`,
    pv:    (c, g) => `<rect x="3" y="4" width="18" height="16" rx="1.5" fill="${g}" stroke="${c}" stroke-width="1.2"/><path d="M9 4v16M15 4v16M3 9.3h18M3 14.6h18" stroke="#fff" stroke-opacity=".75" stroke-width="1"/>`,
    ex:    (c, g) => `<rect x="4" y="4" width="16" height="16" rx="2" fill="${g}" stroke="${c}" stroke-width="1.2"/><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`,
    walk:  (c, g) => `<rect x="2" y="8" width="20" height="8" rx="1" fill="${g}" stroke="${c}" stroke-width="1.2"/><path d="M4 12l2-3 2 3 2-3 2 3 2-3 2 3 2-3 2 3M4 12l2 3 2-3 2 3 2-3 2 3 2-3 2 3 2-3" fill="none" stroke="${c}" stroke-width=".9"/>`,
    tray:  (c, g) => `<path d="M3 7v10h18V7" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/><path d="M3 17h18v-2H3z" fill="${g}"/><circle cx="8" cy="13.5" r="1.8" fill="#222"/><circle cx="12" cy="13.5" r="1.8" fill="#b02020"/><circle cx="16" cy="13.5" r="1.8" fill="#222"/>`,
    pipe:  (c, g) => `<rect x="2" y="9" width="15" height="5" rx="2.5" fill="${g}" stroke="${c}" stroke-width="1"/><path d="M15 8h4v8" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><path d="M19 18.5c0 1.2-.9 2-1.6 2s-1.6-.8-1.6-2c0-1 1.6-3 1.6-3s1.6 2 1.6 3z" fill="${c}"/>`,
    life:  (c, g) => `<path d="M4 9q8 4 16 0" fill="none" stroke="${g}" stroke-width="2.2"/><path d="M4 7v13M20 7v13" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><path d="M12 11v4" stroke="${c}" stroke-width="1.4"/><path d="M10 15h4l-.6 3h-2.8z" fill="${c}"/>`,
    guard: (c, g) => `<path d="M3 7h18M3 12.5h18" stroke="${g}" stroke-width="2.4" stroke-linecap="round"/><path d="M4 6v14M12 6v14M20 6v14" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`,
    inv:   (c, g) => `<rect x="4" y="3" width="16" height="18" rx="2.5" fill="${g}" stroke="${c}" stroke-width="1.2"/><path d="M7 12c1.2-3 2.6-3 3.8 0s2.6 3 3.8 0 2.2-2.4 2.6-1" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="17.5" r="1.2" fill="#fff"/>`,
    frame: (c, g) => `<path d="M5 3v18M19 3v18" stroke="${c}" stroke-width="2.6"/><path d="M5 8h14M5 16h14" stroke="${g}" stroke-width="2.6"/><rect x="8" y="9.5" width="8" height="5" rx="1" fill="#7c4dff"/>`,
    rtray: (c, g) => body.tray(c, g),
    logger:(c, g) => `<rect x="5" y="4" width="14" height="16" rx="2" fill="${g}" stroke="${c}" stroke-width="1.2"/><path d="M8 9h8M8 12h8M8 15h5" stroke="#fff" stroke-width="1.5"/><circle cx="16" cy="15.5" r="1.3" fill="#fff"/>`,
    svc:   (c, g) => `<rect x="5" y="3" width="14" height="18" rx="2" fill="${g}" stroke="${c}" stroke-width="1.2"/><circle cx="12" cy="10" r="3.2" fill="none" stroke="#fff" stroke-width="1.4"/><path d="M11 9h.01M13 9h.01" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M9 16h6" stroke="#fff" stroke-width="1.6"/>`,
    fence: (c, g) => `<rect x="3" y="4" width="18" height="16" fill="${g}" fill-opacity=".35" stroke="${c}" stroke-width="1.6"/><path d="M3 8l12 12M3 14l6 6M9 4l12 12M15 4l6 6M21 8L9 20M21 14l-6 6M15 4L3 16M9 4L3 10" stroke="${c}" stroke-width=".8"/>`,
    roof:  (c, g) => `<path d="M2 9l20-5v4L2 13z" fill="${g}" stroke="${c}" stroke-width="1.2"/><path d="M5 12v9M19 8v13" stroke="${c}" stroke-width="2"/>`,
    clr:   (c, g) => `<rect x="3" y="3" width="18" height="18" rx="2" fill="${g}" fill-opacity=".5" stroke="${c}" stroke-width="1.4" stroke-dasharray="3 2"/><path d="M8 12h8M8 12l2-2M8 12l2 2M16 12l-2-2M16 12l-2 2" stroke="${c}" stroke-width="1.4" fill="none"/>`,
    mdb:   (c, g) => `<rect x="5" y="2.5" width="14" height="19" rx="1.5" fill="${g}" stroke="${c}" stroke-width="1.2"/><path d="M12 2.5v19" stroke="#fff" stroke-opacity=".7"/><path d="M8 9h2M14 9h2" stroke="#fff" stroke-width="1.6"/><path d="M12.6 12l-1.6 3h2l-1.6 3" fill="none" stroke="#ffd400" stroke-width="1.3"/>`,
    sbox:  (c, g) => `<rect x="4" y="3" width="16" height="18" rx="1.5" fill="${g}" stroke="${c}" stroke-width="1.2"/><path d="M7 9h10" stroke="#fff" stroke-width="1"/><rect x="7.5" y="10.5" width="2.4" height="4" fill="#fff"/><rect x="11" y="10.5" width="2.4" height="4" fill="#fff"/><path d="M15.8 9.8l-1.4 2.6h1.8l-1.4 2.6" fill="none" stroke="#ffd400" stroke-width="1.2"/>`,
    ext:   (c, g) => `<rect x="6" y="5" width="12" height="15" rx="1.5" fill="${g}" stroke="${c}" stroke-width="1.2"/><rect x="10.7" y="9" width="2.6" height="5" fill="#fff"/><path d="M2 12h4M18 12h4" stroke="${c}" stroke-width="1.6" stroke-dasharray="1.6 1.2"/>`,
    ww:    (c, g) => `<path d="M3 17h15V3h3v17H3z" fill="${g}" stroke="${c}" stroke-width="1.2" stroke-linejoin="round"/><path d="M7 10v7M11 12v5" stroke="#222" stroke-width="1.4"/>`,
    wall:  (c, g) => `<rect x="2" y="3" width="20" height="18" fill="${g}" stroke="${c}" stroke-width="1.2"/><path d="M2 9h20M2 15h20M8 3v6M16 3v6M5 9v6M13 9v6M20 9v6M8 15v6M16 15v6" stroke="${c}" stroke-width=".9"/>`
  };
  for (const k in E) E[k].svg = S(G(k, E[k].c, E[k].c2) + body[k](E[k].c, `url(#g-${k})`));
  return E;
})();

// สาย CV (Cu) ทนกระแสโดยประมาณ (A) เดินในราง/ท่อ และความต้านทาน (Ω/km)
window.CABLES = [
  [4,30,4.61],[6,39,3.08],[10,53,1.83],[16,71,1.15],[25,94,0.727],[35,117,0.524],[50,142,0.387],
  [70,179,0.268],[95,215,0.193],[120,249,0.153],[150,283,0.124],[185,324,0.0991],[240,380,0.0754]
];
// IEC 60364-5-52 Table B.52.12: สาย XLPE (CV) ทองแดงหลายแกน วางบนรางเคเบิล (วิธี E) อุณหภูมิอากาศ 30°C — [mm², 2 ตัวนำมีกระแส (1 เฟส), 3 ตัวนำมีกระแส (3 เฟส)]
// พร้อม OD สาย CV 4 แกน (มม.) โดยประมาณ ใช้คิดขนาดราง
window.IEC_E = [[2.5,36,32,14],[4,49,42,16],[6,63,54,18],[10,86,75,21],[16,115,100,24],[25,149,127,29],[35,185,158,32],[50,225,192,37],
  [70,289,246,42],[95,352,298,48],[120,410,346,53],[150,473,399,59],[185,542,456,66],[240,641,538,75],[300,741,621,83]];
window.IEC_K = {amb40:0.91,   // Table B.52.14: XLPE ที่ 40°C (อากาศในไทย/ในราง)
  grp:[1, 0.88, 0.82, 0.79, 0.79, 0.76, 0.76, 0.76, 0.73]};   // Table B.52.20: สายหลายแกนเรียงชั้นเดียวบนรางมีรู ตามจำนวนวงจร
window.TRAY_W = [100, 150, 200, 300, 400, 500, 600];   // รางเคเบิลมีฝา ความสูง 100 มม. — เติมสายไม่เกิน 40% ของหน้าตัด
window.CT_STD = [100,150,200,250,300,400,500,600,800,1000,1200,1500,1600,2000,2500,3000,4000];
window.BREAKERS = [16,20,25,32,40,50,63,80,100,125,160,200,250,320,400,500,630,800,1000,1250,1600];

/* ---------------- ราคาอ้างอิง (บาท ไม่รวม VAT) ----------------
   ราคาตลาดไทยโดยประมาณ ธ.ค. 2026 ใช้ประเมินงบเบื้องต้นเท่านั้น ต้องขอใบเสนอราคาจริงก่อนยื่น
   ที่มา: HomePro / GlobalHouse / Advice / RS Thailand (ราคาปลีก) ปรับเป็นราคาผู้รับเหมา
   ราคาที่ไม่พบบนเว็บเป็นค่าประมาณการ (ดู README) — แก้ในแอปได้ และกด "จำราคาที่แก้" เพื่อใช้กับทุกโครงการ */
window.PRICE_DATE = 'ธ.ค. 2026';
// แผง: บาท/Wp
window.MOD_THB_WP = {n580:4.2, n620:4.2, abc650:4.7, n700:4.2, p550:3.8, n600:4.2, p670:3.9, n690:4.2, h720:4.6, custom:4.2};
// อินเวอร์เตอร์: บาท/เครื่อง (custom = 1,700 บาท/kW AC) · Sungrow/Deye/Growatt/SolarEdge = ประมาณการ ขอใบเสนอราคาจริง
window.INV_THB = {h5:24000, h6:27000, h10:38000, h20:55000, h30:68000, h50:92000, h100:165000,
  s6:20000, s10:28000, s30:52000, s50:72000, s110:135000,
  g5:21000, g10:33000, g20:48000, g33:60000, g50:78000, g110:140000,
  d5:17000, d10:25000, d20:38000, d50:65000, d110:120000,
  w6:17000, w10:25000, w20:40000, w50:65000, w110:125000,
  e5:38000, e10:60000, e17:80000, e25:105000, e33:130000};
window.OPT_THB = 2200;   // SolarEdge Power Optimizer ต่อแผง (ประมาณการ)
// สาย CV ทองแดง ราคาต่อ 1 ตัวนำ-เมตร ตามขนาด mm² (สายหลายแกน ≈ จำนวนแกน × ราคานี้)
window.CV_THB = {2.5:14, 4:28, 6:40, 10:62, 16:95, 25:145, 35:200, 50:280, 70:390, 95:530, 120:670, 150:830, 185:1020, 240:1330, 300:1650};
// MCCB 3P ตามพิกัด AT (ซีรีส์ทั่วไป 25–36 kA)
window.MCCB_THB = [[32,2800],[63,3500],[100,5500],[160,9500],[250,15000],[400,32000],[630,48000],[800,65000],[1250,120000],[1600,160000]];
// ค่าแรงติดตั้ง บาท/kWp ตามรูปแบบติดตั้ง
window.LABOR_THB_KWP = {metal:1600, flat:2000, ground:1800};
// รายการทั่วไป: key ตรงกับ key ใน BOQ (ตัดคำนำหน้า metal/flat/ground ออก)
window.PRICES = {
  rail:950,   // รางอะลูมิเนียม 4.2 ม./เส้น
  foot:90,    // L-feet (GlobalHouse Cleanergy ≈ 89 บาท)
  spl:60, mid:30, end:30, gclip:15,
  leg:1400,   // ขาตั้งเอียงดาดฟ้า ต่อชุด
  base:250,   // ฐานถ่วง / พุกเคมี ต่อจุด
  post:2800,  // เสาเข็มเกลียว/เสาเหล็ก ต่อต้น
  raft:2200, purl:1100, fence:850, walk:1800, life:650,
  pv4:28, pv6:40,  // สาย PV1-F ต่อเมตร (HomePro ม้วน 1,000 ม. ≈ 29.7 บาท/ม.)
  mc4:60, dctray:350, dcspd:3500, actray:450,
  acspd3:6500, acspd1:2800, acbox:9000,   // ตู้ AC combiner (ตู้+บัสบาร์ ไม่รวมเบรกเกอร์)
  hdongle:6000, hlogger:42000, hmeter:6500, ct:1200,
  sstick:2500, slogger:15000, smeter:6000,
  rod:1800, gw:55, lbl:3500,
  wkr:1600,     // ทางเดินเหล็กฉีก XS-32 HDG กว้าง 0.4 ม. ต่อท่อน 2.4 ม. รวมขายึด (ประมาณการ)
  lpost:1800,   // เสายึดไลฟ์ไลน์ ต่อต้น รวมชุดปลายสาย/ตัวดูดแรง (ประมาณการ) — สายไลฟ์ไลน์ต่อเมตรใช้ life
  grail:650, gpost:950,   // ราวกันตก ต่อเมตร (ท่อ HDG 2 ชั้น) / เสาราว ต่อต้น รวมแผ่นยึด (ประมาณการ)
  tray:650, traysup:180,  // รางเคเบิล HDG 100×100 มม. มีฝา ต่อเมตร / ขายึดราง ต่อชุด (ประมาณการ)
  pipe:85, pfit:30, tap:450, pvalve:1500,  // ท่อ PPR 3/4" PN20 ต่อเมตร / ข้อต่อ+แคลมป์ ต่อเมตรท่อ / ก๊อก / วาล์วต้นทาง (ประมาณการ)
  // ห้องอินเวอร์เตอร์ (ประมาณการ — ขอใบเสนอราคาจริง)
  rcch:160,      // เหล็กรางน้ำ C 100×50×20×2.3 มม. ต่อเมตร รวมทาสีกันสนิม/ซิงค์
  rbase:450,     // เพลทฐานเสา + พุกเคมี ต่อจุด
  rhw:350,       // ชุดน็อต/ขายึดอินเวอร์เตอร์ ต่อเครื่อง
  rtray:1450,    // รางเคเบิล HDG 400×100 มม. มีฝา ต่อเมตร
  rlog:3500,     // ตู้ SmartLogger (ตู้กันน้ำ IP65 + ปลั๊ก/เบรกเกอร์ย่อย)
  rsvc:6500,     // ตู้ไฟเซอร์วิส (เบรกเกอร์ย่อย + เต้ารับ + ไฟส่องสว่าง)
  rfence:850,    // รั้วเชนลิงก์ สูง 2 ม. ต่อเมตร รวมเสา
  rdoor:6500,    // ประตูรั้วเชนลิงก์ + กุญแจ
  rroof:1400,    rroofArch:1750,   // หลังคาโค้ง (Arch) รวมโครงเหล็กดัดโค้ง ต่อ ตร.ม. (แพงกว่าเพิงหมาแหงน ~25%)
     // หลังคาเมทัลชีทเพิงหมาแหงน รวมโครงเหล็ก ต่อ ตร.ม.
  rslab:1100,    // พื้นคอนกรีตเสริมเหล็กหนา 10 ซม. ต่อ ตร.ม.
  // บ้านพักอาศัย (ประมาณการ — เบรกเกอร์/กันฟ้าผ่าอยู่ในหมวด AC)
  rbox30:1800, rbox40:3200,   // ตู้โซลาร์กันน้ำ IP65 + รางปีกนก ขนาด 30×40 / 40×60 ซม.
  rext:900,      // กล่องเบรกเกอร์ 20×30×20 ซม. ที่ตู้เมนบ้าน
  rwall:450,     // พุก/น็อตยึดผนัง + ท่อร้อยสายเข้าตู้ ต่อจุดอุปกรณ์
  rww:320,       // รางวายเวย์ 2½″×2½″ พร้อมฝา ต่อเมตร (รวมขายึด)
  rwwf:280,      // ข้องอ/ฝาปิดปลาย/ข้อต่อรางวายเวย์ ต่อชิ้น
  rcan:1500,     // กันสาดเหนืออินเวอร์เตอร์ (เมทัลชีท/โพลีคาร์บอเนต + ขายึด) ต่อ ตร.ม.
  // สาย AC ตู้โซลาร์ → ตู้ MDB เดิม (ประมาณการ)
  ctray:{100:650, 150:850, 200:1050, 300:1450, 400:1850, 500:2250, 600:2650},   // รางเคเบิล HDG มีฝา สูง 100 มม. ต่อเมตร ตามความกว้าง
  ctfit:900,     // ข้องอ/สามทาง/ข้อต่อราง ต่อชิ้น (เฉลี่ย)
  lug:180,       // หางปลา + ปลอกหด + ขันต่อ ต่อขั้วสาย (เฉลี่ย)
  emt:95,        // ท่อ EMT 3/4″ + ข้อต่อ/แคลมป์ ต่อเมตร (สายสัญญาณ แยกจากสายกำลัง)
  rs485:45,      // สาย RS485 ชีลด์ 2 คู่ตีเกลียว (Belden 9842 หรือเทียบเท่า) ต่อเมตร
  ctsec:35,      // สายวงจรรอง CT 2.5 mm² ต่อเมตร
  cttb:1500,     // เทอร์มินัลลัดวงจร CT + ฟิวส์วงจรแรงดันมิเตอร์
  ct1:1200,      // CT แรงต่ำ /5 A ต่อตัว (≤ 600 A) — ใหญ่กว่า คิด ×2
  mv:350000,     // งานแรงสูง (ปักเสา/พาดสาย/อุปกรณ์ตัดตอน) งบประมาณ 300,000–400,000
  rcdb:{63:9500, 125:28000},   // RCD Type B 300 mA (≤63 A แบบ DIN / >63 A ELR+ZCT Type B)
  rsdbtn:3500,   // สวิตช์หยุดฉุกเฉิน (Rapid shutdown initiator) + ป้าย
  adcu:15000     // AndSolar ADCU-M0 gateway (≤30 สตริง/ตัว)
};

// ออปติไมเซอร์ (MLPE) — r = จำนวนแผงต่อ 1 ตัว (1:1 / 2:1), pw = กำลังเข้าสูงสุด (W), vin = แรงดันเข้าสูงสุด (V), isc = Isc แผงสูงสุด (A)
// ok(iv) = ใช้กับอินเวอร์เตอร์รุ่นนี้ได้, win(iv) = จำนวนออปติไมเซอร์ต่อสตริง {min,max,pw: กำลังสูงสุดต่อสตริง W} (null = ใช้ช่วงแรงดันอินเวอร์เตอร์ตามปกติ)
// อ้างอิง datasheet ในโฟลเดอร์ 1_Data: Huawei SUN2000-600W-P / MERC-1100,1300W-P, Sungrow SP600S Design Guide V1.1 (2023), SolarEdge P605/P1100/S1400, AndSolar AMCP
window.OPTS = [
  {id:'h600',  brand:'Huawei',    name:'Huawei SUN2000-600W-P', r:1, pw:600,  vin:80,  isc:14, thb:1900, rsd:true,
   ok:iv => iv.ac <= 50, win:iv => iv.ph === 1 ? {min:4, max:25, pw:5000} : {min:6, max:iv.ac >= 30 ? 25 : 50, pw:10000}},
  {id:'h1100', brand:'Huawei',    name:'Huawei MERC-1100W-P', r:2, pw:1100, vin:125, isc:20, thb:2600, rsd:true,
   ok:iv => iv.ph === 3 && iv.ac >= 12 && iv.ac <= 50, win:iv => ({min:8, max:iv.ac >= 50 ? 20 : 25, pw:20000})},
  {id:'h1300', brand:'Huawei',    name:'Huawei MERC-1300W-P', r:2, pw:1300, vin:125, isc:20, thb:2900, rsd:true,
   ok:iv => iv.ph === 3 && iv.ac >= 12 && iv.ac <= 50, win:iv => ({min:8, max:iv.ac >= 50 ? 20 : 25, pw:20000})},
  // MERC-1600W-P รุ่นใหม่ล่าสุด: ยังไม่มี datasheet ในมือ — ค่า Vin/Isc/ช่วงสตริง/ราคา อิงจาก MERC-1300W-P (ชั่วคราว) แก้เมื่อได้ datasheet จริง
  {id:'h1600', brand:'Huawei',    name:'Huawei MERC-1600W-P (สเปกเบื้องต้น)', r:2, pw:1600, vin:125, isc:20, thb:3300, rsd:true, tbc:true,
   ok:iv => iv.ph === 3 && iv.ac >= 12 && iv.ac <= 50, win:iv => ({min:8, max:iv.ac >= 50 ? 20 : 25, pw:20000})},
  {id:'gsp600',brand:'Sungrow',   name:'Sungrow SP600S', r:1, pw:630, vin:80, isc:20, imp:16, thb:1700, rsd:true,
   ok:iv => iv.ac < 110, win:iv => iv.ph === 1 ? {min:8, max:25, pw:6600} : iv.ac <= 20 ? {min:6, max:35, pw:12500} : {min:12, max:35, pw:12500}},
  {id:'ep605', brand:'SolarEdge', name:'SolarEdge P605', r:1, pw:605, vin:65, isc:14, thb:2200, rsd:true,
   ok:() => true, win:iv => iv.opt},
  {id:'ep1100',brand:'SolarEdge', name:'SolarEdge P1100', r:2, pw:1100, vin:125, isc:14, thb:3000, rsd:true,
   ok:iv => iv.ph === 3, win:iv => ({min:14, max:30, pw:13500})},
  {id:'es1400',brand:'SolarEdge', name:'SolarEdge S1400', r:2, pw:1400, vin:125, isc:20, thb:3600, rsd:true,
   ok:iv => iv.ph === 3, win:iv => ({min:14, max:30, pw:iv.ac >= 25 ? 18000 : 13500})},
  {id:'at1',   brand:'*', name:'AndSolar AMCP600-750T1', r:1, pw:900, vin:80, isc:22, thb:1800, rsd:true, gw:'adcu',
   ok:iv => !iv.opt, win:null},
  {id:'at2',   brand:'*', name:'AndSolar AMCP1200-1500 (T2)', r:2, pw:1800, vin:130, isc:22, thb:2800, rsd:true, gw:'adcu',
   ok:iv => !iv.opt, win:null}
];
// อุปกรณ์หยุดฉุกเฉินระดับแผง (Rapid shutdown, ไม่ optimize) — vin = แรงดันเข้าต่อ 1 ตัว (รวมทุกแผง), vin1 = ต่อ 1 ช่อง
window.RSDS = [
  {id:'sr20d', name:'Sungrow SR20D-M', r:2, vin:125, isc:30, imp:20, thb:1500, ok:iv => iv.brand === 'Sungrow' && iv.ph === 3 && iv.ac >= 25 && iv.ac < 110,
   note:'สื่อสาร PLC กับ SG CX-P2 ในตัว (≤350 ม.) · ดับเหลือ 1 V/ตัว'},
  {id:'hrsd',  name:'Hoymiles HRSD-2C', r:2, vin1:80, isc:15, thb:1500, ok:() => true,
   tx:{name:'Hoymiles HRSD Transmitter (SunSpec PLC)', thb:9000}, note:'ใช้ได้ทุกยี่ห้อ ต้องมี Transmitter ต่ออินเวอร์เตอร์ · Isc แผงเกิน 15 A ใช้รุ่น 20/25 A'}
];
