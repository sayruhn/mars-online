// The farming maps: which land each one is drawn on, how strong its monsters are, what it is called and what colour it is.
// Pure data, no three.js, so the server reads the same list.
import { RUST, FROST, STAR } from './land.js';
import { NAMES } from './war.js';
// loot: the gear names of each map, one per rank (common, magic, rare, legend), per slot
const FROST_LOOT = { weapon: ['เขี้ยวน้ำแข็ง', 'คมหิมะค้าง', 'หอกธารเหมันต์', 'คำสาบานราชินีน้ำแข็ง'], armor: ['เปลือกน้ำแข็ง', 'เกราะหิมะกร้าน', 'กระดูกธารขาว', 'หัวใจน้ำแข็งดำ'], wing: ['ปีกหิมะ', 'ปีกเกล็ดน้ำแข็ง', 'ปีกพายุหิมะ', 'ปีกแสงเหนือ'], ring: ['ห่วงน้ำค้างแข็ง', 'แหวนตาหิมะ', 'แหวนขั้วเหนือ', 'แหวนราชินีน้ำแข็ง'] };
const STAR_LOOT = { weapon: ['เศษดาวคม', 'เขี้ยวผลึกม่วง', 'หอกดาวตก', 'คำสาบานจอมทัพดาว'], armor: ['เปลือกผลึกม่วง', 'เกราะฝุ่นดาว', 'กระดูกจอมทัพ', 'หัวใจดาวตก'], wing: ['ปีกฝุ่นดาว', 'ปีกผลึกม่วง', 'ปีกเงาสุริยะ', 'ปีกดาวตก'], ring: ['ห่วงผลึกแตก', 'แหวนตาดาว', 'แหวนเหวม่วง', 'แหวนจอมทัพดาวตก'] };

// base: the monsters are at least this level however low the hero is. harm: how much harder they bite than on the first map.
// theme: colours the browser draws with. hot: the glow in the monsters' cracks. burst: the sparks when each kind falls.
export const MAPS = [
  { id: 'rust', n: 'ทุ่งกระดูกสนิม', en: 'Rustbone Field', d: 'ทุ่งไหม้นอกประตูเหนือ ฝูงหนาแน่น เหมาะเริ่มต้น', lv: 'เริ่มได้ทุกระดับ', base: 1, harm: 1, boss: 'ราชาสนิม', land: RUST, loot: NAMES,
    regions: [{ n: 'ประตูแตก', d: 'ทางเข้าทุ่ง เดินเข้าแสงฟ้าเพื่อกลับเมือง', x: 0, z: 64, r: 14 }, { n: 'ลานราชาสนิม', d: 'บอสเฝ้าบัลลังก์ เตรียมยาก่อนเข้า', x: 0, z: -56, r: 20 }, { n: 'ซี่โครงยักษ์', d: 'ฝูงผสมหนาแน่น', x: -3, z: 12, r: 16 }, { n: 'สุสานเอียง', d: 'ทหารซากเยอะ', x: 48, z: 28, r: 18 }, { n: 'ร่องไฟตะวันตก', d: 'ระวังทางตันริมลาวา', x: -30, z: 12, r: 20 }, { n: 'ร่องไฟเหนือ', d: 'ยักษ์เขาเหล็กชุกที่สุด', x: 40, z: -28, r: 18 }],
    all: 'ฟาร์มได้ทั้งทุ่ง ฝูงเกิดใหม่เรื่อย ๆ', fell: 'ราชาสนิมล้มแล้ว ของตำนานตกที่บัลลังก์',
    theme: { bg: '#0e1215', fog: '#101418', fogK: .0135, hemi: ['#6f8aa6', '#4a2014', .72], moon: '#a9ccff', warm: '#ff9a68', flash: ['#5a6a84', '#4a5668'],
      lamp: '#ff5a18', brazier: '#ff7a30', flame: ['#ff6a20', '#ffb048', '#ff4210'], ember: '#ff7a24', ash: '#a86a4a', snow: false, cloth: '#5a100c', bone: '#d8c6a4', grey: '#8f8984', stone: [4.6, 3.9, 3.6], dark: [3.2, 2.8, 2.6],
      soil: [.50, .37, .31], snowK: 0, rock: [2.3, 1.9, 1.75], pave: [1.02, .86, .80], crack: [[.035, .006, .002], [.95, .07, .006], [1.7, .50, .06]], rim: [.95, .11, .01], tint: [.30, .05, .01], haze: [.060, .066, .078], chart: [[255, 96, 24], [128, 108, 94], [62, 50, 46], '#1d1716'], dust: [.105, .062, .046], glow: [1.6, .22, .02], big: '#ff6a2a', spark: '#ffd060', rage: '#ff3a1a', giant: true, shards: false },
    hot: { scuttler: '#ff5a14', hound: '#ff3c0c', husk: '#ff5018', brute: '#ff6a18', boss: '#ff3410' },
    burst: { scuttler: ['#ff8a2a', '#9ad040'], hound: ['#ff4a10', '#ffb048'], husk: ['#ff5a20', '#8a7a70'], brute: ['#ff6a18', '#ffd060'], boss: ['#ff3410', '#ffb040'] } },
  { id: 'frost', n: 'ธารน้ำแข็งเขี้ยวดำ', en: 'Blackfang Glacier', d: 'หิ้งน้ำแข็งหลังสันเขาตะวันออก ฝูงเร็วและหนักกว่า ของตกระดับสูง', lv: 'แนะนำระดับ 25 ขึ้นไป', base: 25, harm: 1.3, boss: 'ราชินีน้ำแข็ง', land: FROST, loot: FROST_LOOT,
    regions: [{ n: 'ประตูน้ำแข็ง', d: 'ทางเข้าธาร เดินเข้าแสงฟ้าเพื่อกลับเมือง', x: 0, z: 68, r: 14 }, { n: 'บัลลังก์ราชินีน้ำแข็ง', d: 'บอสเฝ้าบัลลังก์ แรงกว่าราชาสนิมมาก', x: -30, z: -48, r: 20 }, { n: 'ทุ่งหอกน้ำแข็ง', d: 'หมาเถ้าฝูงใหญ่ วิ่งเร็ว', x: 20, z: 30, r: 18 }, { n: 'ร่องไอเย็นตะวันตก', d: 'ร่องน้ำแข็งเดินผ่านไม่ได้ อ้อมไป', x: -42, z: 14, r: 20 }, { n: 'สุสานใต้หิมะ', d: 'ยักษ์เขาเหล็กชุก ระวังทุบ', x: 50, z: -30, r: 18 }, { n: 'หุบลมหอน', d: 'ฝูงผสม มีหัวหน้าฝูงบ่อย', x: 8, z: -28, r: 16 }],
    all: 'ฝูงเร็วและกัดแรง ของตกระดับสูงกว่า', fell: 'ราชินีน้ำแข็งล้มแล้ว ของตำนานตกที่บัลลังก์',
    theme: { bg: '#0a1018', fog: '#0d1420', fogK: .0125, hemi: ['#8aa8d0', '#1e2a40', .8], moon: '#cfe2ff', warm: '#7fb8ff', flash: ['#7a8ab0', '#6a7a98'],
      lamp: '#48c8ff', brazier: '#58c0ff', flame: ['#48c0ff', '#b8ecff', '#2a8aff'], ember: '#7ad8ff', ash: '#e8f2ff', snow: true, cloth: '#0c2a5a', bone: '#dfe6ee', grey: '#9aa6b4', stone: [3.4, 3.8, 4.6], dark: [2.4, 2.7, 3.2],
      soil: [.86, .90, .98], snowK: .82, rock: [1.5, 1.7, 2.1], pave: [.84, .90, 1.02], crack: [[.004, .02, .05], [.06, .45, .95], [.55, 1.0, 1.6]], rim: [.10, .55, .95], tint: [.02, .12, .30], haze: [.075, .09, .12], chart: [[80, 200, 255], [150, 165, 185], [205, 215, 230], '#2a3340'], dust: [.70, .78, .92], glow: [.2, .9, 1.6], big: '#48c8ff', spark: '#d8f4ff', rage: '#2a9aff', giant: true, shards: true },
    hot: { scuttler: '#38c8ff', hound: '#2aa0ff', husk: '#48b0ff', brute: '#40d0ff', boss: '#20b0ff' },
    burst: { scuttler: ['#4ad0ff', '#a0f0ff'], hound: ['#2a90ff', '#c0e8ff'], husk: ['#58b8ff', '#8a9ab0'], brute: ['#3ad0ff', '#e0f8ff'], boss: ['#20a0ff', '#d0f0ff'] } },
  { id: 'star', n: 'เหวดาวตก', en: 'Starfall Chasm', d: 'ปล่องที่ดาวตกถล่มทางใต้ ผลึกม่วงเรืองแสง ยักษ์เดินเป็นฝูง ของตกระดับสูงสุด', lv: 'แนะนำระดับ 50 ขึ้นไป (อาชีพ 2)', base: 50, harm: 1.5, boss: 'จอมทัพดาวตก', land: STAR, loot: STAR_LOOT,
    regions: [{ n: 'ปากเหว', d: 'ทางเข้าเหว เดินเข้าแสงฟ้าเพื่อกลับเมือง', x: 0, z: 72, r: 14 }, { n: 'ลานจอมทัพดาวตก', d: 'บอสเฝ้าบัลลังก์ ยักษ์ล้อมแปดตัว', x: 28, z: -52, r: 20 }, { n: 'ทุ่งผลึกม่วง', d: 'ยักษ์เขาเหล็กทุกฝูง ระวังทุบซ้อน', x: -4, z: 30, r: 18 }, { n: 'ร่องแสงดาวตะวันตก', d: 'ร่องแสงเดินผ่านไม่ได้ อ้อมไป', x: -44, z: 10, r: 20 }, { n: 'สุสานดาวตก', d: 'หมาเถ้าฝูงใหญ่ ล้อมเร็ว', x: 46, z: 28, r: 18 }, { n: 'หุบเงาใต้', d: 'ฝูงผสมหนักที่สุด หัวหน้าฝูงบ่อย', x: -30, z: -34, r: 18 }],
    all: 'ฝูงหนักที่สุด ยักษ์เดินเป็นฝูง ของตกระดับสูงสุด', fell: 'จอมทัพดาวตกล้มแล้ว ของตำนานตกที่บัลลังก์',
    theme: { bg: '#100a18', fog: '#140e20', fogK: .013, hemi: ['#a088c8', '#2a1838', .76], moon: '#e0ccff', warm: '#d090ff', flash: ['#8a70b0', '#7a6298'],
      lamp: '#c060ff', brazier: '#d070ff', flame: ['#c050ff', '#f0c0ff', '#8a20ff'], ember: '#d888ff', ash: '#9a8ab0', snow: false, cloth: '#2a0c4a', bone: '#d8cce0', grey: '#8a8296', stone: [3.9, 3.4, 4.6], dark: [2.6, 2.3, 3.2],
      soil: [.36, .30, .42], snowK: 0, rock: [1.8, 1.5, 2.2], pave: [.90, .82, 1.02], crack: [[.02, .004, .05], [.55, .06, .95], [1.2, .50, 1.7]], rim: [.70, .12, .95], tint: [.16, .04, .30], haze: [.085, .068, .11], chart: [[200, 96, 255], [138, 120, 160], [60, 48, 76], '#1a1322'], dust: [.46, .36, .58], glow: [1.1, .25, 1.7], big: '#c060ff', spark: '#f0d0ff', rage: '#ff3ad0', giant: false, shards: true, crystal: ['#d9a0ff', '#f2d6ff'] },
    hot: { scuttler: '#d060ff', hound: '#b040ff', husk: '#c858ff', brute: '#e070ff', boss: '#ff40e0' },
    burst: { scuttler: ['#d070ff', '#f0c0ff'], hound: ['#a040ff', '#e8c8ff'], husk: ['#c060ff', '#8a7aa0'], brute: ['#d868ff', '#f8e0ff'], boss: ['#ff40e0', '#f0c0ff'] } }];
export const MAP_OF = Object.fromEntries(MAPS.map(m => [m.id, m]));
