// Everything the player reads or that can be tuned: keys, classes, skills, people, places.
export const KEYS = {
  move: { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] },
  skill: ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'],
  item: ['KeyN', 'KeyM', 'Comma', 'Period'],
};
export const LABEL = { Digit1: '1', Digit2: '2', Digit3: '3', Digit4: '4', Digit5: '5', Digit6: '6', Digit7: '7', Digit8: '8', Digit9: '9', Digit0: '0', KeyN: 'N', KeyM: 'M', Comma: ',', Period: '.' };

// fx: how it looks and lands. mp = mana, cd = seconds, act = body movement.
// pow = damage, 1 is the hero's plain power. push = knock back. pierce: the shot goes through everything. splash: it bursts with this radius.
// every effect kind the drawing (js/fx.js) knows; a skill's fx must be one of these
// what the skills take their looks from: the near-white heart of a flash (core), the bright body colour (mid; the class colour is the rim),
// what a hit leaves on the ground (decal), what rises from it (ember colours), the smoke (dark) or mist (pale) it throws
export const ELEMENT = {
  fire: { core: '#fff3c4', mid: '#ffb347', decal: 'scorch', smoke: '#1a110c', ember: ['#ff7a20', '#ffd27a'], mist: null },
  ice: { core: '#ffffff', mid: '#bff4ff', decal: 'frost', smoke: null, ember: ['#bff4ff', '#ffffff'], mist: '#2a4a66' },
  arcane: { core: '#f0e6ff', mid: '#b89cff', decal: 'scorch', smoke: '#150c24', ember: ['#8a6cff', '#ffffff'], mist: null },
  storm: { core: '#f6ffe0', mid: '#b8ffb0', decal: null, smoke: '#18200f', ember: ['#c8ffb0', '#ffffff'], mist: '#2c4a2a' },
};
// a skill's element: its own (el) or its class's
export const elementOf = (cls, s) => s?.el || (cls === 'moonseer' ? 'ice' : cls === 'zephyr' ? 'storm' : 'fire');
// how each monster kind bleeds: col the dark blood thrown as drops and laid on the ground, r how wide the splat is when it falls
export const GORE = { scuttler: { col: '#7a1610', r: .9 }, hound: { col: '#8c1812', r: 1.2 }, husk: { col: '#5c2a1a', r: 1.3 }, brute: { col: '#80160f', r: 2.2 }, boss: { col: '#9c1022', r: 3.6 } };
export const goreOf = kind => GORE[kind] || GORE.scuttler;
export const FX_KINDS = ['slam', 'slash', 'slash2', 'spikes', 'nova', 'dash', 'blink', 'aura', 'meteor', 'rain', 'pull', 'bolt', 'boomerang', 'beam', 'tornado', 'breath', 'lavaquake', 'eclipse', 'comet', 'lance', 'arrowstorm'];
export const CLASSES = [
  {
    id: 'ironvow', name: 'ไอรอนวาว', en: 'Ironvow', role: 'นักดาบ', stat: 'พลังกาย', col: '#ff3a1c', col2: '#ffb24a', icon: 'swords', speed: 5.6,
    about: 'อัศวินเกราะมังกรแดง ถือดาบคริสตัลเพลิงสองมือ เปิดทางกลางวงศัตรูแล้วกวาดทิ้งทั้งฝูง',
    look: 'หมวกเขาอสูร เกราะแดงดำขลิบทอง ปีกลาวา', bars: { 'รับดาเมจ': 92, 'ประชิด': 96, 'ความเร็ว': 48, 'เวท': 25 },
    skills: [
      { n: 'ผ่าลาวา', act: 'smash', fx: 'slam', r: 3.4, mp: 4, cd: .7, pow: 1.25, push: 4, icon: 'slam', d: 'ฟันดาบคู่ลงพื้น ลาวาแตกรอบจุดที่ฟัน' },
      { n: 'กวาดเพลิง', act: 'sweep', fx: 'slash', r: 3.8, mp: 6, cd: .8, pow: 1.05, push: 5, icon: 'slash', d: 'หมุนตัวกวาดดาบคู่รอบตัว' },
      { n: 'เขี้ยวแผ่นดิน', act: 'smash', fx: 'spikes', r: 10, mp: 10, cd: 2, pow: 1.3, icon: 'spikes', d: 'หินแหลมผุดเป็นแนวยาว' },
      { n: 'มังกรระเบิด', act: 'cast', fx: 'nova', r: 6.5, mp: 18, cd: 5, pow: 2.6, push: 9, icon: 'nova', d: 'ระเบิดไฟรอบตัว' },
      { n: 'พุ่งแทง', act: 'charge', fx: 'dash', r: 7, mp: 6, cd: 2, pow: 1.3, push: 5, icon: 'dash', d: 'พุ่งทะลุแถวศัตรู' },
      { n: 'เลือดมังกร', act: 'cast', fx: 'aura', r: 6, mp: 12, cd: 9, icon: 'aura', d: 'ออร่าเพลิงคลุมตัว 6 วินาที' },
      { n: 'อุกกาบาตเพลิง', act: 'cast', fx: 'meteor', r: 5, mp: 24, cd: 8, pow: 4.6, push: 8, icon: 'meteor', d: 'หินไฟตกใส่กลางฝูง' },
      { n: 'เสียงคำราม', act: 'cast', fx: 'pull', r: 7, mp: 10, cd: 6, pow: 1.9, icon: 'pull', d: 'ดูดศัตรูเข้าหาตัวแล้วระเบิด' }],
    // ----- job 2: opens at level 50 at the star shrine -----
    job2: { role: 'อัศวินมังกร', en: 'Dragon Knight', about: 'นักดาบที่ดื่มเลือดมังกรจนครบ ลมหายใจเป็นเพลิง ทุบพื้นทีเดียวทั้งลานลุกเป็นลาวา',
      skills: [
        { n: 'ลมหายใจมังกร', act: 'cast', fx: 'breath', r: 10, mp: 16, cd: 4, pow: 4.2, push: 6, icon: 'breath', d: 'พ่นเพลิงมังกรเป็นกรวยกว้างตรงหน้า ไหม้ทุกตัวในกรวยและผลักออกไป' },
        { n: 'พิโรธมังกร', act: 'smash', fx: 'lavaquake', r: 9, mp: 32, cd: 10, pow: 7.4, push: 11, icon: 'lavaquake', d: 'ทุบดาบคู่ลงพื้น ลาวาปะทุเป็นวงกว้างรอบตัว กระเด็นทั้งฝูง' }] },
  },
  {
    id: 'moonseer', name: 'มูนเซียร์', en: 'Moonseer', role: 'นักเวท', stat: 'ปัญญา', col: '#3f9bff', col2: '#b8f0ff', icon: 'moon', speed: 5.4,
    about: 'จอมเวทเกราะน้ำเงินทอง ถือคทาผลึกน้ำแข็ง เรียกดวงจันทร์และดาวตกลงมาถล่มทั้งลาน',
    look: 'หมวกเขาจันทร์เสี้ยว ชุดศึกปักทอง ปีกผลึกน้ำแข็ง', bars: { 'รับดาเมจ': 38, 'ประชิด': 20, 'ความเร็ว': 50, 'เวท': 98 },
    skills: [
      { n: 'เศษดาว', act: 'point', fx: 'bolt', num: 1, r: 14, mp: 3, cd: .45, pow: 1.15, splash: 2.1, icon: 'bolt', d: 'ยิงเศษดาวไปข้างหน้า' },
      { n: 'พัดน้ำแข็ง', act: 'point', fx: 'bolt', num: 5, r: 10, mp: 9, cd: 1.2, pow: 1, splash: 1.5, icon: 'fan', d: 'ยิงผลึกน้ำแข็ง 5 แฉก' },
      { n: 'หลุมจันทร์', act: 'cast', fx: 'pull', el: 'arcane', r: 6, far: 6, mp: 14, cd: 4, pow: 2.2, icon: 'pull', d: 'แรงดึงดูดรวบศัตรูแล้วระเบิด' },
      { n: 'จันทร์ถล่ม', act: 'cast', fx: 'meteor', r: 5.5, mp: 22, cd: 6, pow: 4.8, push: 8, icon: 'meteor', d: 'ดวงจันทร์ตกใส่กลางฝูง' },
      { n: 'ก้าวเงา', act: 'charge', fx: 'blink', r: 7, mp: 8, cd: 2, pow: 1.2, push: 4, icon: 'dash', d: 'หายตัวไปข้างหน้า' },
      { n: 'ม่านจันทรา', act: 'cast', fx: 'aura', r: 6, mp: 14, cd: 9, icon: 'aura', d: 'ม่านเวทคุ้มกัน 6 วินาที' },
      { n: 'ฝนดาวตก', act: 'cast', fx: 'rain', num: 12, r: 6, mp: 28, cd: 8, pow: 1.5, icon: 'rain', d: 'ดาวตกทั้งบริเวณ' },
      { n: 'ลำแสงคราส', act: 'point', fx: 'beam', el: 'arcane', r: 13, mp: 16, cd: 4, pow: 3.2, push: 5, icon: 'beam', d: 'ลำแสงทะลุทั้งแถว' }],
    job2: { role: 'จอมเวทคราส', en: 'Eclipse Sage', about: 'นักเวทที่อ่านดาวจนครบสิบดวง บังคับคราสได้ตามใจ เรียกดาวหางน้ำแข็งลงมาได้ทั้งลูก',
      skills: [
        { n: 'เงาคราส', act: 'cast', fx: 'eclipse', el: 'arcane', r: 8, mp: 16, cd: 4, pow: 3.2, push: 7, icon: 'eclipse', d: 'คลื่นจันทร์มืดระเบิดรอบตัว ผลักทุกอย่างออกไปไกล' },
        { n: 'ดาวหางน้ำแข็ง', act: 'cast', fx: 'comet', r: 7.5, mp: 32, cd: 10, pow: 6.2, push: 9, icon: 'comet', d: 'เรียกดาวหางน้ำแข็งลูกยักษ์ถล่มจุดที่เล็ง วงกว้างกว่าจันทร์ถล่ม' }] },
  },
  {
    id: 'zephyr', name: 'เซเฟียร์', en: 'Zephyr', role: 'นักธนู', stat: 'ความไว', col: '#35d873', col2: '#f2ffb0', icon: 'bow', speed: 6.4,
    about: 'พรานเอลฟ์แห่งสวนลอยฟ้า คันธนูทองยิงศรลมได้ทีละฝูง เร็วที่สุดใน 3 อาชีพ',
    look: 'มงกุฎปีกนก เกราะใบไม้เขียวงาช้าง ปีกขนนกแสง', bars: { 'รับดาเมจ': 45, 'ประชิด': 40, 'ความเร็ว': 98, 'เวท': 60 },
    skills: [
      { n: 'ศรลม', act: 'shoot', fx: 'bolt', num: 1, r: 15, mp: 3, cd: .5, pow: 1.2, pierce: true, icon: 'bolt', d: 'ยิงศรลมตรงหน้า' },
      { n: 'ศรพัด', act: 'shoot', fx: 'bolt', num: 7, r: 11, mp: 8, cd: 1, pow: .95, pierce: true, icon: 'fan', d: 'ยิงทีเดียว 7 ดอก' },
      { n: 'พายุใบไม้', act: 'cast', fx: 'tornado', r: 11, mp: 12, cd: 4, pow: 1.05, icon: 'tornado', d: 'ลมหมุนเคลื่อนไปข้างหน้า' },
      { n: 'ศรรอบทิศ', act: 'spin', fx: 'bolt', num: 16, ring: true, r: 9, mp: 18, cd: 5, pow: 1.35, pierce: true, icon: 'nova', d: 'ศรพุ่งรอบตัว 16 ดอก' },
      { n: 'ก้าวสายลม', act: 'charge', fx: 'dash', r: 8, mp: 4, cd: 1.2, pow: 1.1, push: 4, icon: 'dash', d: 'พุ่งผ่านศัตรู' },
      { n: 'พรแห่งลม', act: 'cast', fx: 'aura', r: 6, mp: 10, cd: 9, icon: 'aura', d: 'ไวขึ้น 6 วินาที' },
      { n: 'ฝนธนู', act: 'rise', fx: 'rain', num: 16, r: 5.5, mp: 24, cd: 7, pow: 1.35, icon: 'rain', d: 'ศรแสงตกจากฟ้าเต็มลาน' },
      { n: 'ป่าหนาม', act: 'cast', fx: 'spikes', ring: true, r: 4.5, mp: 10, cd: 4, pow: 2, push: 5, icon: 'spikes', d: 'หนามผุดล้อมตัว' }],
    job2: { role: 'พรานพายุ', en: 'Storm Ranger', about: 'นักธนูที่ลมยอมรับเป็นนาย ศรหนึ่งดอกกลายเป็นลำแสง ศรหนึ่งชุดกลายเป็นพายุ',
      skills: [
        { n: 'ศรทะลวงฟ้า', act: 'shoot', fx: 'lance', r: 14, mp: 16, cd: 4, pow: 3.2, push: 4, pierce: true, icon: 'lance', d: 'ศรแสงลำใหญ่ยิงไกลสุด เจาะทะลุศัตรูทั้งแถว' },
        { n: 'พายุศร', act: 'rise', fx: 'arrowstorm', num: 30, r: 7.5, mp: 32, cd: 10, pow: 1.3, icon: 'arrowstorm', d: 'ฝนศรลม 30 ดอกถล่มทั่วลานกว้าง ไกลเท่าที่เล็ง' }] },
  }];
export const ITEMS = [
  { n: 'น้ำบ่ออาร์เซีย', d: 'ฟื้นชีวิต', kind: 'hp', cd: 4 }, { n: 'ยาดวงจันทร์', d: 'ฟื้นมานา', kind: 'mp', cd: 4 },
  { n: 'เหล้าพายุ', d: 'วิ่งเร็ว 6 วินาที', kind: 'haste', cd: 10 }, { n: 'หินกลับเมือง', d: 'กลับลานกลางเมือง', kind: 'home', cd: 3 }];
// what the caravan trader in town sells: one piece per slot, made for the hero's level (rules in shop.js)
export const WARES = { weapon: 'ดาบหุบเขาไกล', armor: 'เกราะหนังคาราวาน', wing: 'ปีกผ้าใบพายุ', ring: 'แหวนทองแดงฟากโน้น' };
// Refining steps. heat: fire on the metal, glow: light inside crystals and wings, aura: fire, ring and sparks round the body.
export const TIERS = [{ n: '+0', heat: 0, glow: .35, aura: .18 }, { n: '+7', heat: .04, glow: .45, aura: .45 }, { n: '+11', heat: .09, glow: .55, aura: .72 }, { n: '+15', heat: .15, glow: .66, aura: 1 }];

export const PLACES = [
  { id: 'well', no: 1, n: 'บ่อน้ำแข็งอาร์เซีย', d: 'กลางเมือง จุดเกิดและจุดนัดพบ', at: [0, 0], h: 8.5 },
  { id: 'forge', no: 2, n: 'โรงตีเหล็ก', d: 'ตีบวกและซ่อมอุปกรณ์', at: [-21, -7], h: 11 },
  { id: 'vault', no: 3, n: 'คลังสมบัติ', d: 'เก็บของ ฝากของระหว่างตัวละคร', at: [18, -17], h: 11 },
  { id: 'glass', no: 4, n: 'เรือนแก้วปรุงยา', d: 'ขายยาและผสมยา', at: [23, 5], h: 7.5 },
  { id: 'market', no: 5, n: 'ตลาดใต้ผ้าใบ', d: 'ซื้อขายกับผู้เล่นอื่น', at: [-20, 12], h: 5.5 },
  { id: 'shrine', no: 6, n: 'แท่นกลุ่มดาว', d: 'ไซลา ผู้อ่านดาว เปลี่ยนอาชีพขั้นสองให้เมื่อถึงระดับ 50', at: [-13, -24], h: 7 },
  { id: 'gate', no: 7, n: 'ประตูเหนือ', d: 'เดินทะลุประตูไปทุ่งกระดูกสนิม', at: [0, -38], h: 13 },
  { id: 'yard', no: 8, n: 'ลานฝึก', d: 'ลองสกิลกับหุ่นได้เลย', at: [17, 21], h: 4 },
  { id: 'way', no: 9, n: 'เสาวาร์ป', d: 'กด F เลือกแผนที่ล่าแล้ววาร์ปไป', at: [-13, 25], h: 6.5 }];
export const PEOPLE = [
  { n: 'ป้าโอฮา', job: 'ช่างตีเหล็ก', at: [-14.2, -4.2], face: 1.2, kind: 'smith', say: 'เหล็กบนดาวนี้มีสนิมมาตั้งแต่เกิด เอามาให้ข้าสิ จะเผาจนมันลืมว่าเคยเป็นสนิม' },
  { n: 'เวรอน', job: 'ผู้คุมคลัง', at: [12.6, -12.2], face: -.8, kind: 'keeper', say: 'ฝากของไว้ที่นี่ พายุฝุ่นลูกไหนก็พัดไม่ถึง ข้านับทุกชิ้นวันละสองรอบ' },
  { n: 'มิเรล', job: 'นักปรุงยา', at: [16.6, 5.4], face: -1.6, kind: 'herbal', say: 'ต้นไม้พวกนี้โตด้วยแสงจากบ่อน้ำแข็ง ดื่มแล้วลิ้นจะเป็นสีฟ้าสักวันสองวัน ไม่ต้องตกใจ' },
  { n: 'ทามู', job: 'แม่ค้าคาราวาน', at: [-15.2, 10.6], face: 1.5, kind: 'trader', say: 'ผ้าใบขาดได้ แต่ราคาข้าไม่ขาดทุน เลือกดูก่อน ของจากอีกฟากหุบเขาทั้งนั้น' },
  { n: 'ไซลา', job: 'ผู้อ่านดาว', at: [-10.4, -19.6], face: .7, kind: 'seer', say: 'ดาวของเจ้ามีสิบดวง ตอนนี้ส่องแค่แปด อีกสองดวงจะติดเมื่อเจ้าถึงระดับ 50 แล้วกลับมาหาข้า ข้าจะเปิดทางอาชีพขั้นสองให้' },
  { n: 'กอร์ด', job: 'ครูฝึก', at: [11.6, 19.2], face: 1.2, kind: 'guard', say: 'มือซ้ายเดิน มือขวาออกสกิล หุ่นสามตัวนั้นไม่บ่นหรอก ตีให้เต็มแรง' },
  { n: 'ยามประตู', job: 'หน่วยเฝ้าเหนือ', at: [-5, -31.5], face: .2, kind: 'guard', say: 'ประตูเปิดแล้ว ข้างนอกมีหลายร้อยตัว ฆ่าครบร้อยเศษเมื่อไหร่ รอยแยกจะเปิด เตรียมยาไว้ด้วย' },
  { n: 'ยามประตู', job: 'หน่วยเฝ้าเหนือ', at: [5, -31.5], face: -.2, kind: 'guard', say: 'ข้าเฝ้าตรงนี้มาหกปี ยังไม่เคยเห็นใครกลับมาโดยที่รองเท้าไม่เปื้อนฝุ่น' }];
