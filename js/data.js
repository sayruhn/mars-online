// Everything the player reads or that can be tuned: keys, classes, skills, people, places.
export const KEYS = {
  move: { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] },
  skill: ['KeyH', 'KeyJ', 'KeyK', 'KeyL', 'KeyY', 'KeyU', 'KeyI', 'KeyO'],
  item: ['KeyN', 'KeyM', 'Comma', 'Period'],
};
export const LABEL = { KeyH: 'H', KeyJ: 'J', KeyK: 'K', KeyL: 'L', KeyY: 'Y', KeyU: 'U', KeyI: 'I', KeyO: 'O', KeyN: 'N', KeyM: 'M', Comma: ',', Period: '.' };

// fx: how it looks and lands. mp = mana, cd = seconds, act = body movement.
export const CLASSES = [
  {
    id: 'ironvow', mark: 'A', name: 'ไอรอนวาว', en: 'Ironvow', role: 'นักรบเตาหลอม', stat: 'พลังกาย', col: '#ff7a2c', speed: 5.4,
    about: 'อัศวินที่หลอมเตาไฟไว้กลางอก ยิ่งสู้นานเกราะยิ่งร้อน ถือค้อนด้ามยาวที่ใช้ทั้งทุบและกวาด',
    look: 'ไหล่ซ้ายเป็นทั่งตีเหล็ก ปล่องไฟคู่ที่หลัง หมวกทรงเตาเผา', bars: { 'รับดาเมจ': 95, 'ประชิด': 90, 'ความเร็ว': 40, 'เวท': 20 },
    skills: [
      { n: 'ทุบเตา', act: 'smash', fx: 'slam', r: 3.4, mp: 4, cd: .7, icon: 'slam', d: 'ทุบพื้นตรงหน้า' },
      { n: 'กวาดเพลิง', act: 'sweep', fx: 'slash', r: 3.6, mp: 6, cd: .8, icon: 'slash', d: 'กวาดรอบตัวครึ่งวง' },
      { n: 'ตะปูแผ่นดิน', act: 'smash', fx: 'spikes', r: 10, mp: 10, cd: 2, icon: 'spikes', d: 'เหล็กแหลมผุดเป็นแนวยาว' },
      { n: 'เตาแตก', act: 'smash', fx: 'nova', r: 6, mp: 18, cd: 5, icon: 'nova', d: 'ระเบิดไฟรอบตัว' },
      { n: 'พุ่งชน', act: 'charge', fx: 'dash', r: 7, mp: 6, cd: 2, icon: 'dash', d: 'ชนเปิดทาง' },
      { n: 'เกราะหลอม', act: 'cast', fx: 'aura', r: 6, mp: 12, cd: 9, icon: 'aura', d: 'เกราะร้อนจัด 6 วินาที' },
      { n: 'ค้อนฟ้า', act: 'cast', fx: 'meteor', r: 5, mp: 24, cd: 8, icon: 'meteor', d: 'ก้อนเหล็กแดงตกใส่เป้า' },
      { n: 'คำสาบาน', act: 'cast', fx: 'pull', r: 7, mp: 10, cd: 6, icon: 'pull', d: 'ดูดศัตรูเข้าหาตัว' }],
  },
  {
    id: 'moonseer', mark: 'B', name: 'มูนเซียร์', en: 'Moonseer', role: 'ผู้บังคับดวงจันทร์', stat: 'ปัญญา', col: '#7fc4ff', speed: 5.6,
    about: 'นักเวทที่ไม่ถือไม้เท้า อาวุธคือหินจันทร์ 2 ก้อนที่โคจรรอบตัว ลอยเหนือพื้น ไม่เคยเผยใบหน้า',
    look: 'มงกุฎเสี้ยวจันทร์ หน้ากากกระเบื้อง ชุดคลุมสีกระดูกทับน้ำเงินคราม', bars: { 'รับดาเมจ': 30, 'ประชิด': 15, 'ความเร็ว': 50, 'เวท': 98 },
    skills: [
      { n: 'เศษดาว', act: 'point', fx: 'bolt', num: 1, r: 14, mp: 3, cd: .45, icon: 'bolt', d: 'ยิงเศษดาวไปข้างหน้า' },
      { n: 'พัดน้ำแข็ง', act: 'point', fx: 'bolt', num: 5, r: 10, mp: 9, cd: 1.2, icon: 'fan', d: 'ยิงน้ำแข็ง 5 แฉก' },
      { n: 'หลุมจันทร์', act: 'cast', fx: 'pull', r: 6, far: 6, mp: 14, cd: 4, icon: 'pull', d: 'แรงดึงดูดรวบศัตรู' },
      { n: 'จันทร์ถล่ม', act: 'cast', fx: 'meteor', r: 5.5, mp: 22, cd: 6, icon: 'meteor', d: 'ดวงจันทร์ตกใส่เป้า' },
      { n: 'ก้าวเงา', act: 'charge', fx: 'blink', r: 7, mp: 8, cd: 2, icon: 'dash', d: 'หายตัวไปข้างหน้า' },
      { n: 'วงโคจร', act: 'cast', fx: 'aura', r: 6, mp: 14, cd: 9, icon: 'aura', d: 'หินจันทร์หมุนคุ้มกัน' },
      { n: 'ฝนดาวตก', act: 'cast', fx: 'rain', num: 12, r: 6, mp: 28, cd: 8, icon: 'rain', d: 'ดาวตกทั้งบริเวณ' },
      { n: 'ลำแสงคราส', act: 'point', fx: 'beam', r: 13, mp: 16, cd: 4, icon: 'beam', d: 'ลำแสงทะลุเป็นเส้นตรง' }],
  },
  {
    id: 'dustrunner', mark: 'C', name: 'ดัสต์รันเนอร์', en: 'Dustrunner', role: 'นักล่าทะเลทราย', stat: 'ความไว', col: '#4fe0b8', speed: 6.6,
    about: 'พรานรับจ้างที่วิ่งข้ามพายุฝุ่น ขว้างกงจักรคู่แล้วรับกลับกลางอากาศ เร็วที่สุดใน 3 อาชีพ',
    look: 'แว่นกันฝุ่นเรืองแสง ผ้าพันคอยาวสีสนิมทองแดง กงจักรวงใหญ่ 2 มือ', bars: { 'รับดาเมจ': 45, 'ประชิด': 65, 'ความเร็ว': 98, 'เวท': 35 },
    skills: [
      { n: 'กงจักรคู่', act: 'throw', fx: 'boomerang', num: 2, r: 9, mp: 3, cd: .6, icon: 'disc', d: 'ขว้างแล้ววนกลับ' },
      { n: 'เฉือนลม', act: 'sweep', fx: 'slash2', r: 3, mp: 4, cd: .5, icon: 'slash', d: 'ฟันไขว้ 2 จังหวะ' },
      { n: 'พายุฝุ่น', act: 'cast', fx: 'tornado', r: 11, mp: 12, cd: 4, icon: 'tornado', d: 'ลมหมุนเคลื่อนไปข้างหน้า' },
      { n: 'ร้อยใบมีด', act: 'spin', fx: 'bolt', num: 14, ring: true, r: 9, mp: 18, cd: 5, icon: 'nova', d: 'กงจักรพุ่งรอบทิศ' },
      { n: 'ไถลทราย', act: 'charge', fx: 'dash', r: 8, mp: 4, cd: 1.2, icon: 'dash', d: 'พุ่งผ่านศัตรู' },
      { n: 'ตาเหยี่ยว', act: 'cast', fx: 'aura', r: 6, mp: 10, cd: 9, icon: 'aura', d: 'ไวขึ้น 6 วินาที' },
      { n: 'ฝนกงจักร', act: 'throw', fx: 'rain', num: 14, r: 5, mp: 24, cd: 7, icon: 'rain', d: 'กงจักรตกจากฟ้า' },
      { n: 'กับดักทราย', act: 'smash', fx: 'spikes', ring: true, r: 4, mp: 10, cd: 4, icon: 'spikes', d: 'หนามผุดล้อมตัว' }],
  }];
export const ITEMS = [
  { n: 'น้ำบ่ออาร์เซีย', d: 'ฟื้นชีวิต', kind: 'hp', cd: 4 }, { n: 'ยาดวงจันทร์', d: 'ฟื้นมานา', kind: 'mp', cd: 4 },
  { n: 'เหล้าพายุ', d: 'วิ่งเร็ว 6 วินาที', kind: 'haste', cd: 10 }, { n: 'หินกลับเมือง', d: 'กลับกลางลาน', kind: 'home', cd: 3 }];
// Refining steps: heat drives the glow, ring shows the floating shards on the back.
export const TIERS = [{ n: '+0', heat: 0, ring: 0 }, { n: '+5', heat: .38, ring: 0 }, { n: '+9', heat: .8, ring: 0 }, { n: '+13', heat: 1.15, ring: 1 }];

export const PLACES = [
  { id: 'well', no: 1, n: 'บ่อน้ำแข็งอาร์เซีย', d: 'กลางเมือง จุดเกิดและจุดนัดพบ', at: [0, 0], h: 8.5 },
  { id: 'forge', no: 2, n: 'โรงตีเหล็ก', d: 'ตีบวกและซ่อมอุปกรณ์', at: [-21, -7], h: 11 },
  { id: 'vault', no: 3, n: 'คลังสมบัติ', d: 'เก็บของ ฝากของระหว่างตัวละคร', at: [18, -17], h: 11 },
  { id: 'glass', no: 4, n: 'เรือนแก้วปรุงยา', d: 'ขายยาและผสมยา', at: [23, 5], h: 7.5 },
  { id: 'market', no: 5, n: 'ตลาดใต้ผ้าใบ', d: 'ซื้อขายกับผู้เล่นอื่น', at: [-20, 12], h: 5.5 },
  { id: 'shrine', no: 6, n: 'แท่นกลุ่มดาว', d: 'ที่อัปต้นไม้พลัง', at: [-13, -24], h: 7 },
  { id: 'gate', no: 7, n: 'ประตูเหนือ', d: 'ทางออกไปแผนที่ฟาร์ม', at: [0, -38], h: 13 },
  { id: 'yard', no: 8, n: 'ลานฝึก', d: 'ลองสกิลกับหุ่นได้เลย', at: [17, 21], h: 4 },
  { id: 'way', no: 9, n: 'เสาวาร์ป', d: 'เดินทางระหว่างเมือง', at: [-13, 25], h: 6.5 }];
export const PEOPLE = [
  { n: 'ป้าโอฮา', job: 'ช่างตีเหล็ก', at: [-14.2, -4.2], face: 1.2, kind: 'smith', say: 'เหล็กบนดาวนี้มีสนิมมาตั้งแต่เกิด เอามาให้ข้าสิ จะเผาจนมันลืมว่าเคยเป็นสนิม' },
  { n: 'เวรอน', job: 'ผู้คุมคลัง', at: [12.6, -12.2], face: -.8, kind: 'keeper', say: 'ฝากของไว้ที่นี่ พายุฝุ่นลูกไหนก็พัดไม่ถึง ข้านับทุกชิ้นวันละสองรอบ' },
  { n: 'มิเรล', job: 'นักปรุงยา', at: [16.6, 5.4], face: -1.6, kind: 'herbal', say: 'ต้นไม้พวกนี้โตด้วยแสงจากบ่อน้ำแข็ง ดื่มแล้วลิ้นจะเป็นสีฟ้าสักวันสองวัน ไม่ต้องตกใจ' },
  { n: 'ทามู', job: 'แม่ค้าคาราวาน', at: [-15.2, 10.6], face: 1.5, kind: 'trader', say: 'ผ้าใบขาดได้ แต่ราคาข้าไม่ขาดทุน เลือกดูก่อน ของจากอีกฟากหุบเขาทั้งนั้น' },
  { n: 'ไซลา', job: 'ผู้อ่านดาว', at: [-10.4, -19.6], face: .7, kind: 'seer', say: 'เจ้ามีดาวว่างอยู่หนึ่งดวง ยังไม่ต้องรีบเลือก กลุ่มดาวรอเจ้าได้อีกนาน' },
  { n: 'กอร์ด', job: 'ครูฝึก', at: [11.6, 19.2], face: 1.2, kind: 'guard', say: 'มือซ้ายเดิน มือขวาออกสกิล หุ่นสามตัวนั้นไม่บ่นหรอก ตีให้เต็มแรง' },
  { n: 'ยามประตู', job: 'หน่วยเฝ้าเหนือ', at: [-5, -31.5], face: .2, kind: 'guard', say: 'นอกประตูยังไม่เปิด พายุกำลังมา กลับไปเตรียมตัวก่อนเถอะ' },
  { n: 'ยามประตู', job: 'หน่วยเฝ้าเหนือ', at: [5, -31.5], face: -.2, kind: 'guard', say: 'ข้าเฝ้าตรงนี้มาหกปี ยังไม่เคยเห็นใครกลับมาโดยที่รองเท้าไม่เปื้อนฝุ่น' }];
