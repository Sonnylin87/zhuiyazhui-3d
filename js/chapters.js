// 每一章的內容：牆（原畫）、地面、立牌、台詞、同伴
// 立牌高度（世界單位，阿寶約 2.4）
export const SIZE = { leafA: 5.5, signA: 4.4, banyan: 15, trees4: 4.6, play4: 4.2, plant5: 3.4, tree5: 7.5, sign5: 3, bush5: 3.2, cactus7: 2.7, cactus7b: 2.9, baskets7: 1.25, stall7: 7, cage7: 2.1, veg7: 4.8, gem7: 1.2, rock9: 1.5, rock9b: 2.6, kiln9: 1.45, mound9: 2.4, rock9c: 1.3, dragon9: 11, temple10: 7, bush10: 2.5, bush10b: 3, bush10c: 1.3, rabbit10: 4.4, kid10: 3.4, zebra10: 3.4, cactus11: 2.4, pot13: 2.8, sign14: 3, post14: 2.7, birch15: 10, v2: 3.8, v4: 3.6, tree19: 8.5, tree19b: 8, tree19c: 6, trunk19: 13, mk1: 1.45, mk2: 2.5, mk3: 2.6, m1: 2.7, m2: 2.9, ship: 2.3, mom: 5, hug: 5.2, pile16: 7.5, puff16: 3.4, letter: 1.15, bear_skate: 3.6 };
export const LOW = new Set(['baskets7', 'rock9', 'kiln9', 'rock9c', 'bush10c', 'mk1', 'gem7']);
const W = (k, o = {}) => ({ w: k, ...o }), G = (n, props = []) => ({ gap: n, props });
export const CH = [
  { id: 1, leafy: 1, page: '內頁 1', name: '信飛走了', goal: '追著信，一路跑到復刻畫展', mus: 'chase', speed: 8, bg: 0xf4f7ee, H: 11.5, how: ['上下鍵換跑道，空白鍵跳', '手指上下滑換跑道，點一下跳'], friends: [],
    segs: [G(150, ['trees4', 'leafA', 'play4', 'tree5', 'bush5', 'trees4', 'leafA', 'plant5'], 'x'), W('b4', { H: 14, flat: 1 })], ground: [['g_pastel', 0, 999]],
    tall: ['tree5', 'plant5', 'bush5', 'trees4'], low: ['bush10c', 'gem7'], lead: 'abao', end: 'signA',
    say: [[0, 'p04_00', 'p04_01'], [.22, 'p04_02', 'p04_03', 'p04_04'], [.62, 'p04_05', 'p04_06'], [.9, 'p05_00', 'p05_01']], after: ['p05_02', 'p05_03'] },
  { id: 2, count: 1, page: '內頁 2–4', name: '老市場', goal: '在市場裡找幫手：小女孩、牛老闆、三隻小鴨', mode: 'market', need: ['d1', 'd2', 'd3', 'g_gold', 'veg7', 'stall7', 'tree5', 'plant5', 'bush5'], mus: 'market', speed: 0, bg: 0xfaf6ea, H: 11.5, how: ['方向鍵自由走動，走過去就能碰到', '按住往想去的方向拖'], friends: [], zig: 1,
    segs: [W('w5a'), W('w5b'), W('w5c'), W('w5d'), G(28, ['plant5', 'tree5', 'sign5', 'leafA']), W('w6a'), W('w6b'), G(28, ['stall7', 'leafA', 'veg7']), W('w7a'), W('w7b'), G(26, ['cactus7', 'stall7', 'cactus7b'])], ground: [['g_sand', 0, 150], ['g_green', 140, 999]],
    tall: ['cactus7', 'cactus7b', 'cage7', 'veg7', 'v4'], low: ['baskets7', 'gem7'], lead: 'abao',
    say: [[0, 'p05_04', 'p05_05', 'p05_06']] },
  { id: 3, count: 1, page: '內頁 5–6', name: '蓮池潭釣信', goal: '甩出釣竿，釣到信 4 次', mode: 'fish', x0: 27, need: ['abao_rod', 'fish', 'g_gold', 'w9', 'dragon9', 'bush5', 'rock9b', 'rock9c', 'shadow_abao', 'shadow_girl', 'shadow_bull', 'shadow_bear'], mus: 'dragon', speed: 0, bg: 0xf7f3e2, H: 11.5, how: ['紅線對準信的時候按空白鍵', '紅線對準信的時候點一下'], friends: [], zig: 1,
    segs: [W('w8b'), W('w8c'), W('w8d'), W('w8a')], sea: 1, ground: [['g_sea', -40, 40]],
    tall: ['rock9b', 'mound9', 'plant5', 'v2'], low: ['rock9', 'kiln9', 'rock9c'], lead: 'abao',
    say: [[0, 'p08_00', 'p08_02']] },
  { id: 4, page: '內頁 7', name: '一起跳繩', goal: '繩子掃到腳邊時跳起來，跳過 10 下', mode: 'rope', mus: 'market', speed: 0, bg: 0xf6f7f2, H: 11.5, how: ['繩子快到腳邊時按空白鍵', '繩子快到腳邊時點一下'], friends: ['bear', 'ducks', 'bull', 'girl'], segs: [W('w10', { flat: 1 })], ground: [['g_green', -40, 999]], lead: 'abao',
    say: [[0, 'p10_00', 'p10_01', 'p10_02'], [.5, 'p10_03', 'p10_04'], [.8, 'p10_05']] },
  { id: 5, bare: 1, page: '內頁 8', name: '大象溜滑梯', goal: '從鼻子彈出去，落在下一隻大象的背上', mode: 'hills', mus: 'chase', speed: 0, bg: 0xf5f7ef, H: 17, how: ['按住空白鍵：滑行加速、空中俯衝', '按住螢幕：滑行加速、空中俯衝'], friends: ['girl', 'bull', 'ducks', 'bear'], eleph: 4,
    segs: [W('w11', { flat: 1 }), G(38, ['temple10', 'cactus11', 'bush10b', 'tree19b']), W('w11', { flat: 1 }), G(26, ['bush10', 'temple10', 'tree19b']), W('w11', { flat: 1 }), G(38, ['bush10b', 'tree19b', 'temple10']), W('w11', { flat: 1 }), G(38, ['tree19b', 'bush10'])], ground: [['g_green', -40, 999]],
    tall: ['cactus11', 'pot13'], low: ['bush10c'], lead: 'abao',
    say: [[0, 'p11_00'], [.3, 'p11_01', 'p11_02'], [.6, 'p11_03']] },
  { id: 6, count: 1, page: '內頁 9', name: '渡輪', goal: '開船把信頂回空中，撞掉所有葉子', x0: 48, mode: 'bounce', mus: 'sea', speed: 0, bg: 0xf3f8fa, H: 11.5, how: ['左右鍵開船', '按住拖著船走'], friends: [], sea: 1,
    segs: [W('w12', { flat: 1 }), W('w12', { flat: 1, flip: 1 }), W('w12', { flat: 1 })], ground: [['g_sea', -60, 60]],
    tall: ['ship', 'ship', 'rock9b'], low: ['rock9c'], lead: 'boat',
    say: [[0, 'p12_00', 'p12_01'], [.3, 'p12_02'], [.6, 'p12_03', 'p12_04']] },
  { id: 7, count: 1, page: '內頁 10–11', name: '騎車去辦桌', goal: '跟載著信的機車比賽，看誰先到柴山', mode: 'pedal', mus: 'chase', speed: 0, bg: 0xf8f5ea, H: 11.5, how: ['左鍵、右鍵輪流按，越快越好', '螢幕左邊、右邊輪流點'], friends: ['girl', 'cart', 'bear'],
    segs: [W('w13', { flat: 1 }), G(30, ['pot13', 'stall7', 'leafA']), W('w14', { flat: 1 }), G(34, ['tree19c', 'veg7', 'temple10', 'tree5']), W('w13', { flat: 1 }), G(30, ['stall7', 'tree19c', 'pot13']), W('w14', { flat: 1 })], ground: [['g_sand', 0, 110], ['g_green', 96, 212], ['g_red', 198, 999]],
    need: ['m2'], tall: ['pot13', 'm1', 'm2', 'sign14', 'v2'], low: ['baskets7', 'bush10c'], lead: 'abao_bike', end: 'post14',
    say: [[0, 'p13_00', 'p13_01'], [.22, 'p13_02', 'p13_03'], [.42, 'p14_00'], [.55, 'p14_01', 'p14_02'], [.84, 'p14_03', 'p14_04']] },
  { id: 8, page: '內頁 12–13', name: '柴山大碰撞', goal: '一二三木頭人，猴子回頭的時候不能動', mode: 'statue', need: ['mk2', 'mk3'], mus: 'market', speed: 0, bg: 0xfaf1ea, H: 11.5, how: ['按住空白鍵往前走，放開就停', '按住螢幕往前走，放開就停'], friends: ['girl', 'bull', 'ducks', 'bear'], ropes: 1,
    segs: [G(26, ['birch15', 'bush5', 'birch15']), W('w15', { flat: 1 }), G(28, ['birch15', 'tree19c', 'birch15']), W('w15', { flat: 1 }), G(34, ['tree19', 'birch15', 'tree5'])], ground: [['g_red', -40, 999]],
    tall: ['mk2', 'mk3', 'tree5', 'bush5'], low: ['mk1', 'bush10c'], lead: 'abao', crash: 1,
    say: [[0, 'p15_00'], [.85, 'p15_01']] },
  { id: 9, leafy: 1, bare: 1, page: '內頁 14–17', name: '飛到媽媽手上', goal: '這一頁換你當風，把信吹到媽媽手上', mode: 'wind', need: ['leafA', 'plant5'], mus: 'slow', speed: 0, bg: 0xfbfaf4, H: 16, how: ['方向鍵吹信', '按住往想吹的方向拖'], friends: ['girl', 'bull', 'ducks', 'bear'],
    segs: [G(24, ['tree19', 'tree19b', 'tree19c']), W('b16', { flat: 1, H: 12.5 }), G(22, ['tree19c', 'tree19b']), W('b17', { flat: 1, H: 12.5 }), G(28, ['tree19c', 'tree19b', 'tree19'])], ground: [['g_pastel', -40, 999]],
    tall: [], low: [], lead: 'abao', end: 'mom', say: [[0, 'p16_03']] }
];
