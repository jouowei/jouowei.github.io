// 收費站大富翁：DOC-1 股市生存戰 — 純規則。沒有 DOM、沒有 Math.random、沒有 Date。
// 每一家公司的真相與每一張卡的對錯，都照指揮官 DOC-1 理論基座（Notion 31bd5d73-445b-8139-8ef2-d5f00d949c6c，2026-12-08 版）、
// 租｜理論章（42ad5d73-445b-8141-8d10-ff1a33b7e78d）、METH-09 租金封頂譜系、付錢的人｜理論頁判定。
// 公司全是虛構的；數字是遊戲用的教學數字，不是任何真實讀數。單位：萬元。
(() => {
  const T = (typeof window !== 'undefined' && window.GA_TUNE) || {};
  const START = 100;
  const DAYS = T.days ?? 36;
  // 難度只改兩條線：過關線（撐完 24 天時淨值要到多少）與出局線（淨值跌到多少就出局）。
  // 牌組、事件與每一張牌的對錯都不變，所以同一天的今日挑戰，三種難度翻到的是同一副牌。
  const DIFFS = {
    easy: { name: '入門', win: T.easyWin ?? 130, lose: 30 },
    normal: { name: '標準', win: T.win ?? 160, lose: 40 },
    hard: { name: '高手', win: T.hardWin ?? 190, lose: 50 },
  };
  let nextDiff = (typeof window !== 'undefined' && window.GA_DIFF) || 'normal';
  const LOSE_AT = DIFFS.normal.lose;
  const WIN_AT = DIFFS.normal.win;
  const PAYDAY = 5;     // 經過或停在發薪日：本業薪水入帳
  const LOAN_RATE = 0.05;  // 每次經過發薪日付一次利息
  const MARGIN_LINE = T.margin ?? 2.0; // （現金＋持股）/ 借款 低於這條線 → 強制平倉

  const RULES = {
    K1: { title: '收費站＞溫度計', quote: '瓶頸控制者＞瓶頸消費者：收費站＞溫度計。', where: 'DOC-1 二 #3' },
    K2: { title: '付錢的人用自己賺的錢', quote: '真正的稀缺，是付錢的人用自己賺來的錢買單。', where: 'DOC-1 零・宣言' },
    K3: { title: '稀缺的四個來源', quote: '來源越多越堅固；只有法規一項者最多 TRADE。', where: 'DOC-1 一之 5' },
    K4: { title: '位置對、價格錯也賺不到', quote: '超額報酬只來自市場低估的那一段收租能力。', where: 'DOC-1 一之 1 第四句' },
    K5: { title: '過熱期不進場', quote: 'W1 出清、W2 共振、W3 過熱，以物理讀數判定，不以時間判定。', where: 'DOC-1 五・Wave' },
    K6: { title: '出場只認三條件', quote: '出場只認三條件——供給追上需求、需求被繞過、需求消失。估值不進出場。', where: 'DOC-1 五・賣' },
    K7: { title: '物理優先於情緒', quote: '物理 vs 情緒＝物理優先。', where: 'DOC-1 三・衝突覆寫' },
    K8: { title: '別造毀滅機器', quote: '分母 ≈ 0＋靠信用窗口永不關閉＋尾部一次歸零＝ruin machine。風控正確 ≠ 有 edge。', where: 'DOC-1 一之 7、六' },
    K9: { title: '短缺租不是力量租', quote: '短缺租：全行業都賺，強者和弱者一起賺，短缺一解就沒。力量租的判法：短缺結束後，它和同業的毛利差還在不在。', where: 'DOC-1 租｜理論章 第二節（節錄）' },
    K10: { title: '剛性完好不等於收得到租', quote: '剛性完好 ≠ 收得到租。', where: 'DOC-1 一之 5；租｜理論章 第三節' },
    K11: { title: '看收費站自己的自由現金流', quote: '看自由現金流：付錢的人的，和收費站自己的。', where: 'DOC-1 零・宣言；二 #5 讀法（三個漏口：租賃、應收保理與供應商融資、股票酬勞）' },
    K12: { title: '活過信用收手', quote: '贏家缺錢時，出錢的人訂條件；位置完好、現金破的公司被便宜賣出。', where: 'DOC-1 租｜理論章 第六節（節錄）' },
    K13: { title: '借錢的三條鐵律', quote: 'R-03 三鐵律＝對照基準：質押維持率 ≥500%／借款 ≤組合市值 20%／緊急預備金＞總貸款。', where: 'DOC-1 六・安全層' },
  };

  const SECTORS = {
    grid: '電網與電力', semi: '半導體', health: '醫療', energy: '能源與原物料', fin: '金融基礎設施',
    trans: '航運・航太・交通', cons: '消費與品牌', ai: 'AI 應用', local: '地方實體', soft: '軟體與標準',
  };

  // 被戳破時會碰上的事件：margin＝財報見真章、credit＝信用收緊、supply＝新產能投產、policy＝政策翻轉、priced＝價格已算進去
  const EXP = {
    K1: ['margin'], K2: ['credit'], K3: ['policy'], K4: ['priced'], K5: ['supply'],
    K9: ['supply'], K10: ['margin'], K11: ['credit', 'margin'], K12: ['credit'], FIN: ['margin', 'credit', 'priced'],
  };

  // [id, 產業, 真相(good/trap/reg), 規則, 公司, 簡介, 標題, 四條線索, 真相說明]
  const C = [
    // ── 電網與電力 ──
    ['g1', 'grid', 'good', ['K1', 'K2'], '北嶺特高壓變壓器', '電網用 500kV 變壓器', '交期排到三年後　今年第三度漲價',
      [['supply', '全國做得出這種變壓器的只有兩家，它佔七成'], ['time', '交期 3 年；新廠從動工到投產要 4 年'], ['margin', '今年漲價三次，成本沒跟著漲，毛利率從 22% 升到 31%'], ['payer', '買家是電力公司，用電費收入付款']],
      '它賣的東西印不出來：別人要好幾年才蓋得出新廠。它漲價、成本卻不漲，付錢的人用本業收入付款——這是站在瓶頸上的收費站。'],
    ['g2', 'grid', 'trap', ['K1'], '赤嶼資料中心營建', '承包資料中心工程', '營收創新高　毛利卻一路縮水',
      [['supply', '變壓器與開關設備交期 2 年，工程一再延後'], ['price', '設備漲價，它的固定總價合約吃下差額'], ['margin', '營收創新高，毛利率卻從 11% 掉到 7%'], ['crowd', '法人說它「站在 AI 浪頭上」']],
      '它站在浪頭，卻是被瓶頸夾住的那一方：設備印不出來，漲價吞掉它的毛利。忙不等於收租——它是溫度計。'],
    ['g3', 'grid', 'trap', ['K4'], '晨曦電網變壓器', '大型電力變壓器', '一年漲四倍　「AI 電力股」當紅',
      [['supply', '瓶頸控制者，交期 3 年'], ['time', '對手三座新廠後年投產；悲觀估計，瓶頸還能撐 2 年'], ['price', '現在的股價，要瓶頸撐 10 年才賺得到每年 10%'], ['crowd', '一年漲了四倍，被稱為「AI 電力股」']],
      '收費站是真的，但市價要它撐 10 年，它只撐得住 2 年。市場已經多算了 8 年的租——位置對、價格錯。'],
    ['g4', 'grid', 'good', ['K4'], '白溪電網開關', '中高壓開關設備', '交期兩年　市場仍當它是傳統股',
      [['supply', '瓶頸控制者，交期 2 年'], ['time', '悲觀估計，瓶頸還能撐 6 年'], ['price', '現在的股價，只要瓶頸撐 3 年就賺得到每年 10%'], ['crowd', '市場還把它當成無聊的傳統工業股']],
      '股價只要它撐 3 年，它悲觀還能撐 6 年。市場少算了那段租——超額報酬就來自這段被低估的收租能力。'],
    ['g5', 'grid', 'good', ['K4'], '赤松電力電纜', '高壓海底電纜', '海纜產能　排到 2030 年',
      [['supply', '高壓海底電纜全球四家，產能排到 2030 年'], ['time', '悲觀估計，瓶頸還能撐 6 年'], ['price', '現在的股價，只要瓶頸撐 3 年就賺得到每年 10%'], ['payer', '買家是電網公司，用核准的電價收入付款']],
      '市場少算了三年的租，付錢的人也付得起。這是位置對、價格也對。'],
    ['g6', 'grid', 'trap', ['K10'], '北原發電廠', '區域型燃氣電廠', '電力吃緊　電價卻被上限卡住',
      [['supply', '區域電力吃緊，備轉容量只剩 5%'], ['reg', '主管機關對容量價格設了上限'], ['margin', '電價漲不上去，燃料成本卻在漲'], ['crowd', '新聞說「電力短缺，電廠大賺」']],
      '缺電是真的，但價格上限把租留在買方——這是規則封頂。DOC-1 的讀法：價格上限是對走不掉的存量課稅。剛性完好，不等於收得到租。'],
    ['g7', 'grid', 'trap', ['K12'], '冰原資料中心開發', '持有電力許可的機房用地', '手握電力許可　錢卻是短借長用',
      [['supply', '手上有電力許可的土地，別人排隊要五年'], ['debt', '蓋機房的錢全靠短期過橋貸款'], ['debt', '貸款明年到期，要靠發新股或高息債接'], ['crowd', '股價今年漲了兩倍']],
      '位置稀缺，但錢是短借長用。信用窗口一關，過橋貸款接不上，位置會被便宜賣給有現金的人——租落在出錢救它的人手上。'],
    // ── 半導體 ──
    ['s1', 'semi', 'trap', ['K1'], '青嶼伺服器組裝', '替雲端公司組裝 AI 伺服器', '搭上 AI 列車　毛利卻從 9% 掉到 6%',
      [['supply', '高頻寬記憶體全球缺貨，交期拉長到 40 週'], ['price', '它向三家供應商搶貨，進貨價一年漲了 35%'], ['margin', '售價要跟客戶議價，毛利率從 9% 掉到 6%'], ['crowd', '訂單排到明年，新聞說它「搭上 AI 列車」']],
      '缺的是它要買的東西，不是它賣的東西。缺貨讓它成本上升、毛利變薄——它只是量出瓶頸有多熱的溫度計。'],
    ['s2', 'semi', 'good', ['K1', 'K2'], '石岡高純度石英', '晶圓長晶用石英坩堝', '原料只剩兩處礦區　報價漲四成',
      [['supply', '原料是特定礦區的高純石英砂，全球只有兩處'], ['time', '新礦區從探勘到量產要 6 年'], ['margin', '今年報價漲 40%，成本幾乎不動'], ['payer', '買家是矽晶圓廠，用本業現金付款']],
      '原料與產能都印不出來，它漲價而成本不動，付錢的人用本業賺的錢——收費站。'],
    ['s3', 'semi', 'trap', ['K2'], '星砂算力機房', '出租 GPU 機櫃', '機櫃全滿　租金一年漲四成',
      [['supply', '機櫃全滿，租金一年漲 40%'], ['payer', '前五大客戶都是成立不到兩年的模型新創'], ['debt', '客戶的錢主要來自創投與發債，本業收入只付得起一成租金'], ['debt', '它自己也借錢蓋新機房']],
      '機櫃全滿，但付租金的人靠借來的錢活著。需求若靠借款撐著，信用一收，缺貨會跟著消失——那份稀缺是信用造的。'],
    ['s4', 'semi', 'trap', ['K2'], '雲杉伺服器機櫃', '液冷伺服器機櫃', '訂單排滿一年　自由現金流卻是負的',
      [['supply', '訂單排滿一年，產線三班制'], ['payer', '最大客戶是新創雲端，買機櫃的錢一半是它提供的分期'], ['debt', '它把應收帳款賣給銀行換現金'], ['margin', '帳上營收大增，自由現金流卻是負的']],
      '付錢的人用的是它借出去的錢。DOC-1 的讀法：收費站若真的硬，不需要替買方出錢——看到它替買方出錢，不是它沒那麼硬，就是買方沒那麼有錢。'],
    ['s5', 'semi', 'good', ['K2', 'K1'], '澄河液冷零件', '資料中心液冷快接頭', '新對手送樣兩年　仍未通過認證',
      [['supply', '全球只有三家做得出來，它的良率最高'], ['payer', '客戶是四家大型雲端公司，用本業賺來的現金付款'], ['time', '新對手送樣兩年，仍未通過認證'], ['margin', '今年報價上調 12%，客戶照單全收']],
      '付錢的人現金滿手，用本業賺的錢付款，還願意接受漲價。這份需求不靠借款，信用收緊也不會消失。'],
    ['s6', 'semi', 'good', ['K2', 'K1'], '鷺洲光阻劑', '先進製程光阻', '先進製程光阻　只有兩家過關',
      [['supply', '先進製程光阻只有它和另一家通過認證'], ['payer', '客戶是晶圓代工龍頭，用本業賺的現金付款'], ['time', '新供應商認證要 2 年'], ['margin', '報價今年調漲 8%，客戶沒有砍單']],
      '付錢的人現金滿手，又換不掉它。這份需求信用收緊也還在。'],
    ['s7', 'semi', 'good', ['K3'], '玄晶光通訊', '矽光子封裝', '下一代交換器　都用它的介面規格',
      [['time', '良率靠十年累積的製程經驗，對手學不快'], ['supply', '擴產要蓋無塵室與專用設備，至少兩年'], ['net', '三大交換器廠下一代設計都以它的介面規格為準'], ['payer', '付款的是自有現金充足的雲端公司']],
      '它的稀缺有三個來源：時間、物理、網路。來源越多越堅固，可以放大部位。'],
    ['s8', 'semi', 'good', ['K3'], '冠岩 EUV 光罩護膜', '極紫外光罩保護膜', '十年良率經驗　對手樣品頻破損',
      [['time', '材料配方靠十多年良率經驗，對手樣品破損率高'], ['supply', '專用設備交期 18 個月'], ['net', '曝光機廠的下一代機台以它的規格設計'], ['payer', '客戶是現金充足的先進製程晶圓廠']],
      '時間、物理、網路三個來源一起撐著它的稀缺。來源越多越堅固。'],
    ['s9', 'semi', 'trap', ['K9'], '海岸記憶體', '標準型記憶體', '記憶體合約價　一季漲五成',
      [['price', '記憶體缺貨，合約價一季漲 50%'], ['margin', '三家同業毛利一起翻倍'], ['debt', '三家都宣布明年大擴產'], ['crowd', '它的毛利和最弱的那家只差兩個百分點']],
      '多家一起賣、一起漲、一起擴產——這是全行業的短缺租。DOC-1 記的例子：記憶體在資本寬鬆時從瓶頸變成商品。'],
    ['s10', 'semi', 'trap', ['K4'], '鼎岩記憶體', '高頻寬記憶體', '全市場都在談它',
      [['supply', '確實是瓶頸控制者，產能全滿'], ['time', '對手新廠明後年投產；悲觀估計，瓶頸還能撐 3 年'], ['price', '現在的股價，要瓶頸撐 12 年才賺得到每年 10%'], ['crowd', '全市場都在談它']],
      '位置判對了，價格判錯了。DOC-1 舉的例子：2000 年高點買進 Cisco，16 年後總報酬約只有高點的一半。'],
    ['s11', 'semi', 'good', ['K4'], '雲嶺特殊玻璃基板', '封裝用玻璃基板', '市場還當它是面板材料股',
      [['supply', '玻璃基板全球兩家能量產，它良率較高'], ['time', '悲觀估計，瓶頸還能撐 5 年'], ['price', '現在的股價，只要瓶頸撐 2 年就賺得到每年 10%'], ['crowd', '市場還把它當成景氣循環的面板材料股']],
      '股價只要它撐 2 年，它悲觀撐得了 5 年。市場還用舊眼光看它，少算了 3 年的租。'],
    ['s12', 'semi', 'trap', ['K5'], '長堤光模組', '資料中心光模組', '「供不應求到 2028」成全市場共識',
      [['debt', '十家廠商同時擴產，資本支出是折舊的 2.5 倍'], ['supply', '新產能下半年陸續開出'], ['price', '報價已經連續三個月沒漲'], ['crowd', '「供不應求到 2028 年」是全市場共識']],
      '投資遠大於折舊、新產能將開、價格停漲——W3 過熱。共識最一致的時候，供給正在追上來。'],
    ['s13', 'semi', 'trap', ['K5'], '金埕銅箔', '電路板用銅箔', '「這次不一樣，需求永遠追不上」',
      [['debt', '全產業資本支出比去年多了三倍'], ['supply', '四座新廠今年陸續投產'], ['price', '報價已經連續兩季沒漲'], ['crowd', '新聞說「這次不一樣，需求永遠追不上」']],
      '資本支出暴增、新產能投產、價格停漲——這是 W3 過熱：供給正在追上需求。最熱鬧的時候，正是不進場的時候。'],
    ['s14', 'semi', 'good', ['K5'], '灰嶺玻纖布', '電路板用玻纖布', '同業關廠三年　庫存終於見底',
      [['supply', '過去三年同業紛紛關廠，資本支出低於折舊'], ['supply', '產業庫存已經見底'], ['payer', '下游訂單開始回來，現有產能不夠'], ['crowd', '股價還在低檔，沒人在談']],
      '同業關廠、投資低於折舊、庫存見底、訂單回來——W1 出清：供給退出了，需求還在。冷清的時候，正是左側進場的時候。'],
    ['s15', 'semi', 'good', ['K10'], '澄湖半導體量測', '晶圓量測設備', '合約能調價　毛利三年升 9 個百分點',
      [['supply', '這種量測設備全球只有兩家'], ['payer', '客戶分散在二十多家晶圓廠，沒有一家超過一成'], ['margin', '合約有調價條款，毛利率三年升了 9 個百分點'], ['reg', '沒有價格管制，也沒有政府持股']],
      '一一檢查封頂機制：兩家賣、客戶分散、合約能調價、沒有管制或主權分租——租沒被拿走，才收得到。'],
    ['s16', 'semi', 'trap', ['K10'], '凌雲伺服器電源', '伺服器電源供應器', '產線滿載　大客戶仍要求年年降價',
      [['supply', '交期 30 週，產線滿載'], ['net', '規格由三家雲端大廠自己設計，它照圖生產'], ['payer', '三家大客戶占營收九成'], ['margin', '每年議價都要降 5%']],
      '規格是買方寫的、客戶集中又會每年砍價——租落在買方手上。忙到滿載的供應商，不一定是收費站。'],
    ['s17', 'semi', 'good', ['K12'], '澄空晶圓檢測', '晶圓缺陷檢測設備', '槓桿基金爆倉　半導體股一天全跌兩成',
      [['crowd', '槓桿基金爆倉，半導體股一天全跌 20%'], ['debt', '公司帳上淨現金等於兩年營收'], ['supply', '檢測設備全球兩家，訂單沒有取消'], ['payer', '客戶是現金滿手的晶圓廠']],
      '跌的是借錢的人被迫賣出，不是它的瓶頸。淨現金加上完好的位置——它不需要任何人救，有現金的一方才是訂條件的人。'],
    ['s18', 'semi', 'good', ['K1', 'K2', 'K4'], '霧峰先進封裝設備', '混合鍵合設備', '不在任何熱門榜上的設備廠',
      [['supply', '全球只有兩家做得出這道製程的設備'], ['payer', '客戶是晶圓代工龍頭，用本業利潤付款'], ['price', '股價只要瓶頸撐 4 年就賺得到每年 10%；悲觀估計撐得了 7 年'], ['crowd', '不在任何熱門股排行榜上']],
      '三件事一起成立：控制瓶頸、付錢的人用自己賺的錢、市場還少算了好幾年的租——「趁市場還沒定價，買進印不出來的稀缺」。'],
    ['s19', 'semi', 'good', ['K1', 'K2', 'K4'], '峰灣先進封裝基板', '高階封裝基板', 'AI 晶片大廠　預付訂金鎖產能',
      [['supply', '高階封裝基板全球三家，它的層數最高'], ['payer', '客戶是現金滿手的晶片大廠，預付訂金鎖產能'], ['price', '股價只要瓶頸撐 3 年就賺得到每年 10%；悲觀估計撐得了 5 年'], ['crowd', '法人覺得它「只是基板廠」']],
      '控制瓶頸、付錢的人用自己的錢還預付訂金、市場少算兩年的租——三件事一起成立。'],
    // ── 醫療 ──
    ['h1', 'health', 'good', ['K2', 'K1'], '白鷺手術機械臂耗材', '手術機械臂專用器械', '每一台刀　都要換新器械',
      [['net', '全國四百台手術機械臂都只能用它的器械'], ['payer', '付錢的是醫院，用手術收入付款'], ['margin', '器械單價年年調漲，醫院照用'], ['time', '對手的系統還要三年才拿得到許可']],
      '付錢的人用手術賺來的錢付，每用一次就要買一次，換系統的代價又高——這份需求不靠借款，信用收緊也不會消失。'],
    ['h2', 'health', 'trap', ['K4'], '玉衡減重藥', '新一代減重藥', '媒體稱「世紀神藥」',
      [['supply', '新一代減重藥只有兩家量產'], ['time', '專利還有 8 年；悲觀估計，獨占還能撐 6 年'], ['price', '現在的股價，要它撐 16 年才賺得到每年 10%'], ['crowd', '媒體稱它「世紀神藥」']],
      '位置是真的，但市價要它撐 16 年，專利悲觀只撐 6 年——市場已經把租算進去還多算十年。'],
    ['h3', 'health', 'good', ['K10'], '藍湖醫學檢驗試劑', '檢驗機台專用試劑', '上千家醫院　機台只吃它的試劑',
      [['net', '醫院的檢驗機台只吃它的試劑'], ['payer', '付錢的是上千家醫院與診所，各自量都很小'], ['margin', '試劑單價每年漲 3%，客戶不太在意'], ['reg', '試劑不在價格管制名單內']],
      '付錢的人多而分散、試劑占他們成本很小、換機台又麻煩，價格也沒被管——租留在它手上。'],
    ['h4', 'health', 'good', ['K11'], '晴川眼科耗材', '白內障手術耗材', '零負債　自由現金流占營收 28%',
      [['net', '醫院的設備只用它的耗材'], ['margin', '自由現金流占營收 28%，股票酬勞只占 1%'], ['debt', '零負債，沒有賣應收帳款'], ['payer', '付錢的是醫院，用手術收入付']],
      '漏口一一檢查：股票酬勞很少、沒有保理、沒有負債——帳上的自由現金就是收費站真正收到的租。'],
    ['h5', 'health', 'trap', ['K12'], '金沙醫院集團', '區域醫院連鎖', '賣掉大樓再租回來　兩年後大債到期',
      [['supply', '地區唯一的重症醫院群'], ['debt', '把醫院大樓賣掉再租回來，每年租金占營收兩成'], ['debt', '還有一筆大額債券兩年後到期'], ['margin', '付完租金與利息，自由現金流是負的']],
      '位子再好，租金和債務先把錢拿走了。信用一收，出錢的人訂條件——租落在救援者手上。'],
    ['h6', 'health', 'trap', ['K1'], '康橋學名藥', '學名藥廠', '藥荒延燒　「藥廠大賺」？',
      [['supply', '原料藥全球只有兩家供應，今年斷貨兩次'], ['price', '原料藥價格一年漲 60%'], ['margin', '藥品售價被壓住，毛利率從 30% 掉到 12%'], ['crowd', '新聞說「藥荒，藥廠大賺」']],
      '缺的是它要買的原料藥，不是它賣的藥；售價又被壓住——溫度計，租落在原料藥廠手上。'],
    // ── 能源與原物料 ──
    ['e1', 'energy', 'good', ['K1', 'K2'], '翠峰燃氣渦輪葉片', '發電燃氣渦輪單晶葉片', '單晶葉片交期　排到 2029 年',
      [['supply', '全球三家做得出單晶葉片，它佔一半'], ['time', '新產線認證要 3 年，交期已排到 2029 年'], ['margin', '合約改成每年調價，毛利率逐季升'], ['payer', '買家是發電設備大廠，用訂金與本業現金付款']],
      '它賣的東西多年內印不出來，價格跟著稀缺調整，付錢的人付得起——收費站，不是溫度計。'],
    ['e2', 'energy', 'good', ['K5'], '舊港精煉銅', '銅冶煉', '五年沒有新冶煉廠　庫存十年低點',
      [['supply', '五年沒有新冶煉廠開工，兩家老廠關閉'], ['debt', '全產業資本支出低於折舊三年'], ['supply', '精煉銅庫存降到十年低點'], ['payer', '電網與工廠訂單持續增加']],
      '供給退出、投資低於折舊、庫存見底、需求還在——W1 出清。沒人想投資的時候，正是左側進場的時候。'],
    ['e3', 'energy', 'good', ['K5'], '白楊鈾轉化', '鈾轉化服務', '老廠關閉後　電力公司回頭簽長約',
      [['supply', '十年前價格崩跌，兩座轉化廠關閉'], ['debt', '剩下的業者多年沒擴產，資本支出低於折舊'], ['supply', '轉化服務庫存降到歷史低點'], ['payer', '電力公司開始簽長約，用電費收入付款']],
      '老產能關掉、沒人擴產、庫存見底、長約回來——W1 出清，供給退出了、需求還在。'],
    ['e4', 'energy', 'trap', ['K5'], '北海鋰鹽', '電池級鋰鹽', '五座新礦同時投產　鋰價兩季沒漲',
      [['debt', '全產業資本支出是折舊的三倍'], ['supply', '五座新礦場今年同時投產'], ['price', '鋰價連兩季沒漲，現貨開始低於合約價'], ['crowd', '分析師說「電動車需求永遠填不滿」']],
      '投資遠大於折舊、新礦同時投產、價格停漲——W3 過熱。最熱鬧的時候，供給正在追上需求。'],
    ['e5', 'energy', 'good', ['K3'], '霞關核級鍛件', '反應爐壓力容器鍛件', '全球三台萬噸水壓機',
      [['supply', '全球只有三台萬噸級水壓機做得出這種鍛件'], ['time', '新水壓機與廠房要 5 年以上'], ['reg', '核安認證要 3 到 4 年'], ['payer', '買家是電力公司，用電費收入付款']],
      '物理、時間、法規三個來源疊在一起。法規只是其中一項，不是唯一一項，所以能放大部位。'],
    ['e6', 'energy', 'good', ['K11'], '灣岸天然氣管線', '跨州天然氣管線', '擴建靠自己賺的錢　負債逐年下降',
      [['supply', '這個州唯一跨山的天然氣管線'], ['margin', '費率長約綁定通膨調整，自由現金流穩定成長'], ['debt', '擴建用自由現金流支付，負債逐年下降'], ['payer', '付錢的是電力公司與化工廠，用本業收入付']],
      '收費站自己的錢是真的：擴建靠自己賺的現金，負債在降，付錢的人也付得起。'],
    ['e7', 'energy', 'good', ['K1', 'K2', 'K4'], '雪原核燃料濃縮', '鈾濃縮服務', '冷門公用事業股　簽下十年長約',
      [['supply', '西方只有兩家能做這種濃縮服務'], ['payer', '電力公司簽 10 年長約，用電費收入付款'], ['price', '股價只要瓶頸撐 5 年就賺得到每年 10%；悲觀估計撐得了 9 年'], ['crowd', '市場還把它當成冷門公用事業股']],
      '收費站、付錢的人付得起、市場少算四年——宣言說的「趁市場還沒定價，買進印不出來的稀缺」。'],
    ['e8', 'energy', 'good', ['K12'], '冠峰工業氣體', '半導體與醫療用特殊氣體', '基金被迫贖回　好公司一週跌三成',
      [['crowd', '基金遭大量贖回被迫賣股，它一週跌了 30%'], ['debt', '公司淨現金，沒有任何債務到期'], ['supply', '長約與產能都沒有變，交期照舊'], ['payer', '客戶是晶圓廠與醫院，用本業現金付款']],
      '股價跌是別人被迫賣，不是它出事。它手上有現金、位置完好——轉折點時，有現金的人才是訂條件的人。'],
    ['e9', 'energy', 'trap', ['K10'], '南嶼稀土分離', '國內唯一稀土分離廠', '國家隊入股兩成　再抽營收 15%',
      [['supply', '國內唯一的稀土分離廠'], ['reg', '政府入股兩成，另抽營收的 15% 換出口許可'], ['margin', '售價上漲時，多出的錢有一大塊歸政府'], ['crowd', '市場說「國家隊加持，穩了」']],
      '瓶頸完好，但主權者坐進股東名冊、分走營收——主權者分租。國家發的租，國家也收得回去。'],
    ['e10', 'energy', 'trap', ['K11'], '達觀太陽能模組', '太陽能模組', '營業現金流「翻正」的祕密',
      [['margin', '營收年增 40%，營業現金流轉正'], ['debt', '現金流轉正，是因為把應收帳款賣給銀行'], ['debt', '廠房設備多用租賃，租金不算資本支出'], ['crowd', '公司說「現金流已經翻正」']],
      '現金流是靠賣應收帳款和租賃擠出來的——DOC-1 列的兩個漏口。扣回來，它自己的自由現金仍是負的。'],
    // ── 金融基礎設施 ──
    ['f1', 'fin', 'good', ['K3'], '北辰支付網路', '刷卡支付清算網路', '八成商家與銀行　都接在它的網路上',
      [['net', '全國八成商家與發卡銀行都接在它的網路上'], ['reg', '清算業務要主管機關執照，新進者要等數年'], ['time', '風控模型累積二十年交易資料'], ['payer', '手續費由商家從每筆營收裡付']],
      '網路、法規、時間三個來源一起撐著。法規只是其中一項，不是唯一一項——可以放大部位。'],
    ['f2', 'fin', 'good', ['K9'], '玉泉交易所', '證券與期貨交易所', '成交冷了　利潤率仍是券商三倍',
      [['margin', '成交熱的年份大家都賺；冷了以後，它的利潤率仍是券商的三倍'], ['net', '買賣雙方都在這裡，換地方交易更貴'], ['reg', '開交易所要主管機關核准'], ['payer', '手續費從每筆成交裡收，交易人用自己的錢付']],
      '熱的時候大家都賺，冷了以後它還在賺——這是力量租。牆是買賣雙方都在這裡的網路，再加上執照。'],
    ['f3', 'fin', 'reg', ['K3'], '金澳電子報關系統', '政府指定的報關軟體', '政府指定唯一系統　三年一標',
      [['reg', '政府指定它為唯一電子報關系統，三年一標'], ['supply', '系統別家半年就做得出來'], ['net', '業者換系統不難，資料格式由政府規定'], ['crowd', '下次招標規則正在修改']],
      '稀缺只來自政府的一紙指定。軟體別家做得出、格式是公定的——只有法規一項，最多小部位。'],
    ['f4', 'fin', 'trap', ['K9'], '長虹證券', '網路券商', '開戶數創新高　手續費收入翻倍',
      [['price', '散戶開戶數創新高，成交量翻倍'], ['margin', '所有券商手續費收入一起翻倍'], ['supply', '新的網路券商搶客，手續費一路降'], ['crowd', '它的獲利率跟同業一樣']],
      '大家一起賺、它和同業沒有毛利差——這是行情帶來的短缺租。成交量一退，租就沒了。'],
    // ── 航運・航太・交通 ──
    ['t1', 'trans', 'trap', ['K9'], '長風貨櫃航運', '遠洋貨櫃航運', '運價一年漲四倍　全行業一起賺',
      [['price', '航道受阻、繞道，運價一年漲四倍'], ['margin', '全行業都在賺，連最小的船公司毛利都破四成'], ['supply', '造船廠接單爆滿，新船兩年後陸續交付'], ['crowd', '它的毛利跟同業幾乎一樣']],
      '全行業一起賺、強弱都賺、毛利跟同業一樣——這是短缺租。新船一交、繞道一解，租就沒了。'],
    ['t2', 'trans', 'good', ['K9'], '青嵐航太引擎維修', '民航引擎維修', '缺工結束　它的毛利差還在',
      [['margin', '疫後缺工時大家都漲價；缺工結束後同業毛利回落'], ['margin', '它的毛利仍比同業高 15 個百分點'], ['reg', '引擎原廠只授權它維修這型引擎，機隊還要飛 25 年'], ['payer', '付錢的是航空公司，用機票收入付']],
      '短缺結束後，同業毛利回落，它的毛利差還在——這是力量租。牆是原廠認證，綁住整個機隊的壽命。'],
    ['t3', 'trans', 'good', ['K4'], '千帆航太緊固件', '航太認證緊固件', '市場當它是五金零件股',
      [['reg', '每顆緊固件都要隨機型認證，換供應商要重新認證'], ['time', '悲觀估計，位子還能撐 8 年'], ['price', '現在的股價，只要它撐 4 年就賺得到每年 10%'], ['crowd', '市場把它當無聊的五金零件股']],
      '股價只要它撐 4 年，它悲觀撐得了 8 年。市場還把它當五金股，少算了 4 年的租。'],
    ['t4', 'trans', 'trap', ['K10'], '海峰軍艦鋼板', '軍艦裝甲鋼板', '唯一的買家寫合約　利潤固定 8%',
      [['supply', '全國唯一能做這種裝甲鋼板的工廠'], ['payer', '唯一的買家是國防部'], ['margin', '合約是成本加成，利潤率固定 8%'], ['time', '對手要五年才蓋得出產線']],
      '瓶頸是真的，但唯一的買家寫合約：成本加成、利潤固定——租被獨買制與合約封頂了。剛性完好，不等於收得到租。'],
    ['t5', 'trans', 'trap', ['K12'], '海港離岸風電安裝船', '離岸風機安裝船', '一年內一半債務到期',
      [['supply', '全球只有六艘能裝 15MW 風機的安裝船，它有兩艘'], ['debt', '一年內有一半債務到期'], ['debt', '信用市場剛收緊，同業發債利率跳到 12%'], ['margin', '自由現金流付不了利息']],
      '位置是真的，但現金撐不過信用收手。債到期時，出錢救它的人會訂條件，原本的股東被稀釋。'],
    ['t6', 'trans', 'good', ['K12'], '峽灣港口碼頭', '深水貨櫃碼頭', '信用凍結　唯一深水碼頭被一起拋售',
      [['crowd', '信用市場凍結，連帶它的股價跌 35%'], ['debt', '債務全是長期固定利率，十年內沒有到期'], ['supply', '這個海灣唯一的深水碼頭，貨量沒有減少'], ['payer', '付錢的是航運公司，用運費收入付']],
      '信用凍結傷的是要借錢的人。它的債十年後才到期、位置沒變——被一起拋售時，就是轉折點的買點。'],
    ['t7', 'trans', 'good', ['K11'], '穩石鐵路貨運', '區域鐵路貨運', '自由現金流連十年高於淨利',
      [['supply', '這條路線上唯一的鐵路，新路權幾乎拿不到'], ['margin', '自由現金流連十年高於淨利'], ['debt', '回購與股利全由自由現金流支付，負債比率穩定'], ['payer', '付錢的是礦業與化工廠，用本業收入付運費']],
      '回購用的是自己賺來的現金，自由現金流高於淨利，負債沒有膨脹——收費站自己的錢是真的。'],
    ['t8', 'trans', 'reg', ['K3'], '南關特許採購', '國防零件獨家採購商', '獨家採購資格　下次選舉後未定',
      [['reg', '政府給它獨家採購資格，五年一約'], ['supply', '產品本身別家也做得出來，沒有技術門檻'], ['net', '沒有網路效應，也沒有累積多年的製程經驗'], ['crowd', '下次選舉後政策方向未定']],
      '稀缺只有一個來源：政府給的一紙資格。只有法規一項的稀缺，最多只放小部位。'],
    ['t9', 'trans', 'trap', ['K1'], '藍灣電動車', '電動車品牌', '付溢價搶晶片　每台成本多 8 萬',
      [['supply', '車用功率晶片缺貨，交期 52 週'], ['price', '它付溢價搶晶片，每台成本多 8 萬'], ['margin', '車價壓不上去，毛利率由 14% 降到 9%'], ['crowd', '新聞說「缺晶片代表需求火熱」']],
      '缺的是它要買的晶片，不是它賣的車。缺貨推高它的成本、壓縮毛利——它是溫度計，租落在晶片廠手上。'],
    // ── 消費與品牌 ──
    ['c1', 'cons', 'trap', ['K1'], '可可灣巧克力', '巧克力品牌與工廠', '可可豆漲三倍　「業者大賺」？',
      [['supply', '可可豆歉收，期貨價一年漲三倍'], ['price', '它沒有自己的可可園，全靠市場採購'], ['margin', '售價只能漲兩成，毛利率從 38% 掉到 24%'], ['crowd', '新聞說「巧克力漲價，業者大賺」']],
      '缺的是它要買的可可，不是它賣的巧克力。原料漲價吃掉毛利——它是溫度計。'],
    ['c2', 'cons', 'trap', ['K9'], '晨光蛋雞場', '蛋雞養殖', '禽流感撲殺兩成　蛋價翻倍',
      [['supply', '禽流感撲殺兩成蛋雞，蛋價漲一倍'], ['margin', '所有蛋農今年都大賺'], ['time', '新雞群養大只要半年'], ['crowd', '它的成本和同業差不多']],
      '蛋價漲是全行業的短缺租，新雞半年就養大。短缺一解，它和同業的毛利差是零——沒有力量租。'],
    ['c3', 'cons', 'good', ['K9'], '鐵灣烈酒', '單一麥芽威士忌', '原料回落同業降價　它沒降',
      [['margin', '原料漲價那兩年全業漲價；原料回落後同業降價，它沒降'], ['margin', '它的毛利比同業高 20 個百分點，十年沒收斂'], ['time', '酒要陳十二年才能賣，對手做不快'], ['payer', '付錢的是一般消費者，用薪水買']],
      '短缺過後它不必降價，毛利差十年沒收斂——這是力量租。牆是十二年的陳年時間和品牌，錢做不快。'],
    ['c4', 'cons', 'trap', ['K11'], '金穗家電', '家電品牌', '每股盈餘連五年成長　淨利卻沒有',
      [['margin', '每股盈餘連五年成長，但淨利沒有成長'], ['debt', '每年借錢買回自家股票，負債翻了一倍'], ['margin', '自由現金流連三年低於股利加回購'], ['crowd', '分析師稱讚它「重視股東回饋」']],
      '每股盈餘是靠借錢買回股票墊高的，不是租。錢不夠付回購，就是在借未來的錢——信用一收，回購停、股價跟著掉。'],
    ['c5', 'cons', 'trap', ['K1', 'K2', 'K4'], '快閃外送平台', '餐飲外送平台', '媒體稱它「城市新基礎建設」',
      [['crowd', '訂單量一年翻倍，媒體稱它「城市新基礎建設」'], ['supply', '外送員和餐廳隨時可以換平台'], ['debt', '靠發新股補貼運費'], ['price', '股價要它稱霸 15 年才划算']],
      '沒有牆、錢來自發新股補貼、股價還要它稱霸 15 年——三件事一起失敗。熱門不等於稀缺。'],
    // ── AI 應用 ──
    ['a1', 'ai', 'trap', ['K1', 'K2', 'K4'], '雲梯 AI 應用平台', '聊天助理 App', '使用者暴增　功能別家一週就做得出',
      [['crowd', '使用者成長很快，但同樣的功能別家一週就做得出來'], ['supply', '它跟大家一樣，排隊買同一種 GPU'], ['debt', '靠發新股燒錢補貼用戶'], ['price', '股價要它稱霸 20 年才划算']],
      '它是瓶頸的消費者、錢來自發新股而不是本業、股價還要它稱霸 20 年——成長快不等於稀缺。'],
    ['a2', 'ai', 'trap', ['K1', 'K2', 'K4'], '流星 AI 眼鏡', 'AI 智慧眼鏡', '預購量驚人　網紅都在用',
      [['crowd', '預購量驚人，網紅都在用'], ['supply', '它買的晶片和顯示器，也是對手在搶的'], ['debt', '靠發可轉債補貼售價'], ['price', '股價要它稱霸 15 年才划算']],
      '它是瓶頸的消費者、錢來自發債補貼、股價還要它稱霸 15 年——熱門不等於稀缺。'],
    ['a3', 'ai', 'trap', ['K1', 'K2', 'K4'], '極光 AI 客服外包', 'AI 客服服務', '營收一年成長三倍　「AI 落地之王」',
      [['crowd', '營收一年成長三倍，媒體稱它「AI 落地之王」'], ['supply', '它付費租用別人的模型，模型一漲價它就虧'], ['payer', '客戶多靠政府補助，自己的錢只付一成'], ['price', '股價要它成長 12 年才划算']],
      '它是溫度計（租別人的模型）、付錢的人靠補助、股價又要它撐 12 年——三件事都不成立。'],
    ['a4', 'ai', 'good', ['K1', 'K2', 'K4'], '天樞企業資料平台', '企業客戶與訂單記錄系統', '市場說它「會被 AI 取代」',
      [['net', '前百大企業的客戶與訂單資料都存在它的系統裡'], ['payer', '客戶用本業現金付年費，續約率 97%'], ['price', '股價只要它撐 4 年就賺得到每年 10%；悲觀估計撐得了 8 年'], ['crowd', '市場說它「會被 AI 取代」']],
      '位子在資料存放的那一層，付錢的人用自己的錢，市場還少算了四年的租。DOC-1 的讀法：部署期的租會往網路、標準、入口移。'],
    // ── 地方實體 ──
    ['l1', 'local', 'good', ['K1', 'K2'], '灰嶽砂石礦場', '砂石開採', '方圓 80 公里唯一開採許可',
      [['supply', '方圓 80 公里內唯一取得開採許可的礦場'], ['time', '新礦場環評加開發要 8 年'], ['margin', '砂石每年調價，成本只跟著通膨走'], ['payer', '買家多是公共工程，用已編列的預算付款']],
      '砂石重、運不遠，方圓幾十公里只有它能挖，新礦要等八年——它年年調價、成本不跟著漲。這是收費站。'],
    ['l2', 'local', 'trap', ['K2'], '海津預拌混凝土', '預拌混凝土', '缺料行情　九成客戶靠建融付款',
      [['supply', '區域內砂石短缺，混凝土報價一年漲 30%'], ['payer', '九成客戶是建商，靠銀行建築融資付款'], ['debt', '央行剛收緊建築融資成數'], ['crowd', '業者說「缺料行情至少兩年」']],
      '缺貨是真的，但付錢的人靠銀行建融。信用一收，建案停工，這份「缺貨」會跟著消失——那份稀缺是信用造的。'],
    ['l3', 'local', 'good', ['K10'], '深谷掩埋場', '一般廢棄物掩埋場', '縣內最後一座還有容量的掩埋場',
      [['supply', '這個縣唯一還有容量的掩埋場'], ['reg', '新掩埋場幾乎不可能再拿到許可'], ['payer', '付錢的是清運公司，向家戶與企業收費轉付'], ['margin', '傾倒費每年調漲，沒有被設上限']],
      '許可拿不到、對手來不了、收費沒被設上限、付錢的人很分散——瓶頸完好，租也沒被封頂。'],
    ['l4', 'local', 'reg', ['K3'], '東港車輛檢驗', '新車安全檢驗', '唯一檢驗執照　明年開放第二家',
      [['reg', '法規要求新車都要做它的檢驗，目前只有它有資格'], ['supply', '檢驗設備買得到，別家已在申請'], ['time', '主管機關說明年開放第二家'], ['net', '車廠換檢驗機構沒有成本']],
      '它的稀缺來自一張還沒開放的執照。法規給的，政策也拿得走——只有法規一項，最多小部位。'],
    // ── 軟體與標準 ──
    ['w1', 'soft', 'good', ['K2', 'K1'], '嵐山晶片驗證工具', '晶片設計驗證軟體', '換工具要重驗兩年　續約率 98%',
      [['net', '前十大晶片設計公司都用它的格式，換工具要重驗兩年'], ['payer', '客戶是獲利豐厚的設計公司，用本業現金付授權費'], ['margin', '授權費每年調漲，續約率 98%'], ['time', '對手的新工具還在試用']],
      '付錢的人自己很會賺錢，換掉它的成本又高。這份需求不靠借款，漲價也留得住。'],
    ['w2', 'soft', 'trap', ['K11'], '星芒軟體', '企業協作軟體', '自由現金流漂亮　股票酬勞也占三成',
      [['margin', '帳上自由現金流很漂亮，占營收三成'], ['margin', '但員工股票酬勞也占營收三成，股數每年增加 4%'], ['debt', '每年花大錢回購，只為了抵銷發給員工的股票'], ['crowd', '市場用「自由現金流倍數」說它便宜']],
      '股票酬勞是 DOC-1 列的自由現金漏口之一：發給員工的股票不算現金支出，回購卻要真金白銀。扣掉之後，留給股東的現金所剩無幾。'],
    ['w3', 'soft', 'good', ['K9'], '玄武工業設計軟體', '機械設計軟體', '景氣好壞　毛利都在八成五以上',
      [['margin', '景氣好壞，它的毛利都在 85% 以上'], ['net', '工程師在學校就學它，公司換軟體要重訓全員'], ['payer', '客戶是上千家製造業，用本業收入付年費'], ['time', '對手做了十年仍追不上檔案相容']],
      '不靠短缺，靠使用習慣與檔案格式的牆；毛利差十年不收斂——這是力量租。'],
  ];
  const CASES = {};
  for (const [id, sector, truth, rules, name, sub, head, clues, lesson] of C) {
    const key = rules.length === 3 ? 'FIN' : rules[0];
    CASES[id] = { id, sector, truth, rules, name, sub, head, clues, lesson, exp: truth === 'good' ? [] : EXP[key] };
  }

  // ── 個股消息：照持股的真相出題 ──
  const HOLD_RIGHT = [
    { id: 'crash', head: '{n}　一週跌了 18%', shock: 0.82, rules: ['K7'],
      clues: [['crowd', '大盤恐慌，同類股一起被賣'], ['payer', '公司訂單沒有取消'], ['supply', '對手的新產能時程沒有提前'], ['crowd', '社群上一片「泡沫破了」']],
      lesson: '跌的是情緒，物理沒變：訂單還在、對手沒提前。情緒和物理打架時，物理優先——續抱。' },
    { id: 'value', head: '{n}　漲多了，本益比創新高', shock: 1, rules: ['K6'],
      clues: [['price', '市價要瓶頸撐的年數，比你的悲觀估計多 2 年'], ['supply', '對手的產能沒有追上'], ['payer', '付錢的人照常付款'], ['crowd', '朋友勸你「漲多了先賣一些」']],
      lesson: '貴不是出場理由。市價跑在瓶頸前面，只觸發「重新檢查」，不是賣單。三個出場條件一個都沒發生——續抱。' },
    { id: 'noise', head: '{n}　傳言砍單，小跌 6%', shock: 0.94, rules: ['K7', 'K6'],
      clues: [['crowd', '社群流傳「大客戶要砍單」的截圖'], ['payer', '公司與客戶都公開否認，訂單照常出貨'], ['supply', '產線仍滿載'], ['time', '新進者還要好幾年才追得上']],
      lesson: '傳言不是讀數。訂單照常、產線滿載、對手還沒來——三個出場條件都沒發生，續抱。' },
    { id: 'rate', head: '{n}　跟著升息跌了 12%', shock: 0.88, rules: ['K7'],
      clues: [['crowd', '央行升息，所有高估值股一起跌'], ['supply', '公司交期仍長'], ['payer', '買家的預算沒有變'], ['time', '對手時程沒有提前']],
      lesson: '錢變貴，估值就縮水；但瓶頸沒變。DOC-1 的讀法：錢的價格經本益比進入股價，瓶頸管不到——續抱。' },
  ];
  const SELL_RIGHT = {
    supply: { id: 'supply', head: '{n}　創新高，目標價再調升', shock: 0.97, rules: ['K7', 'K6'],
      clues: [['crowd', '市場一片看好，分析師繼續調高目標價'], ['supply', '三家對手的新產線同時投產'], ['time', '交期從 30 週縮到 8 週'], ['price', '報價開始鬆動']],
      lesson: '情緒一片看好，物理卻在轉壞：新產線投產、交期縮短、報價鬆動——供給追上需求，三個出場條件之一。聽物理的，賣出。' },
    credit: { id: 'gone', head: '{n}　大客戶延遲付款', shock: 0.95, rules: ['K6', 'K2'],
      clues: [['payer', '最大的客戶靠發債與募資付款'], ['debt', '信用收緊，兩家客戶延遲付款'], ['supply', '訂單從滿載掉到六成'], ['crowd', '公司說這只是短期調整']],
      lesson: '付錢的人付不起了——需求消失，三個出場條件之一。當初的需求是信用撐起來的。' },
    policy: { id: 'policy', head: '{n}　新政府宣布明年開放競標', shock: 0.95, rules: ['K3'],
      clues: [['reg', '新政府宣布明年開放競標'], ['supply', '產品別家也做得出來'], ['price', '股價還沒反應'], ['crowd', '公司說「我們的關係很好」']],
      lesson: '法規給的稀缺，政策一翻就拿走。只有法規一項的牆倒了，論點就錯了——該走。' },
    margin: { id: 'margin', head: '{n}　毛利率連兩季下滑', shock: 0.95, rules: null,
      clues: [['margin', '財報：毛利率連兩季下滑'], ['price', '成本漲了，售價卻漲不上去'], ['payer', '大客戶要求再降價'], ['crowd', '分析師說「下季會好轉」']],
      lesson: '收不到租的公司，毛利會先說實話。論點錯了（出場卡第一行），就該走。' },
  };

  // 收費站也會變：買進時是對的，之後瓶頸解除（DOC-1 出場只認三條件：供給追上、需求被繞過、需求消失）
  const EXIT_GOOD = [
    { id: 'catchup', head: '{n}　對手新廠提前一年量產', shock: 0.95, rules: ['K6'],
      clues: [['supply', '兩家對手的新產線比預期早一年量產'], ['time', '交期從 40 週縮到 10 週'], ['price', '報價三年來第一次下調'], ['crowd', '公司說「我們的品質仍然領先」']],
      lesson: '買進時它確實是收費站，但瓶頸不是永久的。對手量產、交期縮短、報價下調——供給追上需求，三個出場條件之一。位置對過，不代表永遠對：賣出。' },
    { id: 'bypass', head: '{n}　三大客戶改用新架構', shock: 0.95, rules: ['K6'],
      clues: [['net', '最大的三家客戶宣布，下一代產品改用另一種架構，不再需要它的零件'], ['payer', '客戶本業照樣賺錢，只是錢不再付給它'], ['supply', '它的產能利用率開始下滑'], ['crowd', '分析師說「舊產品還能賣好幾年」']],
      lesson: '付錢的人還很有錢，只是不再付給它——需求被繞過，三個出場條件之一。收費站旁邊開了新路：賣出。' },
    { id: 'vanish', head: '{n}　終端需求一季掉三成', shock: 0.95, rules: ['K6'],
      clues: [['payer', '終端客戶砍單三成，而且是本業真的賺不到錢'], ['supply', '同業庫存堆到半年'], ['margin', '它的報價開始跟著讓步'], ['crowd', '公司說「下半年就會回溫」']],
      lesson: '需求本身消失了，不是情緒——三個出場條件之一。路上沒車了，收費站就收不到錢：賣出。' },
  ];
  const ALL_TPL = [...HOLD_RIGHT, ...Object.values(SELL_RIGHT), ...EXIT_GOOD];
  const TPL = (id) => ALL_TPL.find((x) => x.id === id);
  const EXIT_P = T.exitP ?? 0.35;   // 收費站在持有期間遇到瓶頸解除的機率

  // ── 命運：毀滅機器四種包裝（DOC-1 反面案例庫 R-01～R-04）──
  const RUIN = {
    r1: { name: '營業員的「穩賺」方案', head: '融資加碼熱門股　「錯過再等十年」',
      clues: [['debt', '用股票質押借出 2 倍資金，全押同一檔熱門 AI 股'], ['margin', '過去一年這檔股票漲了三倍'], ['debt', '維持率跌破 130% 就會被強制賣出'], ['net', '你說不出它控制什麼瓶頸']],
      lesson: '沒有瓶頸（分母 ≈ 0），靠借錢放大，一回檔就被強制賣在最低點——最赤裸的毀滅機器（R-01 裸槓桿）。' },
    r2: { name: '銀行的「高息現金」方案', head: '年息 9%　「隨時可贖回」',
      clues: [['debt', '借錢買年息 9% 的私募信貸，號稱隨時可贖回'], ['margin', '過去五年淨值幾乎沒跌過'], ['debt', '條款寫著：贖回太多時可以暫停贖回'], ['net', '沒有瓶頸，報酬來自借給別人的利息']],
      lesson: '「隨時可贖回」只在大家不贖回時成立。沒有瓶頸、靠借錢、流動性一凍就一次卡死（R-02 流動性糖衣）。' },
    r3: { name: '理財專員的永續槓桿', head: '回測 15 年最大回撤只有 12%',
      clues: [['debt', '借入資產 3 倍的錢，買高股息基金賺利差'], ['margin', '有停損、有分散，回測 15 年最大回撤 12%'], ['debt', '前提：銀行年年續借，利差一直為正'], ['net', '沒有瓶頸或收費站，賺的只是利差']],
      lesson: '沒有瓶頸、報酬全靠銀行年年續借、尾部一來就一次歸零。風控做得再細，也不會變成 edge（R-03 風控糖衣）。' },
    r4: { name: '會計師的節稅方案', head: '利息抵稅　「每年穩賺 3%」',
      clues: [['debt', '用公司名義借錢買保單和債券，利息抵稅'], ['margin', '稅後算起來每年穩賺 3%'], ['debt', '借款每年續約，擔保品是你的股票'], ['net', '沒有瓶頸，報酬只來自稅差和利差']],
      lesson: '稅盾只是更精緻的包裝。沒有瓶頸、靠續借、擔保品一跌就被處分——包裝越精緻，越容易卸下戒心（R-04 稅盾糖衣）。' },
  };

  // ── 棋盤：20 格 ──
  const BOARD = [
    { type: 'start', label: '發薪日' }, { type: 'co', sector: 'grid' }, { type: 'chance', label: '機會' },
    { type: 'co', sector: 'semi' }, { type: 'co', sector: 'health' }, { type: 'earn', label: '財報日' },
    { type: 'co', sector: 'energy' }, { type: 'fate', label: '命運' }, { type: 'co', sector: 'fin' },
    { type: 'co', sector: 'trans' }, { type: 'cb', label: '央行' }, { type: 'co', sector: 'cons' },
    { type: 'chance', label: '機會' }, { type: 'co', sector: 'ai' }, { type: 'bank', label: '銀行' },
    { type: 'co', sector: 'local' }, { type: 'fate', label: '命運' }, { type: 'co', sector: 'soft' },
    { type: 'chance', label: '機會' }, { type: 'co', sector: 'semi' },
  ];
  const CHANCE_DECK = ['credit', 'credit', 'supply', 'supply', 'policy', 'panic', 'panic', 'euphoria', 'earn', 'stock', 'stock', 'stock', 'stock', 'calm'];
  const FATE_DECK = ['r1', 'r2', 'r3', 'r4', 'need', 'need', 'tip', 'tip', 'bonus'];

  const r1 = (x) => Math.round(x * 10) / 10;
  const shuffle = (arr, t) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i -= 1) { const j = t.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const holdVal = (S) => S.holdings.reduce((s, h) => s + h.value, 0);
  const netWorth = (S) => r1(S.cash + holdVal(S) - S.debt);
  const sizeFor = (S, id) => {
    const nw = Math.max(0, netWorth(S));
    const want = id === 'big' ? Math.round(nw * (T.big ?? 0.25)) : Math.round(nw * (T.small ?? 0.08));
    return Math.max(0, Math.min(Math.floor(S.cash), want));
  };

  function draw(S, key, t, source) {
    if (!S.decks[key] || S.decks[key].length === 0) S.decks[key] = shuffle(source(), t);
    return S.decks[key].shift();
  }
  const sectorIds = (sector) => C.filter((c) => c[1] === sector).map((c) => c[0]);
  const allIds = () => C.map((c) => c[0]);

  function mult(h, m) { h.value = r1(h.value * m); }

  function sell(S, h, haircut = 1) {
    const got = r1(h.value * haircut);
    S.cash = r1(S.cash + got);
    S.holdings = S.holdings.filter((x) => x !== h);
    S.sold.push({ id: h.id, cost: h.cost, got, day: S.day });
    return got;
  }

  function reveal(S, h, why) {
    if (!h.revealed) { h.revealed = true; h.why = why; }
  }

  // 借錢的人：持股一跌，維持率不夠就被強制平倉
  function marginCheck(S, ev) {
    if (S.debt <= 0) return;
    const assets = S.cash + holdVal(S);
    if (assets >= S.debt * MARGIN_LINE) return;
    let got = 0;
    for (const h of S.holdings.slice()) got += sell(S, h, 0.88);
    const pay = Math.min(S.cash, S.debt);
    S.cash = r1(S.cash - pay);
    S.debt = r1(S.debt - pay);
    ev.lines.push({ kind: 'bad', text: `維持率不夠，券商強制平倉：持股全部賤賣，拿回 ${r1(got)} 萬先還借款。` });
    ev.marginCall = true;
  }

  function needCash(S, amount, ev) {
    if (S.cash >= amount) { S.cash = r1(S.cash - amount); ev.lines.push({ kind: 'info', text: `從現金付出 ${amount} 萬。` }); return; }
    let short = amount - S.cash;
    S.cash = 0;
    const order = S.holdings.slice().sort((a, b) => a.value - b.value);
    for (const h of order) {
      if (short <= 0) break;
      if (h.value * 0.85 <= short) { short -= h.value * 0.85; sell(S, h, 0.85); ev.lines.push({ kind: 'bad', text: `現金不夠，賤賣 ${CASES[h.id].name}（打 85 折）。` }); }
      else { const part = r1(short / 0.85); h.value = r1(h.value - part); h.cost = r1(h.cost * (h.value / (h.value + part))); short = 0; ev.lines.push({ kind: 'bad', text: `現金不夠，賣掉部分 ${CASES[h.id].name}（打 85 折）。` }); }
    }
    if (short > 0) { S.debt = r1(S.debt + short); ev.lines.push({ kind: 'bad', text: `還差 ${r1(short)} 萬，只好欠著。` }); }
    S.cash = r1(S.cash);
  }

  // 還在收租的收費站：真相是收費站，而且瓶頸還沒解除
  const booth = (h) => CASES[h.id].truth === 'good' && !h.broken;

  // 每天開盤前的漂移：收費站慢慢漲，價格算過頭的慢慢跌；瓶頸解除的不再漲
  function drift(S) {
    for (const h of S.holdings) {
      const c = CASES[h.id];
      if (booth(h)) mult(h, T.drift ?? 1.01);
      else if (!h.broken && c.exp.includes('priced')) mult(h, 0.99);
    }
  }

  // 每檔持股的後續新聞：買進時就排好日子與內容
  function planNews(S, h, t) {
    const c = CASES[h.id];
    h.newsDay = S.day + t.int(2, 5);
    if (c.truth === 'good') h.news = t.chance(EXIT_P) ? EXIT_GOOD[t.int(0, EXIT_GOOD.length - 1)].id : HOLD_RIGHT[t.int(0, HOLD_RIGHT.length - 1)].id;
    else if (c.exp.includes('priced')) h.news = HOLD_RIGHT[t.int(0, HOLD_RIGHT.length - 1)].id;
    else h.news = SELL_RIGHT[['supply', 'credit', 'policy', 'margin'].find((k) => c.exp.includes(k))].id;
  }
  const rightOf = (id) => (HOLD_RIGHT.some((x) => x.id === id) ? 'hold' : 'sell');
  function startNews(S, h, tplId, followup) {
    const tpl = TPL(tplId);
    mult(h, tpl.shock);
    h.newsDone = true;
    S.newsDay = S.day;
    startDecision(S, { type: 'stock', hid: h.uid, tpl: tpl.id, right: rightOf(tpl.id), followup });
  }
  // 當天的事做完、沒有別的決定時，排到期的後續新聞（一天最多一則）
  function dueNews(S) {
    if (S.stage !== 'roll' || S.settled || S.newsDay === S.day) return;
    const h = S.holdings.filter((x) => !x.newsDone && x.newsDay <= S.day).sort((a, b) => a.newsDay - b.newsDay)[0];
    if (h) startNews(S, h, h.news, true);
  }

  function settleEvent(S, key, t, ev) {
    const hs = S.holdings;
    if (key === 'credit') {
      ev.title = '信用收緊'; ev.head = '利差急升　放款人一起收手'; ev.body = '銀行收緊放款、公司債發不出去。靠借來的錢付帳、或自己債務到期的公司首當其衝。';
      for (const h of hs) {
        const c = CASES[h.id];
        if (c.exp.includes('credit')) { const fresh = !h.revealed; mult(h, T.trap ?? 0.5); reveal(S, h, 'credit'); ev.hits.push({ id: h.id, pct: -50, truth: fresh }); }
        else { mult(h, 0.95); ev.hits.push({ id: h.id, pct: -5 }); }
      }
      S.creditTight = 6;
    } else if (key === 'supply') {
      ev.title = '新產能投產'; ev.head = '擴產潮開花結果　報價鬆動'; ev.body = '前兩年蓋的新廠同時開出產能，交期縮短、報價鬆動。靠短缺賺錢、或在過熱期進場的公司被打回原形。';
      for (const h of hs) {
        const c = CASES[h.id];
        if (c.exp.includes('supply')) { const fresh = !h.revealed; mult(h, T.supply ?? 0.6); reveal(S, h, 'supply'); ev.hits.push({ id: h.id, pct: -40, truth: fresh }); }
      }
    } else if (key === 'policy') {
      const reversed = t.chance(0.6);
      ev.title = reversed ? '政策翻轉' : '政策延續'; ev.head = reversed ? '新政府上台　特許資格全面重審' : '選後政策延續　特許資格續約';
      ev.body = reversed ? '選舉後新政府宣布重審所有特許與獨家資格。只靠政府一紙資格的公司，牆一夜倒下。' : '選舉後政策延續。只靠法規的公司這次躲過了——但下一次不一定。';
      for (const h of hs) {
        const c = CASES[h.id];
        if (c.exp.includes('policy')) { const fresh = reversed && !h.revealed; mult(h, reversed ? 0.5 : 1.12); if (reversed) reveal(S, h, 'policy'); ev.hits.push({ id: h.id, pct: reversed ? -50 : 12, truth: fresh }); }
      }
    } else if (key === 'euphoria') {
      ev.title = '泡沫狂熱'; ev.head = '「這次不一樣」登上頭版'; ev.body = '散戶開戶數創新高，所有股票一起漲。漲的是情緒，不是物理。';
      for (const h of hs) { mult(h, 1.12); ev.hits.push({ id: h.id, pct: 12 }); }
    } else if (key === 'earn') {
      ev.title = '財報季'; ev.head = '財報見真章'; ev.body = '毛利、自由現金流與指引一次攤開。收得到租的公司交出好成績；收不到租的，毛利先說實話。';
      for (const h of hs) {
        const c = CASES[h.id];
        if (booth(h)) { const fresh = !h.revealed; mult(h, 1.12); reveal(S, h, 'good'); ev.hits.push({ id: h.id, pct: 12, truth: fresh }); }
        else if (h.broken) { mult(h, 0.85); ev.hits.push({ id: h.id, pct: -15 }); }
        else if (c.exp.includes('margin')) { const fresh = !h.revealed; mult(h, T.earn ?? 0.7); reveal(S, h, 'margin'); ev.hits.push({ id: h.id, pct: -30, truth: fresh }); }
        else if (c.exp.includes('priced')) { const fresh = !h.revealed; mult(h, 0.85); reveal(S, h, 'priced'); ev.hits.push({ id: h.id, pct: -15, truth: fresh }); }
      }
    } else if (key === 'cb') {
      const hike = t.chance(0.55);
      ev.title = hike ? '央行升息' : '央行降息'; ev.head = hike ? '央行升息一碼　高估值股承壓' : '央行降息一碼　股市歡呼';
      ev.body = hike ? '錢變貴，所有股票的本益比一起縮水；借錢的公司利息再加一層。' : '錢變便宜，股票一起漲。漲的是錢的價格，不是瓶頸。';
      for (const h of hs) {
        const c = CASES[h.id];
        const m = hike ? (c.exp.includes('credit') ? 0.8 : 0.93) : 1.05;
        mult(h, m); ev.hits.push({ id: h.id, pct: Math.round((m - 1) * 100) });
      }
      if (hike && S.debt > 0) ev.lines.push({ kind: 'bad', text: '你的借款利息也跟著變重。' });
      S.rateHikes += hike ? 1 : 0;
    } else if (key === 'calm') {
      ev.title = '平靜的一天'; ev.head = '成交清淡　市場等待數據'; ev.body = '沒有大新聞。收費站照常收租。';
    }
    marginCheck(S, ev);
  }

  function startDecision(S, pending) { S.pending = pending; S.stage = 'decide'; }

  function landOn(S, t, ev) {
    const sq = BOARD[S.pos];
    ev.square = S.pos;
    if (sq.type === 'co') {
      const id = draw(S, 'co-' + sq.sector, t, () => sectorIds(sq.sector));
      ev.title = SECTORS[sq.sector];
      startDecision(S, { type: 'company', id });
    } else if (sq.type === 'chance') {
      const key = draw(S, 'chance', t, () => CHANCE_DECK);
      if (key === 'panic') {
        ev.title = '恐慌拋售'; ev.head = '大盤重挫　恐慌指數飆升';
        for (const h of S.holdings) mult(h, 0.8);
        if (S.holdings.length) { ev.body = '所有股票一天跌兩成。你的持股全部被拖下水。'; marginCheck(S, ev); if (S.holdings.length) startDecision(S, { type: 'panic' }); }
        else ev.body = '所有股票一天跌兩成。你手上沒有股票，只看著行情。';
      } else if (key === 'stock') {
        if (!S.holdings.length) { ev.title = '個股消息'; ev.head = '個股消息滿天飛'; ev.body = '你手上沒有股票，這些消息與你無關。'; }
        else {
          ev.title = '個股消息';
          const waiting = S.holdings.filter((x) => !x.newsDone).sort((a, b) => a.newsDay - b.newsDay)[0];
          if (waiting) startNews(S, waiting, waiting.news, false);
          else {
            const h = S.holdings[t.int(0, S.holdings.length - 1)];
            const c = CASES[h.id];
            let id;
            if (booth(h) || (!h.broken && c.exp.includes('priced'))) id = HOLD_RIGHT[t.int(0, HOLD_RIGHT.length - 1)].id;
            else if (h.broken) id = EXIT_GOOD[t.int(0, EXIT_GOOD.length - 1)].id;
            else id = SELL_RIGHT[['supply', 'credit', 'policy', 'margin'].find((k) => c.exp.includes(k))].id;
            startNews(S, h, id, false);
          }
        }
      } else settleEvent(S, key, t, ev);
    } else if (sq.type === 'fate') {
      const key = draw(S, 'fate', t, () => FATE_DECK);
      if (RUIN[key]) { ev.title = '命運'; startDecision(S, { type: 'ruin', key }); }
      else if (key === 'need') {
        const amount = t.pick([15, 20, 25]);
        ev.title = '急用錢'; ev.head = `家裡急用 ${amount} 萬`; ev.body = '房子漏水、家人住院，這筆錢明天就要。DOC-1 的鐵律：緊急預備金要大於總借款，現金不能全押進股市。';
        needCash(S, amount, ev);
      } else if (key === 'tip') {
        const id = draw(S, 'tip', t, allIds);
        ev.title = '朋友報明牌';
        startDecision(S, { type: 'company', id, tip: true });
      } else {
        S.cash = r1(S.cash + 8);
        ev.title = '年終獎金'; ev.head = '本業加薪　年終入帳 8 萬'; ev.body = '自己賺來的錢，是唯一不怕信用收手的錢。';
      }
    } else if (sq.type === 'earn') settleEvent(S, 'earn', t, ev);
    else if (sq.type === 'cb') settleEvent(S, 'cb', t, ev);
    else if (sq.type === 'bank') {
      const amount = Math.max(10, Math.round(netWorth(S)));
      if (S.creditTight > 0) { ev.title = '銀行'; ev.head = '銀行暫停新貸款'; ev.body = '信用收緊期間，銀行不放款。'; }
      else { ev.title = '銀行'; startDecision(S, { type: 'loan', amount }); }
    } else if (sq.type === 'start') {
      ev.title = '發薪日'; ev.head = '停在發薪日'; ev.body = '本業薪水入帳。';
    }
  }

  function finishDay(S) {
    if (S.stage === 'decide') return;
    if (S.day >= DAYS && !S.settled) {
      S.settled = true;
      const lines = [];
      // 收盤估值：市場終於把收費站剩下的租算進去；瓶頸解除的與陷阱打折
      for (const h of S.holdings) {
        const c = CASES[h.id];
        const m = booth(h) ? (T.finGood ?? 1.3) : h.broken ? 0.85 : c.truth === 'reg' ? 0.85 : (T.fin ?? 0.7);
        mult(h, m);
        lines.push({ id: h.id, pct: Math.round((m - 1) * 100), broken: Boolean(h.broken) });
        if (!h.revealed) { h.revealed = true; h.why = 'final'; }
      }
      S.final = { lines, nw: netWorth(S) };
    }
  }

  function tagsFor(S, a) {
    const p = S.pending;
    if (!p || S.stage !== 'decide') return [];
    const mode = (m) => (m ? null : null);
    if (p.type === 'company') {
      const c = CASES[p.id];
      let m = null;
      if (c.truth === 'good') m = a.id === 'pass' ? null : 'follow';
      else if (c.truth === 'trap') m = a.id === 'pass' ? 'follow' : 'violate';
      else m = a.id === 'small' ? 'follow' : a.id === 'big' ? 'violate' : null;
      return m ? c.rules.map((k) => `${k}:${m}`) : [];
    }
    if (p.type === 'stock') {
      const h = S.holdings.find((x) => x.uid === p.hid);
      const tpl = TPL(p.tpl);
      const rules = tpl.rules || (h ? CASES[h.id].rules : []);
      const m = a.id === p.right ? 'follow' : 'violate';
      return rules.map((k) => `${k}:${m}`);
    }
    if (p.type === 'panic') return [`K7:${a.id === 'holdall' ? 'follow' : 'violate'}`];
    if (p.type === 'ruin') return [`K8:${a.id === 'reject' ? 'follow' : 'violate'}`];
    if (p.type === 'loan') return [`K13:${a.id === 'decline' ? 'follow' : 'violate'}`];
    void mode;
    return [];
  }

  function verdict(S, a) {
    const tags = tagsFor(S, a);
    if (tags.some((x) => x.endsWith(':violate'))) return 'wrong';
    if (tags.some((x) => x.endsWith(':follow'))) return 'right';
    return 'neutral';
  }

  window.GAME_RULES = {
    DIFFS, setDifficulty(d) { nextDiff = DIFFS[d] ? d : 'normal'; }, TPL, EXIT_GOOD,
    START, DAYS, LOSE_AT, WIN_AT, PAYDAY, LOAN_RATE, MARGIN_LINE, RULES, SECTORS, CASES, BOARD, HOLD_RIGHT, SELL_RIGHT, RUIN,
    netWorth, holdVal, sizeFor,
    init(seed, t) {
      const diff = DIFFS[nextDiff] ? nextDiff : 'normal';
      const S = {
        diff, win: DIFFS[diff].win, lose: DIFFS[diff].lose,
        day: 0, pos: 0, stage: 'roll', cash: START, debt: 0, holdings: [], sold: [], seen: [],
        decks: {}, pending: null, last: null, history: [], uid: 0, creditTight: 0, rateHikes: 0,
        settled: false, final: null, peak: START, lastRoll: 0,
      };
      // 開市日：頭版先登一家公司，第一個決定不靠骰子
      const id = draw(S, 'open', t, allIds);
      S.last = { day: 0, lines: [], hits: [], title: '開市特刊', square: 0 };
      startDecision(S, { type: 'company', id, open: true });
      S.nw = netWorth(S);
      S.clock = 0;
      return S;
    },
    actions(S) {
      if (S.stage === 'roll') return [{ id: 'roll', idle: true, type: 'roll', at: 'dice' }];
      const p = S.pending;
      if (p.type === 'company') {
        const acts = [];
        if (sizeFor(S, 'big') >= 1) acts.push({ id: 'big', type: 'big', at: 'card-big' });
        if (sizeFor(S, 'small') >= 1) acts.push({ id: 'small', type: 'small', at: 'card-small' });
        acts.push({ id: 'pass', type: 'pass', idle: true, at: 'card-pass' });
        return acts;
      }
      if (p.type === 'stock') return [{ id: 'sell', type: 'sell', at: 'card-sell' }, { id: 'hold', type: 'hold', idle: true, at: 'card-hold' }];
      if (p.type === 'panic') return [{ id: 'sellall', type: 'sellall', at: 'card-sellall' }, { id: 'holdall', type: 'holdall', idle: true, at: 'card-holdall' }];
      if (p.type === 'ruin') return [{ id: 'accept', type: 'accept', at: 'card-accept' }, { id: 'reject', type: 'reject', idle: true, at: 'card-reject' }];
      return [{ id: 'borrow', type: 'borrow', at: 'card-borrow' }, { id: 'decline', type: 'decline', idle: true, at: 'card-decline' }];
    },
    apply(S, a, t) {
      const ev = { day: S.day, lines: [], hits: [] };
      if (a.id === 'roll') {
        S.day += 1;
        const die = t.int(1, 6);
        S.lastRoll = die;
        drift(S);
        if (S.creditTight > 0) S.creditTight -= 1;
        const from = S.pos;
        S.pos = (S.pos + die) % BOARD.length;
        if (S.pos < from || S.pos === 0) {
          S.cash = r1(S.cash + PAYDAY);
          ev.lines.push({ kind: 'good', text: `經過發薪日，薪水 ${PAYDAY} 萬入帳。` });
          if (S.debt > 0) {
            const interest = r1(S.debt * LOAN_RATE);
            ev.lines.push({ kind: 'bad', text: `付借款利息 ${interest} 萬。` });
            needCash(S, interest, ev);
          }
        }
        ev.roll = die; ev.from = from;
        landOn(S, t, ev);
        if (S.stage === 'roll' && S.holdings.some((x) => !x.newsDone && x.newsDay <= S.day)) ev.followup = true;
        dueNews(S);
        S.last = ev;
        finishDay(S);
        S.nw = netWorth(S);
        S.clock = S.stage === 'decide' ? S.day - 1 : S.day;   // 已收盤的天數：當天的事做完才算
        S.peak = Math.max(S.peak, S.nw);
        return;
      }
      const p = S.pending;
      const entry = { day: S.day, type: p.type, action: a.id, tags: tagsFor(S, a), verdict: verdict(S, a) };
      ev.decision = { ...p, action: a.id };
      if (p.type === 'company') {
        const c = CASES[p.id];
        entry.id = p.id;
        if (a.id === 'pass') { ev.lines.push({ kind: 'info', text: `放過 ${c.name}。` }); S.seen.push({ id: p.id, action: 'pass', day: S.day }); }
        else {
          const amt = sizeFor(S, a.id);
          S.cash = r1(S.cash - amt);
          S.uid += 1;
          const h = { uid: S.uid, id: p.id, cost: amt, value: amt, day: S.day, revealed: false, size: a.id };
          planNews(S, h, t);
          S.holdings.push(h);
          S.seen.push({ id: p.id, action: a.id, day: S.day, amt });
          ev.lines.push({ kind: 'info', text: `${a.id === 'big' ? '重押' : '小試'} ${c.name} ${amt} 萬。` });
        }
      } else if (p.type === 'stock') {
        const h = S.holdings.find((x) => x.uid === p.hid);
        entry.id = h?.id;
        if (h) {
          const exit = EXIT_GOOD.some((x) => x.id === p.tpl);
          reveal(S, h, p.tpl);
          if (exit) h.broken = true;
          if (a.id === 'sell') { const got = sell(S, h); ev.lines.push({ kind: 'info', text: `賣出 ${CASES[h.id].name}，拿回 ${got} 萬。` }); }
          else {
            if (p.right === 'hold') { mult(h, T.holdUp ?? 1.15); ev.lines.push({ kind: 'good', text: `續抱 ${CASES[h.id].name}：物理沒變，幾天後股價回來，還多漲了一段。` }); }
            else { mult(h, 0.5); ev.lines.push({ kind: 'bad', text: `續抱 ${CASES[h.id].name}：該出場的訊號沒聽，股價腰斬。` }); }
          }
        }
        marginCheck(S, ev);
      } else if (p.type === 'panic') {
        if (a.id === 'sellall') {
          let got = 0; for (const h of S.holdings.slice()) got += sell(S, h);
          ev.lines.push({ kind: 'bad', text: `全部賣在恐慌的低點，拿回 ${r1(got)} 萬。` });
        } else {
          for (const h of S.holdings) { if (booth(h)) mult(h, 1.3); }
          ev.lines.push({ kind: 'info', text: '全部續抱。恐慌退潮後，物理完好的收費站漲回來；靠短缺或借錢撐著的，沒有回來。' });
        }
      } else if (p.type === 'ruin') {
        if (a.id === 'accept') {
          S.cash = r1(S.cash * 0.1);
          for (const h of S.holdings) mult(h, 0.1);
          S.ruined = true;
          ev.lines.push({ kind: 'bad', text: '尾部來了：銀行不續借、擔保品被強制處分，你的資產一夕只剩一成。' });
        } else ev.lines.push({ kind: 'good', text: '你把提案退了回去。' });
      } else if (p.type === 'loan') {
        if (a.id === 'borrow') {
          S.debt = r1(S.debt + p.amount); S.cash = r1(S.cash + p.amount);
          ev.lines.push({ kind: 'bad', text: `質押借款 ${p.amount} 萬入帳。每經過一次發薪日付 ${Math.round(LOAN_RATE * 100)}% 利息；維持率不夠會被強制平倉。` });
        } else ev.lines.push({ kind: 'good', text: '你謝絕了銀行。' });
      }
      S.history.push(entry);
      ev.title = S.last?.title; ev.head = S.last?.head; ev.body = S.last?.body;
      ev.square = S.pos; ev.roll = S.lastRoll; ev.after = true;
      S.last = ev;
      S.pending = null;
      S.stage = 'roll';
      dueNews(S);
      if (S.stage === 'decide') ev.chained = true;
      finishDay(S);
      S.nw = netWorth(S);
      S.clock = S.stage === 'decide' ? S.day - 1 : S.day;
      S.peak = Math.max(S.peak, S.nw);
    },
    status(S) {
      if (netWorth(S) <= S.lose) return 'lost';
      if (S.settled) return netWorth(S) >= S.win ? 'won' : 'lost';
      return 'playing';
    },
    phase(S) { return S.day <= 12 ? 'early' : S.day <= 24 ? 'middle' : 'late'; },
    progress(S) {
      const nw = netWorth(S);
      return 0.4 * (S.day / DAYS) + 0.6 * Math.max(0, Math.min(1, (nw - S.lose) / (S.win - S.lose)));
    },
    tags(S, a) { return tagsFor(S, a); },
  };
})();
