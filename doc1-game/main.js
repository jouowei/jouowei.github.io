// 畫面：每次規則有變動，就照 state 重畫。規則不等畫面。
(function () {
  window.__GA_READY__ = false;
  const R = window.GAME_RULES;
  const K = window.GAKernel(R);
  const params = new URLSearchParams(location.search);
  if (params.has('fast')) document.documentElement.dataset.fast = '';
  const $ = (id) => document.getElementById(id);
  const svg = (id, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
  const r0 = (n) => Math.round(n);
  const f1 = (n) => String(Math.round(n * 10) / 10);
  const sgn = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');
  const stop = (t) => (/[。！？」）]$/.test(t) ? t : `${t}。`);

  // ── 玩法：今日挑戰（同一天同一副牌）或自由練習 ──
  const now = new Date();
  const Y = now.getFullYear(), M = now.getMonth() + 1, D = now.getDate();
  const DAILY = Y * 10000 + M * 100 + D;
  let mode = params.has('seed') ? 'free' : 'daily';
  const newSeed = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return (a[0] % 899999) + 100000; };
  const seedFor = (m) => (m === 'daily' ? DAILY : newSeed());
  // 難度：記在這台瀏覽器上（存不了也照樣能玩）
  let diff = 'normal';
  try { const saved = localStorage.getItem('doc1-game-diff'); if (R.DIFFS[saved]) diff = saved; } catch (e) { /* 無痕或受限時用標準 */ }
  if (R.DIFFS[params.get('diff')]) diff = params.get('diff');
  function setDiff(d) {
    diff = R.DIFFS[d] ? d : 'normal';
    R.setDifficulty(diff);
    try { localStorage.setItem('doc1-game-diff', diff); } catch (e) { /* 存不了就算了 */ }
    for (const b of document.querySelectorAll('.diff')) b.setAttribute('aria-pressed', String(b.dataset.diff === diff));
    const name = R.DIFFS[diff].name;
    $('again').textContent = `再挑戰今日這一局（${name}）`;
    $('againfree').textContent = `自由練習：換一副牌（${name}）`;
  }
  $('dailylabel').textContent = `${M} 月 ${D} 日這一副牌，大家都一樣`;

  // ── 棋盤 ──
  const SHORT = { grid: '電網', semi: '半導體', health: '醫療', energy: '能源', fin: '金融', trans: '交通', cons: '消費', ai: 'AI', local: '地方', soft: '軟體' };
  const SPECIAL = { start: ['發薪日', `+${R.PAYDAY} 萬`], chance: ['機會', '市場'], fate: ['命運', '專欄'], earn: ['財報日', '季報'], cb: ['央行', '利率'], bank: ['銀行', '借款'] };
  const label = (sq) => (sq.type === 'co' ? [SHORT[sq.sector], '公司'] : SPECIAL[sq.type]);
  const POS = [];
  for (let c = 1; c <= 6; c += 1) POS.push([1, c]);
  for (let r = 2; r <= 5; r += 1) POS.push([r, 6]);
  for (let c = 6; c >= 1; c -= 1) POS.push([6, c]);
  for (let r = 5; r >= 2; r -= 1) POS.push([r, 1]);
  const board = $('board');
  board.insertAdjacentHTML('afterbegin', R.BOARD.map((sq, i) => {
    const [n, k] = label(sq);
    return `<div class="sq ${sq.type}" data-i="${i}" style="grid-row:${POS[i][0]};grid-column:${POS[i][1]}"><span class="n">${n}</span><span class="k">${k}</span></div>`;
  }).join(''));
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const dieHTML = (n) => Array.from({ length: 9 }, (_, i) => (PIPS[n]?.includes(i) ? '<i></i>' : '<span></span>')).join('');

  function placePawn() {
    const S = K.S;
    if (!S) return;
    const sq = board.querySelector(`.sq[data-i="${S.pos}"]`);
    const pawn = $('pawn');
    if (!sq || !sq.offsetWidth) return;
    pawn.style.left = `${sq.offsetLeft + sq.offsetWidth - pawn.offsetWidth * 0.8}px`;
    pawn.style.top = `${sq.offsetTop - pawn.offsetHeight * 0.35}px`;
  }
  window.addEventListener('resize', placePawn);

  let lastDay = -1;
  function renderBoard(S) {
    for (const el of board.querySelectorAll('.sq')) el.classList.toggle('here', Number(el.dataset.i) === S.pos);
    $('bigday').textContent = S.day === 0 ? '開市日' : `第 ${S.day} 天`;
    $('rollinfo').textContent = S.day === 0 ? '頭版先登一家公司' : `擲出 ${S.lastRoll}，停在「${label(R.BOARD[S.pos])[0]}」`;
    const die = $('die');
    die.innerHTML = dieHTML(S.lastRoll || 1);
    die.hidden = S.day === 0;
    if (S.day !== lastDay && S.day > 0) { die.classList.remove('rolling'); void die.offsetWidth; die.classList.add('rolling'); }
    lastDay = S.day;
    // 手機：路線帶（現在這格往前看五格）
    const n = R.BOARD.length;
    $('strip').innerHTML = Array.from({ length: 7 }, (_, k) => {
      const i = (S.pos - 1 + k + n) % n;
      const sq = R.BOARD[i];
      return `<li class="${sq.type}${k === 1 ? ' here' : k === 0 ? ' past' : ''}">${label(sq)[0]}</li>`;
    }).join('');
    requestAnimationFrame(placePawn);
  }

  // ── 持股 ──
  const TRUTH = { good: '收費站', trap: '陷阱', reg: '只靠法規' };
  function renderPortfolio(S) {
    const hs = S.holdings;
    $('pfcount').textContent = hs.length ? `${hs.length} 檔・市值 ${r0(R.holdVal(S))} 萬` : '';
    $('pflist').innerHTML = hs.length ? hs.map((h) => {
      const c = R.CASES[h.id];
      const pct = r0(((h.value - h.cost) / h.cost) * 100);
      const known = h.revealed || S.diff === 'easy';
      const tag = h.broken ? '<span class="tag trap">瓶頸已解除</span>' : known ? `<span class="tag ${c.truth}">${TRUTH[c.truth]}</span>` : '<span class="tag hidden">未揭曉</span>';
      return `<li class="t-${h.broken ? 'trap' : known ? c.truth : 'hidden'}"><span class="nm">${c.name}</span><span class="v"><span class="val">${f1(h.value)}</span> <span class="${pct > 0 ? 'up' : pct < 0 ? 'down' : ''}">${sgn(pct)}%</span></span>${tag}</li>`;
    }).join('') : '<li class="empty">手上還沒有股票，只有現金。</li>';
  }

  // ── 報紙 ──
  const SECTION_BY_SQ = { chance: '機會・市場版', fate: '命運專欄', earn: '財報版', cb: '央行・利率版', bank: '銀行', start: '發薪日' };
  const holdingOf = (S, uid) => S.holdings.find((h) => h.uid === uid);
  const tplOf = (p) => R.TPL(p.tpl);
  const isExit = (id) => R.EXIT_GOOD.some((x) => x.id === id);
  const clueHTML = (clues) => clues.map(([kind, text], i) => `<p data-kind="${kind}"${i === 0 ? ' class="lead"' : ''}>${svg(`c-${kind}`)}${stop(text)}</p>`).join('');
  const quoteHTML = (k) => `<blockquote class="q">${R.RULES[k].quote}<cite>${R.RULES[k].where}</cite></blockquote>`;
  const revealHTML = (id) => {
    const c = R.CASES[id];
    return `<div class="reveal"><h4>真相揭曉：${c.name} <span class="tag ${c.truth}">${TRUTH[c.truth]}</span></h4><p>${c.lesson}</p><details><summary>DOC-1 原文：${R.RULES[c.rules[0]].title}</summary>${quoteHTML(c.rules[0])}</details></div>`;
  };
  const linesHTML = (lines) => (lines.length ? `<ul class="lines">${lines.map((l) => `<li class="${l.kind}">${l.text}</li>`).join('')}</ul>` : '');

  // 一則「要你決定」的報導
  function articleFor(S, p, after) {
    if (p.type === 'company') {
      const c = R.CASES[p.id];
      return {
        section: p.open ? '開市特刊・頭版' : p.tip ? '讀者投書・朋友報明牌' : `產業版・${R.SECTORS[c.sector]}`,
        head: c.head,
        deck: `<b>${c.name}</b>｜${c.sub}${p.tip ? '　朋友說：「這檔一定漲，相信我。」' : ''}`,
        body: clueHTML(c.clues),
        ask: `要不要買？買多大？<small>重押 ${R.sizeFor(S, 'big')} 萬・小試 ${R.sizeFor(S, 'small')} 萬・放過不花錢。買進後幾天內會有它的後續新聞，判斷完真相就揭曉。</small>`,
      };
    }
    if (p.type === 'stock') {
      const tpl = tplOf(p);
      const h = holdingOf(S, p.hid);
      const id = h?.id ?? after?.id;
      const c = R.CASES[id];
      const pct = h ? r0(((h.value - h.cost) / h.cost) * 100) : 0;
      return {
        section: p.followup ? '個股後續・你買的這一檔' : '個股新聞・你的持股',
        head: tpl.head.replace('{n}', c.name),
        deck: h ? `你在第 ${h.day} 天買進 <b>${c.name}</b>：成本 ${f1(h.cost)} 萬，現值 ${f1(h.value)} 萬（${sgn(pct)}%）` : `你持有過 <b>${c.name}</b>`,
        body: clueHTML(tpl.clues),
        ask: '續抱，還是賣出？<small>先分清楚：動的是情緒，還是物理？判斷完，這家公司的真相當場揭曉。</small>',
      };
    }
    if (p.type === 'panic') {
      return {
        section: '市場版・頭條',
        head: '大盤重挫　恐慌指數飆升',
        deck: '所有股票一天跌兩成，你的持股全部被拖下水。',
        body: clueHTML([['crowd', '電視台連線交易所，主播說「泡沫終於破了」'], ['debt', '融資戶被斷頭，賣壓一波接一波'], ['payer', '多數公司今天沒有發布任何新消息'], ['crowd', '群組裡有人說「先賣再說，現金為王」']])
          + `<p>你的持股：${S.holdings.map((h) => `${R.CASES[h.id].name} ${f1(h.value)} 萬`).join('、') || '已經全部出清'}。</p>`,
        ask: '全部賣出，還是全部續抱？<small>你手上的每一檔，跌的是情緒還是物理？</small>',
      };
    }
    if (p.type === 'ruin') {
      const r = R.RUIN[p.key];
      return { section: '命運・理財專欄', head: r.head, deck: `<b>${r.name}</b>｜有人把這份提案放到你桌上`, body: clueHTML(r.clues), ask: '要不要簽？' };
    }
    return {
      section: '銀行・質押借款',
      head: `銀行願意借你 ${p.amount} 萬`,
      deck: '用你的持股和現金當擔保，錢今天就能入帳。',
      body: clueHTML([
        ['debt', `每經過一次發薪日，付借款 ${r0(R.LOAN_RATE * 100)}% 的利息`],
        ['debt', `現金加持股低於借款的 ${R.MARGIN_LINE} 倍，券商就強制平倉，持股打 88 折賤賣`],
        ['margin', '借來的錢可以拿去重押下一家公司，賺得更快'],
        ['crowd', '理專說：「現在不借，等利率漲就來不及了」'],
      ]),
      ask: '借，還是不借？',
    };
  }

  const ACT_WORD = { big: '重押', small: '小試', pass: '放過', hold: '續抱', sell: '賣出', sellall: '全部賣出', holdall: '全部續抱', accept: '簽下', reject: '退件', borrow: '借款', decline: '不借' };
  const VERDICT = { right: '照 DOC-1 判對了', wrong: '判錯了', neutral: '決定記下了' };
  const PANIC_LESSON = {
    holdall: '恐慌退潮後，物理完好的收費站漲回來；靠短缺或靠借錢撐著的，沒有回來。跌的是情緒，不是瓶頸。',
    sellall: '你把所有持股賣在恐慌的最低點：情緒是別人的，損失卻變成你的。物理沒變的公司，不該因為大盤恐慌而賣。',
  };
  const LOAN_LESSON = {
    borrow: '借款讓你的命運多了一個別人決定的出口：維持率一不夠，賣不賣、賣在哪，都不是你說了算。',
    decline: '不借，就沒有人能在最壞的那一天替你按下賣出鍵。活下來，才有下一次收租。',
  };

  function decisionResult(S, L) {
    const d = L.decision;
    const entry = S.history[S.history.length - 1];
    const v = entry?.verdict || 'neutral';
    const chip = `<span class="chip" data-ga-confirmed="${d.action}">你的決定：${ACT_WORD[d.action]}</span>`;
    if (d.type === 'company' && S.diff === 'easy') {
      const c = R.CASES[d.id];
      const missed = v === 'neutral' && c.truth === 'good' && d.action === 'pass';
      const label = missed ? '放過了一個收費站：不算錯，但少賺了' : VERDICT[v];
      return `<div class="verdict ${missed ? 'neutral' : v}"><span>${label}</span><span class="hintnote">入門：馬上公布真相</span></div><div class="chips">${chip}${c.rules.map((k) => `<span class="chip">${R.RULES[k].title}</span>`).join('')}</div>${linesHTML(L.lines)}${revealHTML(d.id)}`;
    }
    if (d.type === 'company') {
      const note = d.action === 'pass' ? '你沒買。這家公司的真相，收盤後在結算表上揭曉。' : '已經買進。幾天內會有它的後續新聞；判斷完續抱或賣出，真相就揭曉。';
      return `<div class="verdict neutral"><span>${VERDICT.neutral}</span></div><div class="chips">${chip}</div>${linesHTML(L.lines)}<p>${note}</p>`;
    }
    let lesson = '', quotes = '', extra = '';
    if (d.type === 'stock') {
      const tpl = tplOf(d);
      lesson = tpl.lesson;
      quotes = quoteHTML((tpl.rules || R.CASES[entry.id].rules)[0]);
      if (entry?.id) extra = (isExit(d.tpl) ? '<p class="also">買進時它確實是收費站，你當初沒有買錯；是瓶頸變了。</p>' : '') + revealHTML(entry.id);
    } else if (d.type === 'panic') { lesson = PANIC_LESSON[d.action]; quotes = quoteHTML('K7'); }
    else if (d.type === 'ruin') { lesson = R.RUIN[d.key].lesson; quotes = quoteHTML('K8'); }
    else { lesson = LOAN_LESSON[d.action]; quotes = quoteHTML('K13'); }
    const rules = (entry?.tags || []).map((t) => t.split(':')[0]).filter((k, i, a) => a.indexOf(k) === i);
    return `<div class="verdict ${v}"><span>${VERDICT[v]}</span></div>
      <div class="chips">${chip}${rules.map((k) => `<span class="chip">${R.RULES[k].title}</span>`).join('')}</div>
      ${linesHTML(L.lines)}<p>${lesson}</p>${quotes}${extra}`;
  }

  function hitsHTML(L) {
    if (!L.hits.length) return '';
    const rows = L.hits.map((h) => `<tr><td>${R.CASES[h.id].name}</td><td class="p ${h.pct > 0 ? 'up' : h.pct < 0 ? 'down' : ''}">${sgn(h.pct)}%</td></tr>`).join('');
    return `<table class="hits"><caption>你的持股今天的變化</caption>${rows}</table>`;
  }

  let paperKey = '';
  function renderPaper(S) {
    const L = S.last || { lines: [], hits: [] };
    $('dateline').textContent = `${mode === 'daily' ? `${Y} 年 ${M} 月 ${D} 日版` : `練習版 No.${K.S.seed ?? ''}`}・${S.day === 0 ? '開市日' : `第 ${S.day} 天`}`;
    const res = $('result');
    let art, resultHTML = '', ask = '';
    if (S.stage === 'decide') {
      art = articleFor(S, S.pending);
      ask = art.ask;
      if (L.day === S.day) {
        if (L.after && L.chained) {
          const v = S.history[S.history.length - 1]?.verdict;
          const tag = L.decision.type === 'company' ? '' : `<span class="vtag ${v}">${VERDICT[v]}</span>`;
          resultHTML = `<p class="also earlier1"><b>剛才：</b>${L.lines.map((l) => l.text).join(' ')}${tag}</p><p class="also"><b>接著，你的持股有後續新聞：</b></p>`;
        }
        else if (L.followup && (L.head || L.hits.length)) resultHTML = `<div class="earlier"><p class="also"><b>今天的另一則新聞：</b>${L.head || L.title}</p>${hitsHTML(L)}${linesHTML(L.lines)}${L.hits.filter((h) => h.truth).map((h) => revealHTML(h.id)).join('')}</div>`;
        else if (L.lines.length) resultHTML = linesHTML(L.lines);
      }
    } else if (L.after) {
      const entry = S.history[S.history.length - 1];
      art = articleFor(S, L.decision, entry);
      resultHTML = decisionResult(S, L);
      ask = S.day === 0 ? '按「擲骰子」開始第 1 天。' : '按「擲骰子」走下一天。';
    } else {
      const sq = R.BOARD[L.square ?? S.pos];
      art = {
        section: SECTION_BY_SQ[sq.type] || '市場版',
        head: L.head || L.title || '今日無大事',
        deck: L.body || '',
        body: '',
      };
      const reveals = L.hits.filter((h) => h.truth).map((h) => revealHTML(h.id)).join('');
      const affected = S.holdings.length || L.hits.length;
      resultHTML = hitsHTML(L) + linesHTML(L.lines) + reveals + (!affected && !L.lines.length ? '<p>你手上沒有股票，這則新聞與你無關。</p>' : '');
      ask = '按「擲骰子」走下一天。';
    }
    $('section').textContent = art.section;
    $('headline').textContent = art.head;
    $('deck').innerHTML = art.deck;
    $('deck').hidden = !art.deck;
    const body = $('pbody');
    body.innerHTML = art.body;
    body.hidden = !art.body;
    res.innerHTML = resultHTML;
    res.hidden = !resultHTML;
    $('paper').classList.toggle('after', Boolean(L.after) && S.stage === 'roll');
    $('paper').classList.toggle('revealnow', Boolean(L.after) && S.stage === 'roll' && L.decision?.type === 'company' && S.diff === 'easy');
    $('ask').innerHTML = ask;
    $('ask').hidden = !ask;
    const key = `${S.day}|${S.stage}|${S.history.length}`;
    if (key !== paperKey) {
      const paper = $('paper');
      paper.scrollTop = 0; paperKey = key;
      paper.classList.remove('fresh'); void paper.offsetWidth; paper.classList.add('fresh');
      for (const card of document.querySelectorAll('#choices .ga-card')) card.classList.add('fresh');
    }
  }

  // ── 決定卡 ──
  function range(S, id) {
    const p = S.pending;
    const up = (x) => Math.ceil(x + 0.2), dn = (x) => -Math.ceil(x + 0.2);   // 往外取整，預覽一定涵蓋實際
    const call = S.debt > 0 ? R.holdVal(S) * 0.12 : 0;                        // 借了錢：可能被強制平倉的折價
    const last = S.day >= R.DAYS;                                               // 最後一天：做完決定就收盤估值（收費站 +30%、陷阱 −30%）
    const fin = last ? R.holdVal(S) * 0.3 : 0;
    const out = (lo, hi, extra = 0) => [dn(lo + fin + extra), up(hi + fin + extra)];
    switch (id) {
      case 'big': case 'small': { const a = R.sizeFor(S, id); return out(a * 0.6, a * 0.45, last ? a * 0.3 : 0); }
      case 'hold': { const v = holdingOf(S, p.hid)?.value || 0; return out(v * 0.5 + call, v * 0.3); }
      case 'holdall': { const v = R.holdVal(S); return out(v * 0.3, v * 0.35); }
      case 'accept': return [dn((S.cash + R.holdVal(S)) * 0.9), 5];
      case 'borrow': return out(p.amount * 0.6, p.amount * 0.3);
      default: return last ? out(0, 0) : [0, 0];
    }
  }
  function previewHTML(S, id) {
    const [lo, hi] = range(S, id);
    const value = lo === hi ? String(lo) : `${lo}..${hi}`;
    const text = lo === hi ? sgn(lo) : `${sgn(lo)} ~ ${sgn(hi)}`;
    return `<span class="pv" data-ga-preview><span class="unit">淨值 </span><span data-ga-delta="nw" data-ga-value="${value}">${text}</span></span>`;
  }
  function cardMeta(S, id) {
    const p = S.pending;
    switch (id) {
      case 'roll': return { label: '擲骰子', what: `走第 ${S.day + 1} 天`, icon: 'a-dice' };
      case 'big': return { label: '重押', what: `押淨值 25%：${R.sizeFor(S, 'big')} 萬`, icon: 'a-big', risk: 'heavy', badge: '風險高' };
      case 'small': return { label: '小試', what: `押淨值 8%：${R.sizeFor(S, 'small')} 萬`, icon: 'a-small' };
      case 'pass': return { label: '放過', what: '這檔不買', icon: 'a-pass' };
      case 'hold': return { label: '續抱', what: '繼續持有', icon: 'a-hold' };
      case 'sell': return { label: '賣出', what: `以現價 ${f1(holdingOf(S, p.hid)?.value || 0)} 萬出場`, icon: 'a-sell' };
      case 'sellall': return { label: '全部賣出', what: `換回 ${r0(R.holdVal(S))} 萬現金`, icon: 'a-sell' };
      case 'holdall': return { label: '全部續抱', what: '一股都不賣', icon: 'a-hold' };
      case 'accept': return { label: '簽下', what: '接受提案', icon: 'a-accept', risk: 'fatal', badge: '⚠ 可能歸零' };
      case 'reject': return { label: '退件', what: '不簽', icon: 'a-reject' };
      case 'borrow': return { label: '借', what: `借 ${p.amount} 萬`, icon: 'a-loan', risk: 'heavy', badge: '⚠ 會被追繳' };
      default: return { label: '不借', what: '謝謝再聯絡', icon: 'a-reject' };
    }
  }
  function renderChoices(S) {
    const box = $('choices');
    const acts = K.api.legalActions();
    box.className = acts.length === 1 ? 'one' : acts.length === 2 ? 'two' : '';
    const opening = S.day === 0 && S.history.length === 0;
    box.innerHTML = acts.map((a) => {
      const m = cardMeta(S, a.id);
      const cue = opening && a.id === 'small' ? '<span class="tab" data-ga-prompt="small">點一張牌做決定</span>' : '';
      const riskAttr = m.risk ? ` data-ga-risk="${m.risk}"` : '';
      const pv = a.idle && a.id === 'roll' ? '' : previewHTML(S, a.id);
      return `<button type="button" class="ga-card choice" data-ga-card data-ga-action="${a.id}" data-ga-world-object="${a.at}"${riskAttr} aria-label="${m.label}：${m.what}">
        ${svg(m.icon)}${cue}<span class="label">${m.label}${m.badge ? `<span class="risk">${m.badge}</span>` : ''}</span><span class="what">${m.what}</span>${pv}</button>`;
    }).join('') + `<p class="keyhint">${acts.length > 1 ? `鍵盤：按 1–${acts.length} 做決定` : '鍵盤：按空白鍵擲骰子'}</p>`;
  }

  // ── 跑馬燈：市場雜訊（只是氣氛，不影響判斷）──
  const NOISE = ['分析師：需求永遠追不上', '融資餘額創新高', '某模型新創完成巨額募資', '「這次不一樣」', '信用利差擴大', '某雲端大廠下修資本支出', '交期縮短，報價鬆動', '網紅：現在不上車就來不及', '央行官員暗示按兵不動', '散戶開戶數創新高'];
  let tapeKey = '';
  function renderTape(S) {
    const key = `${S.day}|${S.holdings.map((h) => `${h.id}:${h.value}`).join(',')}`;
    if (key === tapeKey) return;
    tapeKey = key;
    const quotes = S.holdings.map((h) => { const c = R.CASES[h.id]; const pct = r0(((h.value - h.cost) / h.cost) * 100); return `<span class="${pct >= 0 ? 'up' : 'down'}">${c.name} <b>${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct)}%</b></span>`; });
    const noise = NOISE.slice(S.day % 5, (S.day % 5) + 5).map((t) => `<span>${t}</span>`);
    const items = [...quotes, ...noise].join('');
    $('tape').innerHTML = items + items;
  }

  // 未揭曉的持股若都是陷阱，收盤時最多少掉多少（只算最壞情況，不洩漏真相）
  const hiddenRisk = (S) => S.holdings.filter((h) => !h.revealed).reduce((sum, h) => sum + h.value * 0.3, 0);

  // ── 頂部 ──
  function renderHud(S, status) {
    const nw = R.netWorth(S);
    $('nwval').textContent = f1(nw);
    $('nwfill').style.width = `${Math.max(0, Math.min(100, (nw / 300) * 100))}%`;
    $('cashval').textContent = r0(S.cash);
    $('stockval').textContent = r0(R.holdVal(S));
    $('debtval').textContent = r0(S.debt);
    $('debtwrap').classList.toggle('on', S.debt > 0);
    $('dayno').textContent = `第 ${S.day}／${R.DAYS} 天`;
    $('dayfill').style.width = `${(S.day / R.DAYS) * 100}%`;
    $('modelabel').textContent = `${mode === 'daily' ? '今日挑戰' : '自由練習'}・${R.DIFFS[S.diff].name}`;
    const meter = $('networth');
    meter.dataset.gaTarget = S.win;
    meter.dataset.gaDue = R.DAYS;
    meter.dataset.gaThreshold = S.lose;
    document.querySelector('#networth .target').textContent = `／目標 ${S.win}`;
    document.querySelector('#networth .mark.lose').style.left = `${(S.lose / 300) * 100}%`;
    document.querySelector('#networth .mark.win').style.left = `${(S.win / 300) * 100}%`;
    const warn = $('nwwarn');
    let level = 'ok', text = '';
    if (status !== 'playing') level = status === 'lost' ? 'danger' : 'ok';
    else {
      const deciding = S.stage === 'decide';
      const worst = deciding ? Math.min(0, ...K.api.legalActions().map((a) => range(S, a.id)[0])) : 0;
      const left = R.DAYS - S.day;
      const short = r0(S.win - nw);
      const marginNear = S.debt > 0 && S.cash + R.holdVal(S) < S.debt * R.MARGIN_LINE * 1.25;
      if (deciding && S.pending.type === 'ruin') { level = 'danger'; text = '⚠ 這份提案一簽，尾部會一次歸零'; }
      else if (nw + worst <= S.lose) { level = 'danger'; text = `⚠ 離出局線只剩 ${r0(nw - S.lose)} 萬，這一步押錯就可能出局`; }
      else if (marginNear) { level = 'danger'; text = '⚠ 維持率快不夠了，再跌就會被強制平倉'; }
      else if (nw <= S.lose + 25) { level = 'caution'; text = `⚠ 離出局線只剩 ${r0(nw - S.lose)} 萬`; }
      else if (short > 0 && left <= 3) { level = 'danger'; text = `⚠ 只剩 ${left} 天，離 ${S.win} 萬還差 ${short}`; }
      else if (left <= 3 && nw - hiddenRisk(S) < S.win) { level = 'danger'; text = `⚠ 收盤會照真相結算未揭曉的持股：最壞剩 ${r0(nw - hiddenRisk(S))} 萬`; }
      else if (short > 0 && left <= 8) { level = 'caution'; text = `⚠ 只剩 ${left} 天，離 ${S.win} 萬還差 ${short}`; }
      else if (S.debt > 0) { level = 'caution'; text = `⚠ 借款 ${r0(S.debt)} 萬：每經過發薪日付 ${r0(R.LOAN_RATE * 100)}% 利息`; }
    }
    meter.dataset.gaLevel = level;
    warn.hidden = !text;
    warn.textContent = text;
    $('goal').classList.toggle('later', S.day > 0);
    $('goal').textContent = status === 'playing' && S.day === 0 && S.stage === 'roll'
      ? '按「擲骰子」開始第 1 天，看報紙上今天發生什麼。'
      : `撐過 ${R.DAYS} 天、淨值到 ${S.win} 萬過關；跌到 ${S.lose} 萬出局。`;
  }

  // ── 結局 ──
  const EMBLEM_WIN = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="100" cy="70" r="58" fill="#e4f1e7"/>
      <g stroke="#c98a22" stroke-width="4">${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<path d="M${100 + Math.cos(a) * 62} ${70 + Math.sin(a) * 62}L${100 + Math.cos(a) * 72} ${70 + Math.sin(a) * 72}"/>`; }).join('')}</g>
      <path d="M48 112h104" stroke="#2c7a53" stroke-width="6"/>
      <path d="M62 112V62h30v50" stroke="#2c7a53" stroke-width="6"/><path d="M57 62l20-16 20 16" stroke="#2c7a53" stroke-width="6"/>
      <path d="M92 88l50-34" stroke="#c98a22" stroke-width="8"/><circle cx="92" cy="88" r="6" fill="#2c7a53"/></g>`;
  const EMBLEM_LOSE = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="100" cy="70" r="58" fill="#f3d9d3"/>
      <path d="M48 112h104" stroke="#6a3b33" stroke-width="6"/>
      <path d="M62 112V62h30v50" stroke="#6a3b33" stroke-width="6"/><path d="M57 62l20-16 20 16" stroke="#6a3b33" stroke-width="6"/>
      <path d="M92 92h22M122 100l26 8" stroke="#b13a2d" stroke-width="8"/>
      <path d="M70 34l60 72M130 34l-60 72" stroke="#b13a2d" stroke-width="9"/></g>`;

  function reviewRow(s) {
    const c = R.CASES[s.id];
    let cls = '';
    if (c.truth === 'trap') cls = s.action === 'pass' ? 'good' : 'bad';
    else if (c.truth === 'good') cls = s.action === 'pass' ? '' : 'good';
    else cls = s.action === 'big' ? 'bad' : s.action === 'small' ? 'good' : '';
    return `<li class="${cls}"><span class="tag ${c.truth}">${TRUTH[c.truth]}</span><span class="nm">${c.name}</span><span class="act">你${ACT_WORD[s.action]}${s.amt ? ` ${s.amt} 萬` : ''}</span></li>`;
  }

  function renderEnd(S, status) {
    const end = $('end');
    end.hidden = false;
    end.className = status;
    const nw = R.netWorth(S);
    const bust = nw <= S.lose;
    $('emblem').innerHTML = status === 'won' ? EMBLEM_WIN : EMBLEM_LOSE;
    $('endtitle').textContent = status === 'won' ? `過關：你撐過了 ${R.DAYS} 天` : S.ruined ? '出局：毀滅機器歸零了' : bust ? `出局：淨值跌破 ${S.lose} 萬` : `撐完了，但沒到 ${S.win} 萬`;
    $('endcap').textContent = `最後淨值 ${r0(nw)} 萬（過關線 ${S.win}，出局線 ${S.lose}）・最高曾到 ${r0(S.peak)} 萬・${mode === 'daily' ? '今日挑戰' : '自由練習'}・${R.DIFFS[S.diff].name}`;
    const cause = $('endcause');
    if (status === 'lost') {
      cause.dataset.gaCause = 'nw';
      cause.textContent = S.ruined ? `淨值一次跌到 ${f1(nw)} 萬：借錢放大、沒有瓶頸的提案，在尾部一次歸零——這是永久性的資本損失。`
        : bust ? `第 ${S.day} 天，淨值跌破出局線 ${S.lose} 萬。` : `撐完 ${R.DAYS} 天，淨值只有 ${r0(nw)} 萬，沒有達到 ${S.win} 萬。`;
    } else { cause.textContent = ''; delete cause.dataset.gaCause; }
    let lesson = '';
    if (S.final && S.final.lines.length) {
      lesson += `<h3>收盤估值：市場把收費站剩下的租算進去</h3><table class="hits">${S.final.lines.map((h) => `<tr><td>${R.CASES[h.id].name} ${h.broken ? '<span class="tag trap">瓶頸已解除</span>' : `<span class="tag ${R.CASES[h.id].truth}">${TRUTH[R.CASES[h.id].truth]}</span>`}</td><td class="p ${h.pct > 0 ? 'up' : 'down'}">${sgn(h.pct)}%</td></tr>`).join('')}</table>`;
    }
    if (status === 'lost' && S.last) {
      const L = S.last;
      lesson += `<div class="lastlesson"><h3>最後一份報紙：${L.after && L.decision ? articleFor(S, L.decision, S.history[S.history.length - 1]).head : (L.head || L.title || '')}</h3>${L.after ? decisionResult(S, L) : hitsHTML(L) + linesHTML(L.lines) + L.hits.filter((h) => h.truth).map((h) => revealHTML(h.id)).join('')}</div>`;
    }
    $('endlesson').innerHTML = lesson;
    const tally = {};
    for (const h of S.history) for (const tag of h.tags) {
      const [k, m] = tag.split(':');
      tally[k] ??= { follow: 0, violate: 0 };
      tally[k][m] += 1;
    }
    const keys = Object.keys(R.RULES);
    const broken = keys.filter((k) => tally[k]?.violate).length;
    const kept = keys.filter((k) => tally[k] && !tally[k].violate).length;
    $('scorecard').innerHTML = `<li class="summary"><span>考到 ${kept + broken} 條規則</span><span>全對 ${kept} 條・違反 ${broken} 條</span></li>` + keys.map((k) => {
      const t = tally[k];
      if (!t) return `<li class="none"><span>${R.RULES[k].title}</span><span>沒考到</span></li>`;
      return `<li class="${t.violate ? 'bad' : 'good'}"><span>${R.RULES[k].title}</span><span>對 ${t.follow}・錯 ${t.violate}</span></li>`;
    }).join('');
    $('review').innerHTML = S.seen.map(reviewRow).join('') || '<li><span></span><span>這局沒有翻到公司新聞</span><span></span></li>';
  }

  function render() {
    const S = K.S;
    if (!S) return;
    const status = K.api.status();
    renderHud(S, status);
    const playing = status === 'playing';
    $('world').hidden = !playing;
    if (playing) {
      $('end').hidden = true;
      renderBoard(S);
      renderPortfolio(S);
      renderChoices(S);
      renderPaper(S);
      renderTape(S);
    } else renderEnd(S, status);
  }

  // ── 輸入 ──
  function setMode(m) {
    mode = m;
    for (const b of document.querySelectorAll('.mode')) b.setAttribute('aria-pressed', String(b.dataset.mode === m));
  }
  document.addEventListener('pointerdown', (e) => e.target.closest('[data-ga-action]')?.setAttribute('aria-pressed', 'true'));
  document.addEventListener('click', (e) => {
    const diffBtn = e.target.closest('.diff');
    if (diffBtn) {
      setDiff(diffBtn.dataset.diff);
      if (document.documentElement.dataset.gaState === 'ready') {
        K.api.reset(mode === 'daily' ? DAILY : (K.S?.seed || seedFor(mode)));
        document.querySelector('[data-ga-run-ready] [data-ga-ui="start"]')?.focus();
      }
      return;
    }
    const modeBtn = e.target.closest('.mode');
    if (modeBtn) { setMode(modeBtn.dataset.mode); K.api.reset(seedFor(mode)); document.querySelector('[data-ga-run-ready] [data-ga-ui="start"]')?.focus(); return; }
    const again = e.target.closest('[data-ga-restart]');
    if (again) { setMode(again.dataset.gaRestart === 'free' ? 'free' : 'daily'); K.api.reset(seedFor(mode)); return; }
    const id = e.target.closest('[data-ga-action]')?.getAttribute('data-ga-action');
    if (id) K.api.step(id);
  });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.documentElement.dataset.gaState !== 'playing') return;
    if (e.target.closest?.('button, a, input')) return;   // 焦點在按鈕上時，交給按鈕自己
    const acts = K.api.legalActions();
    if (!acts.length) return;
    if (acts.length > 1 && /^[1-3]$/.test(e.key) && acts[Number(e.key) - 1]) { K.api.step(acts[Number(e.key) - 1].id); e.preventDefault(); }
    else if (acts[0].id === 'roll' && (e.key === ' ' || e.key === 'Enter')) { K.api.step('roll'); e.preventDefault(); }
  });

  K.on(() => {
    const hadFocus = document.activeElement?.closest?.('#world, #end');
    render();
    if (hadFocus) {
      const shown = (el) => el && el.getClientRects().length > 0;
      if (!shown(document.activeElement) || !document.activeElement.closest('#world, #end')) {
        const target = [...document.querySelectorAll('#world [data-ga-action], #end #again')].find(shown);
        target?.focus({ preventScroll: true });
      }
    }
  });
  for (const b of document.querySelectorAll('.diffs .diff')) {
    const d = R.DIFFS[b.dataset.diff];
    b.innerHTML = `${d.name}<small>到 ${d.win} 萬・跌到 ${d.lose} 出局${b.dataset.diff === 'easy' ? '・決定後馬上公布真相' : ''}</small>`;
  }
  for (const b of document.querySelectorAll('.enddiffs .diff')) b.textContent = `${R.DIFFS[b.dataset.diff].name} ${R.DIFFS[b.dataset.diff].win}`;
  setMode(mode);
  setDiff(diff);
  K.api.reset(Number(params.get('seed')) || seedFor(mode));
  window.__GA__ = K.api;
  render();
  requestAnimationFrame(() => { window.__GA_READY__ = true; });
  // 放在自己的 https 網址時，註冊離線快取，手機才能「安裝」成 App；在 claude.ai 框架裡會被拒絕，略過即可
  try {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && window.top === window) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  } catch (e) { /* 沙盒或受限環境 */ }
})();
