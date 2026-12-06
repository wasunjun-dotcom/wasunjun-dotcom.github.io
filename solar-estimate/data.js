// ข้อมูลอ้างอิงแผง / อินเวอร์เตอร์ / รูปแบบติดตั้ง — แก้ที่นี่ที่เดียว
// ค่าทางไฟฟ้าเป็นค่าอ้างอิงจาก datasheet ทั่วไป ตรวจสอบกับ datasheet รุ่นที่จะใช้จริงก่อนยื่นราคา
// L = ด้านยาว (ม.), W = ด้านกว้าง (ม.), tc = สัมประสิทธิ์แรงดันต่ออุณหภูมิ (%/°C)

window.PV_MODULES = [
  {id:'n580',  name:'N-type 580 W (2278×1134)',     wp:580, L:2.278, W:1.134, voc:51.5, vmp:42.6, isc:14.20, imp:13.62, tc:-0.25},
  {id:'n620',  name:'N-type 620 W (2382×1134)',     wp:620, L:2.382, W:1.134, voc:55.6, vmp:46.0, isc:14.10, imp:13.48, tc:-0.25},
  {id:'abc650',name:'ABC 650 W (2382×1134)',        wp:650, L:2.382, W:1.134, voc:53.6, vmp:45.0, isc:15.30, imp:14.45, tc:-0.24},
  {id:'n700',  name:'N-type 700 W (2384×1303)',     wp:700, L:2.384, W:1.303, voc:49.3, vmp:41.3, isc:18.10, imp:16.95, tc:-0.25},
  {id:'p550',  name:'Mono PERC 550 W (2279×1134)',  wp:550, L:2.279, W:1.134, voc:49.6, vmp:41.9, isc:14.00, imp:13.13, tc:-0.27}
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
  {id:'s110', brand:'Solis',  name:'S6-GC110K',         ac:110, ph:3, vmax:1100, vmin:180, vmpp:1000, mppt:10, spm:2, isc:40}
];

// รูปแบบการติดตั้ง: tilt = มุมเอียง (°), orient P=แนวตั้ง L=แนวนอน, rows = จำนวนแผงซ้อนในโต๊ะ,
// setback = ระยะร่นจากขอบ (ม.), height = ความสูงหลังคา (ม.), walk = ทางเดินทุกกี่แถว (0=ไม่มี),
// sun = มุมแดดต่ำสุดที่ไม่ให้แถวบังกัน (° , 0 = ติดชิดไม่เว้นระยะเงา), lift = ความสูงแผงจากผิว (ม.)
// group: string = จัดแผงเป็นกลุ่มละ 1 สตริง (คู่ 2 แถวจากสันลงชายคา) เว้น sgap ระหว่างกลุ่ม, grid = วางเต็มพื้นที่
// ridge: center = สันกลางหลังคา (จั่ว), top = สันอยู่ขอบด้านเหนือ (เพิงหมาแหงน), none = ไม่มีสัน
// ridgeSb = ระยะห่างจากสัน (ม.), wk/pipe/tray/guard = ทางเดินตามสัน / ท่อน้ำ / รางสายไฟตามสัน / ราวกันตกรอบขอบ ('1' = มี)
window.MOUNTS = {
  metal:  {name:'หลังคาเมทัลชีท (ยึดแนบหลังคา)', tilt:5,  orient:'P', rows:1, setback:1.2, height:6, walk:0, sun:0,  lift:0.12,
           group:'string', sgap:0.5, ridge:'center', ridgeSb:1.2, wk:'1', pipe:'1', tray:'1', guard:'1'},
  flat:   {name:'ดาดฟ้าคอนกรีต (ขาตั้งเอียง)',     tilt:10, orient:'L', rows:1, setback:1.0, height:9, walk:0, sun:30, lift:0.25,
           group:'grid', sgap:0.5, ridge:'none', ridgeSb:1.2, wk:'0', pipe:'1', tray:'1', guard:'1'},
  ground: {name:'พื้นดิน / Solar farm',            tilt:15, orient:'P', rows:2, setback:3.0, height:0, walk:0, sun:30, lift:0.6,
           group:'grid', sgap:0.5, ridge:'none', ridgeSb:0, wk:'0', pipe:'0', tray:'0', guard:'0'}
};
// ข้อกำหนดงานเสริมบนหลังคา
window.ROOF_SPEC = {
  walkW:0.4, walkSec:2.4,          // ทางเดิน กว้าง 0.4 ม. ท่อนละ 2.4 ม.
  tapEvery:25, pumpRun:15,         // ก๊อกทุก 25 ม., ท่อเมนไปปั๊ม 15 ม. (+ ความสูงอาคาร)
  guardPost:3, guardH:1.1,         // ราวกันตก เสาทุก 3 ม. สูง 1.1 ม.
  traySup:1.5                      // ขายึดรางทุก 1.5 ม.
};

// สาย CV (Cu) ทนกระแสโดยประมาณ (A) เดินในราง/ท่อ และความต้านทาน (Ω/km)
window.CABLES = [
  [4,30,4.61],[6,39,3.08],[10,53,1.83],[16,71,1.15],[25,94,0.727],[35,117,0.524],[50,142,0.387],
  [70,179,0.268],[95,215,0.193],[120,249,0.153],[150,283,0.124],[185,324,0.0991],[240,380,0.0754]
];
window.BREAKERS = [16,20,25,32,40,50,63,80,100,125,160,200,250,320,400,500,630,800,1000,1250,1600];

/* ---------------- ราคาอ้างอิง (บาท ไม่รวม VAT) ----------------
   ราคาตลาดไทยโดยประมาณ ธ.ค. 2026 ใช้ประเมินงบเบื้องต้นเท่านั้น ต้องขอใบเสนอราคาจริงก่อนยื่น
   ที่มา: HomePro / GlobalHouse / Advice / RS Thailand (ราคาปลีก) ปรับเป็นราคาผู้รับเหมา
   ราคาที่ไม่พบบนเว็บเป็นค่าประมาณการ (ดู README) — แก้ในแอปได้ และกด "จำราคาที่แก้" เพื่อใช้กับทุกโครงการ */
window.PRICE_DATE = 'ธ.ค. 2026';
// แผง: บาท/Wp
window.MOD_THB_WP = {n580:4.2, n620:4.2, abc650:4.7, n700:4.2, p550:3.8, custom:4.2};
// อินเวอร์เตอร์: บาท/เครื่อง (custom = 1,700 บาท/kW AC)
window.INV_THB = {h5:24000, h6:27000, h10:38000, h20:55000, h30:68000, h50:92000, h100:165000,
  s6:20000, s10:28000, s30:52000, s50:72000, s110:135000};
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
  grail:650, gpost:950,   // ราวกันตก ต่อเมตร (ท่อ HDG 2 ชั้น) / เสาราว ต่อต้น รวมแผ่นยึด (ประมาณการ)
  tray:650, traysup:180,  // รางเคเบิล HDG 100×100 มม. มีฝา ต่อเมตร / ขายึดราง ต่อชุด (ประมาณการ)
  pipe:85, pfit:30, tap:450, pvalve:1500   // ท่อ PPR 3/4" PN20 ต่อเมตร / ข้อต่อ+แคลมป์ ต่อเมตรท่อ / ก๊อก / วาล์วต้นทาง (ประมาณการ)
};
