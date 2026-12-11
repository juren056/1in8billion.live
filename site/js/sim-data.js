// Core simulation constants, global name pools, currencies, grains, aptitudes, focuses & finance tables.

export { CURRENCIES, DAILY_THEMES } from './sim-shared.js';

export const INVEST_OPTIONS = [
  {i18nKey:'data.c0275', id: 'savings', realReturn: 0.013, vol: 0.01, en: 'Bank savings', zh: '银行存款', tw: '銀行存款' },
  {i18nKey:'data.c0276', id: 'bonds', realReturn: 0.022, vol: 0.04, en: 'Government bonds', zh: '稳健债券', tw: '穩健債券' },
  {i18nKey:'data.c0277', id: '60-40', realReturn: 0.036, vol: 0.09, en: '60/40 balanced fund', zh: '股债平衡基金', tw: '股債平衡基金' },
  {i18nKey:'data.c0278', id: 'index', realReturn: 0.052, vol: 0.17, en: 'Domestic stock index', zh: '指数股票基金', tw: '指數股票基金' },
  {i18nKey:'data.c0279', id: 'global', realReturn: 0.056, vol: 0.19, en: 'Global equity index', zh: '全球股票指数', tw: '全球股票指數' },
  {i18nKey:'data.c0280', id: 'pick', realReturn: 0.041, vol: 0.30, en: 'Active stock picking', zh: '自主选股', tw: '自主選股' }
];

export const WAYS_OF_LIVING = [
  {i18nKey:'data.c0281', id: 'modest', costPct: 0.01, health: 0, happy: -1, en: 'Frugal living', zh: '节俭生活', tw: '節儉生活' },
  {i18nKey:'data.c0282', id: 'comfortable', costPct: 0.04, health: 1, happy: 2, en: 'Comfortable home', zh: '舒适居家', tw: '舒適居家' },
  {i18nKey:'data.c0283', id: 'insurance', costPct: 0.02, health: 2, happy: 0, en: 'Preventive health cover', zh: '医疗保险', tw: '醫療保險' },
  {i18nKey:'data.c0284', id: 'exercise', costPct: 0.005, health: 2, happy: 1, en: 'Daily exercise', zh: '规律运动', tw: '規律運動' },
  {i18nKey:'data.c0285', id: 'socialize', costPct: 0.02, health: 0, happy: 2, social: 2, en: 'Auto-socialize & gifts', zh: '定期聚会送礼', tw: '定期聚會送禮' },
  {i18nKey:'data.c0286', id: 'smoking', costPct: 0.015, health: -2, happy: 1, smoker: true, en: 'Smoking habit', zh: '吸烟习惯', tw: '吸菸習慣' }
];

export const SPEND_ACTIONS = [
  {i18nKey:'data.c0287', id: 'checkup', minAge: 10, baseCost: 120, health: 6, happy: 1, en: 'Health check-up', zh: '全面体检', tw: '健康檢查' },
  {i18nKey:'data.c0288', id: 'gifts', minAge: 8, baseCost: 90, social: 6, happy: 3, en: 'Dinner out & gifts', zh: '聚餐与送礼', tw: '聚餐與送禮' },
  {i18nKey:'data.c0289', id: 'certificate', minAge: 16, baseCost: 450, knowledge: 8, incomeBoost: 0.12, en: 'Take a certificate / course', zh: '考证与进修', tw: '考照與進修' },
  {i18nKey:'data.c0290', id: 'jobhunt', minAge: 18, maxAge: 62, baseCost: 80, incomeBoost: 0.16, happy: 2, en: 'Look for a better job', zh: '寻找更好工作', tw: '尋找更好工作' },
  {i18nKey:'data.c0291', id: 'business', minAge: 21, maxAge: 60, baseCost: 2200, business: true, en: 'Start a small business', zh: '尝试创业', tw: '嘗試創業' },
  {i18nKey:'data.c0292', id: 'partner', minAge: 20, maxAge: 55, baseCost: 150, matchmake: true, en: 'Meet someone special', zh: '结识伴侣', tw: '結識伴侶' },
  {i18nKey:'data.c0293', id: 'child', minAge: 22, maxAge: 44, baseCost: 800, planChild: true, en: 'Plan for a child', zh: '计划养育孩子', tw: '計畫養育孩子' },
  {i18nKey:'data.c0294', id: 'travel', minAge: 14, baseCost: 600, happy: 9, knowledge: 3, health: -1, en: 'Take a long trip', zh: '外出远行', tw: '外出遠行' },
  {i18nKey:'data.c0295', id: 'donate', minAge: 16, baseCost: 300, happy: 7, social: 4, en: 'Give to local community', zh: '公益捐赠', tw: '公益捐贈' }
];

export const FOCUS_OPTIONS = [
  {i18nKey:'data.c0296', id: 'balance', minAge: 5, maxAge: 110, delta: { health: 1, happy: 1, knowledge: 1, social: 1 }, en: 'Balance', zh: '平衡发展', tw: '平衡發展' },
  {i18nKey:'data.c0297', id: 'help_home', minAge: 5, maxAge: 17, delta: { social: 3, happy: 1 }, en: 'Help at home', zh: '帮家里分担', tw: '幫家裡分擔' },
  {i18nKey:'data.c0298', id: 'play', minAge: 5, maxAge: 15, delta: { happy: 3, social: 2 }, en: 'Friends & play', zh: '玩耍与伙伴', tw: '玩耍與夥伴' },
  {i18nKey:'data.c0299', id: 'study', minAge: 6, maxAge: 32, delta: { knowledge: 4, happy: -0.5 }, en: 'Study & school', zh: '专心读书', tw: '專心讀書' },
  {i18nKey:'data.c0300', id: 'exercise', minAge: 6, maxAge: 85, delta: { health: 3.5, happy: 1 }, en: 'Exercise', zh: '锻炼身体', tw: '鍛鍊身體' },
  {i18nKey:'data.c0301', id: 'hobbies', minAge: 7, maxAge: 100, delta: { happy: 2.5, knowledge: 1.5 }, hobby: true, en: 'Hobbies & craft', zh: '培养兴趣特长', tw: '培養興趣特長' },
  {i18nKey:'data.c0302', id: 'work', minAge: 16, maxAge: 68, delta: { knowledge: 1.5, happy: -1, health: -0.5 }, incomeMul: 1.16, en: 'Focus on work', zh: '全力工作', tw: '全力工作' },
  {i18nKey:'data.c0303', id: 'family', minAge: 18, maxAge: 100, delta: { social: 3.5, happy: 2.5 }, en: 'Family & friends', zh: '陪伴亲友', tw: '陪伴親友' },
  {i18nKey:'data.c0304', id: 'healthcare', minAge: 25, maxAge: 110, delta: { health: 4 }, en: 'Health care', zh: '养生保健', tw: '養生保健' },
  {i18nKey:'data.c0305', id: 'save', minAge: 20, maxAge: 70, delta: { happy: -0.5 }, saveBoost: 0.15, en: 'Save carefully', zh: '勤俭储蓄', tw: '勤儉儲蓄' },
  {i18nKey:'data.c0306', id: 'service', minAge: 45, maxAge: 110, delta: { happy: 2.5, social: 2.5 }, en: 'Faith & service', zh: '社区与信仰', tw: '社區與信仰' },
  {i18nKey:'data.c0307', id: 'rest', minAge: 55, maxAge: 110, delta: { happy: 2.5, health: 2 }, en: 'Quiet rest', zh: '安静休养', tw: '安靜休養' }
];

export const TEMPERAMENTS = [
  {i18nKey:'data.c0308', id: 'curious', mbti: 'INFP', en: 'Curious & reflective', zh: '好奇且沉思', tw: '好奇且沉思' },
  {i18nKey:'data.c0309', id: 'steady', mbti: 'ISTJ', en: 'Steady & practical', zh: '沉稳而务实', tw: '沉穩而務實' },
  {i18nKey:'data.c0310', id: 'bold', mbti: 'ENTP', en: 'Bold & restless', zh: '勇敢且不安分', tw: '勇敢且不安分' },
  {i18nKey:'data.c0311', id: 'warm', mbti: 'ENFJ', en: 'Warm & devoted', zh: '温暖且重情义', tw: '溫暖且重情義' },
  {i18nKey:'data.c0312', id: 'gentle', mbti: 'ISFJ', en: 'Gentle & observant', zh: '温和而敏锐', tw: '溫和而敏銳' }
];

export const APTITUDE_KEYS = [
  {i18nKey:'data.c0313', id: 'body', en: 'Body', zh: '体能', tw: '體能' },
  {i18nKey:'data.c0314', id: 'language', en: 'Language', zh: '语言', tw: '語言' },
  {i18nKey:'data.c0315', id: 'spatial', en: 'Spatial', zh: '空间', tw: '空間' },
  {i18nKey:'data.c0316', id: 'creativity', en: 'Creativity', zh: '创造力', tw: '創造力' },
  {i18nKey:'data.c0317', id: 'reasoning', en: 'Reasoning', zh: '推理', tw: '推理' },
  {i18nKey:'data.c0318', id: 'music', en: 'Music', zh: '乐感', tw: '樂感' },
  {i18nKey:'data.c0319', id: 'empathy', en: 'Empathy', zh: '共情', tw: '共情' },
  {i18nKey:'data.c0320', id: 'persistence', en: 'Persistence', zh: '毅力', tw: '毅力' }
];

export const HOBBIES = [
  {i18nKey:'data.c0321', id: 'drawing', en: 'Drawing & painting', zh: '绘画写生', tw: '繪畫寫生' },
  {i18nKey:'data.c0322', id: 'singing', en: 'Singing', zh: '歌唱', tw: '歌唱' },
  {i18nKey:'data.c0323', id: 'football', en: 'Football / athletics', zh: '足球与跑步', tw: '足球與跑步' },
  {i18nKey:'data.c0324', id: 'reading', en: 'Reading & writing', zh: '阅读写作', tw: '閱讀寫作' },
  {i18nKey:'data.c0325', id: 'cooking', en: 'Home cooking', zh: '家常烹饪', tw: '家常烹飪' },
  {i18nKey:'data.c0326', id: 'craft', en: 'Woodwork & repair', zh: '手工修造', tw: '手工修造' }
];

// 16 Life Grains mapped from 4 binary axes:
// A: Together(0) vs Work(1), B: Roots(0) vs Wind(1), C: Stillness(0) vs Waves(1), D: Today(0) vs Tomorrow(1)
export const SIXTEEN_GRAINS = [
  {i18nKey:'data.c0327', code: '0000', color: '#2E8B7D', en: 'The Quiet Hearth', zh: '守灯的人', tw: '守燈的人' },
  {i18nKey:'data.c0328', code: '0001', color: '#3E9A68', en: 'The Patient Gardener', zh: '慢种树的人', tw: '慢種樹的人' },
  {i18nKey:'data.c0329', code: '0010', color: '#C96A4A', en: 'The Warm Host', zh: '点亮客厅的人', tw: '點亮客廳的人' },
  {i18nKey:'data.c0330', code: '0011', color: '#D4833B', en: 'The Family Weaver', zh: '编织亲缘的人', tw: '編織親緣的人' },
  {i18nKey:'data.c0331', code: '0100', color: '#4B7FA6', en: 'The Gentle Witness', zh: '远方旁观者', tw: '遠方旁觀者' },
  {i18nKey:'data.c0332', code: '0101', color: '#5A78B8', en: 'The Letter Carrier', zh: '寄信去远方的人', tw: '寄信去遠方的人' },
  {i18nKey:'data.c0333', code: '0110', color: '#B84A62', en: 'The Open Road', zh: '随风而遇的人', tw: '隨風而遇的人' },
  {i18nKey:'data.c0334', code: '0111', color: '#9D4E7B', en: 'The Bridge Maker', zh: '架桥渡河的人', tw: '架橋渡河的人' },
  {i18nKey:'data.c0335', code: '1000', color: '#617A55', en: 'The Steady Hands', zh: '安静匠人', tw: '安靜匠人' },
  {i18nKey:'data.c0336', code: '1001', color: '#2F6F8F', en: 'The Keeper of Craft', zh: '积土成山的人', tw: '積土成山的人' },
  {i18nKey:'data.c0337', code: '1010', color: '#A6633C', en: 'The Breadwinner', zh: '扛起屋檐的人', tw: '扛起屋簷的人' },
  {i18nKey:'data.c0338', code: '1011', color: '#8C1D35', en: 'The Builder of Houses', zh: '筑巢引路的人', tw: '築巢引路的人' },
  {i18nKey:'data.c0339', code: '1100', color: '#6D649C', en: 'The Lone Lantern', zh: '独行点灯者', tw: '獨行點燈者' },
  {i18nKey:'data.c0340', code: '1101', color: '#3B828E', en: 'The Quiet Scholar', zh: '深水行舟者', tw: '深水行舟者' },
  {i18nKey:'data.c0341', code: '1110', color: '#C24D3A', en: 'The Starter of New Things', zh: '开辟新局的人', tw: '開闢新局的人' },
  {i18nKey:'data.c0342', code: '1111', color: '#B07D2B', en: 'The Pathfinder', zh: '远行探路者', tw: '遠行探路者' }
];

export const BADGES = [
  {i18nKey:'data.c0343',id:'border_crosser',en:'Border Crosser',zh:'跨越国界',tw:'跨越國界',description:{i18nKey:'data.c0344',en:'Build a life in another country.',zh:'在另一个国家开始生活。',tw:'在另一個國家開始生活。'}},
  {i18nKey:'data.c0345',id:'three_generations',en:'Three Generations',zh:'三代传承',tw:'三代傳承',description:{i18nKey:'data.c0346',en:'Continue a family into its third generation.',zh:'作为子女将家族延续至第三代。',tw:'作為子女將家族延續至第三代。'}},
  {i18nKey:'data.c0347', id: 'first_life', en: 'First Breath', zh: '初生之息', tw: '初生之息' },
  {i18nKey:'data.c0348', id: 'centenarian', en: 'Centenarian (95+)', zh: '长寿百岁', tw: '長壽百歲' },
  {i18nKey:'data.c0349', id: 'five_continents', en: 'Five Regions', zh: '跨越五大区', tw: '跨越五大區' },
  {i18nKey:'data.c0350', id: 'scholar', en: 'University Degree', zh: '学有所成', tw: '學有所成' },
  {i18nKey:'data.c0351', id: 'entrepreneur', en: 'Small Business', zh: '创业维艰', tw: '創業維艱' },
  {i18nKey:'data.c0352', id: 'grandparent', en: 'Three Generations', zh: '子孙满堂', tw: '子孫滿堂' },
  {i18nKey:'data.c0353', id: 'hobby_master', en: 'Craft Master (Lv.7+)', zh: '匠心独运', tw: '匠心獨運' },
  {i18nKey:'data.c0354', id: 'thoughtful', en: 'Thoughtful Soul', zh: '沉思笔记', tw: '沉思筆記' }
];

// Regional name pools covering all 7 regions cleanly
export const NAME_POOLS = {
  zh: {
    last: ['张','王','李','陈','林','黄','吴','刘','蔡','杨','许','郑','谢','郭','周','徐','孙','朱','高','何'],
    M: ['波','伟','明','磊','军','强','杰','宇','浩','轩','建华','志明','家豪','冠廷','承恩','柏翰'],
    F: ['敏','静','丽','芳','娟','婷','燕','洁','颖','雪','雅婷','怡君','诗涵','婉婷','佳颖','思妤'],
    enLast: ['Chen','Lin','Wang','Li','Zhang','Wu','Liu','Huang','Xu','Zhou'],
    enM: ['Bo','Wei','Hao','Ming','Jun','Kai','Zhiyuan','Jiayou'],
    enF: ['Mei','Lin','Fang','Ting','Ying','Min','Jia','Yuting']
  },
  ja: {
    last: ['Sato','Suzuki','Takahashi','Tanaka','Watanabe','Ito','Yamamoto','Nakamura','Kobayashi','Kato'],
    M: ['Ren','Haruto','Sota','Minato','Yuto','Kenji','Takumi','Kaito'],
    F: ['Yui','Aoi','Hina','Sakura','Mei','Rio','Haruka','Natsuki']
  },
  ko: {
    last: ['Kim','Lee','Park','Choi','Jung','Kang','Cho','Yoon','Jang','Lim'],
    M: ['Min-jun','Seo-jun','Do-yun','Ji-ho','Hyun-woo','Jun-seo'],
    F: ['Seo-yeon','Ji-woo','Ha-eun','Min-seo','Su-bin','Ye-rin']
  },
  in: {
    last: ['Patel','Sharma','Kumar','Singh','Yadav','Das','Verma','Gupta','Nair','Reddy','Meena'],
    M: ['Aarav','Vihaan','Aditya','Arjun','Rohan','Karan','Rahul','Vikram','Suresh'],
    F: ['Aadhya','Saanvi','Ananya','Diya','Kavya','Riya','Meera','Priya']
  },
  ar: {
    last: ['Hassan','Ahmed','Mohammed','Ali','Ibrahim','Mahmoud','Mansour','Nasser','Farouk','Saleh'],
    M: ['Omar','Yusuf','Tariq','Karim','Bilal','Zaid','Sherif','Nabil','Samir'],
    F: ['Layla','Amina','Nadia','Fatima','Yasmin','Salma','Huda','Maryam','Zainab']
  },
  af: {
    last: ['Okafor','Mensah','Diallo','Tshabalala','Mwangi','Kamau','Ngandu','Musa','Ndlovu','Abebe','Banda'],
    M: ['Kwame','Chinedu','Kofi','Tendai','Samuel','Benjamin','Dawit','Jabari','Olu'],
    F: ['Amina','Zuri','Nia','Chidinma','Makena','Faith','Grace','Sadia','Abena']
  },
  es: {
    last: ['Garcia','Rodriguez','Martinez','Lopez','Hernandez','Gonzalez','Perez','Sanchez','Silva','Torres','Rojas'],
    M: ['Mateo','Santiago','Diego','Lucas','Carlos','Javier','Luis','Andres'],
    F: ['Sofia','Valentina','Camila','Lucia','Mariana','Elena','Paula','Carmen']
  },
  en: {
    last: ['Smith','Johnson','Williams','Brown','Jones','Miller','Davis','Wilson','Taylor','Clark','Walker','Hall','Young','King'],
    M: ['Henry','James','Noah','Ethan','Liam','Daniel','Benjamin','Thomas','Arthur','Luke','Oliver','Owen'],
    F: ['Emma','Olivia','Clara','Grace','Hannah','Alice','Sophie','Charlotte','Nora','Ruby','Maya','Lucy']
  },
  eu: {
    last: ['Novak','Kowalski','Muller','Schmidt','Bernard','Dubois','Rossi','Bianchi','Petrov','Ivanov','Popov','Lindqvist'],
    M: ['Lukas','Niklas','Matteo','Hugo','Maksim','Viktor','Tomas','Jan','Aleksandr'],
    F: ['Anna','Lina','Sofia','Marta','Elena','Klara','Mila','Daria','Katrin']
  }
};

export const OCCUPATIONS = [
  {i18nKey:'data.c0355', id: 'farm', tiers: [1, 2], en: 'Farmhand', zh: '农耕劳动者', tw: '農耕勞動者' },
  {i18nKey:'data.c0356', id: 'labor', tiers: [1, 2, 3], en: 'Construction worker', zh: '建筑工人', tw: '建築工人' },
  {i18nKey:'data.c0357', id: 'vendor', tiers: [1, 2, 3], en: 'Market vendor', zh: '摊贩商户', tw: '攤販商戶' },
  {i18nKey:'data.c0358', id: 'factory', tiers: [2, 3], en: 'Factory technician', zh: '工厂技工', tw: '工廠技工' },
  {i18nKey:'data.c0359', id: 'driver', tiers: [2, 3], en: 'Delivery driver', zh: '运输司机', tw: '運輸司機' },
  {i18nKey:'data.c0360', id: 'clerk', tiers: [2, 3, 4], en: 'Shop clerk', zh: '店员', tw: '店員' },
  {i18nKey:'data.c0361', id: 'homemaker', tiers: [1, 2, 3], en: 'Homemaker', zh: '家庭主妇/主夫', tw: '家庭主婦/主夫' },
  {i18nKey:'data.c0362', id: 'nurse', tiers: [3, 4], en: 'Nurse', zh: '护士', tw: '護士' },
  {i18nKey:'data.c0363', id: 'teacher', tiers: [3, 4], en: 'School teacher', zh: '中小学教师', tw: '中小學教師' },
  {i18nKey:'data.c0364', id: 'mechanic', tiers: [2, 3, 4], en: 'Mechanic', zh: '维修技师', tw: '維修技師' },
  {i18nKey:'data.c0365', id: 'accountant', tiers: [3, 4, 5], en: 'Accountant', zh: '会计师', tw: '會計師' },
  {i18nKey:'data.c0366', id: 'engineer', tiers: [4, 5], en: 'Software engineer', zh: '软件工程师', tw: '軟體工程師' },
  {i18nKey:'data.c0367', id: 'doctor', tiers: [4, 5], en: 'Physician', zh: '执业医师', tw: '執業醫師' },
  {i18nKey:'data.c0368', id: 'owner', tiers: [3, 4, 5], en: 'Small business owner', zh: '小微店主', tw: '小微店主' }
];
