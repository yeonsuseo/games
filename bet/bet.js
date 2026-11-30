// 내기 게임 공통 (사다리·돌림판·달팽이): 이름·내기 입력, 같은 판 공유 링크, 결과 화면.
// 결과는 seed로만 정해짐 → 공유 링크(#n=이름들&b=내기&r=규칙&s=seed)를 열면 똑같은 판이 다시 재생돼서 몰래 다시 돌리기가 안 통함.
const BET = (() => {
  const PRESETS = ['🍚 밥값', '☕ 커피', '🍗 치킨', '🍺 2차', '🧽 설거지'];
  const COLORS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#38d9a9', '#4dabf7', '#748ffc', '#da77f2', '#f783ac', '#a9e34b', '#ffc078', '#63e6be'];
  const KEY = 'bet-setup-v1', MAX = 12;
  const el = (t, a = {}, ...kids) => { const e = document.createElement(t); Object.assign(e, a); e.append(...kids); return e; };
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } },
    set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch {} },
  };
  const clean = s => String(s).replace(/[,#&=\n]/g, '').trim().slice(0, 8);
  const cleanBet = s => String(s).replace(/[#&=\n]/g, '').trim().slice(0, 14) || PRESETS[0];
  function fromHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    const names = (h.get('n') || '').split(',').map(clean).filter(Boolean).slice(0, MAX);
    if (names.length < 2) return null;
    return { names, bet: cleanBet(h.get('b') || ''), rule: h.get('r') === 'first' ? 'first' : 'last', seed: (+h.get('s') >>> 0) || 1 };
  }
  const link = c => location.origin + location.pathname + '#' + new URLSearchParams({ n: c.names.join(','), b: c.bet, r: c.rule, s: c.seed });
  // seed 하나로 정해지는 난수 (같은 seed → 같은 판)
  function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const nim = n => /님$/.test(n) ? n : n + '님';
  const newSeed = () => (Math.random() * 4294967295 >>> 0) || 1;

  let actx = null;
  function beep(f = 660, d = .08, v = .08, type = 'square') {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + .02);
    } catch {}
  }
  function toast(msg) { const t = el('div', { className: 'toast', textContent: msg, role: 'status' }); document.body.append(t); setTimeout(() => t.remove(), 1800); }

  // 캔버스: 논리 크기 W×H로 그리고 화면 폭에 맞춤
  function canvas(W, H) {
    const c = el('canvas', { width: W * 2, height: H * 2 }); c.style.aspectRatio = `${W}/${H}`;
    const g = c.getContext('2d'); g.scale(2, 2); g.textAlign = 'center'; g.textBaseline = 'middle';
    return { c, g };
  }
  const font = (size, w = 900) => `${w} ${size}px "Gothic A1", system-ui, sans-serif`;

  function start(game) {
    const app = document.getElementById('app');
    const saved = store.get() || {};
    const st = { names: Array.isArray(saved.names) ? saved.names.map(clean).filter(Boolean).slice(0, MAX) : [], bet: cleanBet(saved.bet || PRESETS[0]), rule: saved.rule === 'first' ? 'first' : 'last' };
    const top = () => el('div', { className: 'head' }, el('a', { className: 'back', href: '../../#bet', textContent: '← 내기 게임' }), el('span', { className: 'muted', textContent: '@dev.rupang' }));
    const title = () => el('h1', { textContent: `${game.emoji} ${game.title}` });
    const ruleText = c => game.rules ? (c.rule === 'first' ? '1등이 쏜다' : '꼴찌가 쏜다') : '당첨된 사람이 쏜다';

    function setup() {
      history.replaceState(null, '', location.pathname);
      app.replaceChildren(top(), title(), el('p', { className: 'muted', textContent: game.desc }));
      // 무슨 내기?
      let etc = !PRESETS.includes(st.bet); // ✏️ 기타 = 직접 쓰기
      const betIn = el('input', { type: 'text', value: etc ? st.bet : '', maxLength: 14, placeholder: '무슨 내기? 직접 쓰기 (예: 🍦 아이스크림)', ariaLabel: '무슨 내기인지 직접 쓰기' });
      const chips = el('div', { className: 'row' });
      const chip = (text, on, onclick) => el('button', { className: 'chip' + (on ? ' on' : ''), textContent: text, type: 'button', onclick });
      const drawChips = () => {
        chips.replaceChildren(...PRESETS.map(p => chip(p, !etc && p === st.bet, () => { etc = false; st.bet = p; drawChips(); })),
          chip('✏️ 기타', etc, () => { etc = true; drawChips(); betIn.focus(); }));
        betIn.hidden = !etc;
      };
      betIn.oninput = () => { st.bet = cleanBet(betIn.value); };
      drawChips();
      const betBox = el('div', { className: 'box' }, el('h2', { textContent: '무슨 내기?' }), chips, betIn);
      // 규칙 (달팽이처럼 순위가 있는 게임만)
      const ruleRow = el('div', { className: 'row' });
      const drawRule = () => ruleRow.replaceChildren(...[['last', '🐢 꼴찌가 쏜다'], ['first', '🏆 1등이 쏜다']].map(([r, t]) =>
        el('button', { className: 'chip' + (st.rule === r ? ' on' : ''), textContent: t, type: 'button', onclick() { st.rule = r; drawRule(); } })));
      drawRule();
      // 사람들
      const nameIn = el('input', { type: 'text', maxLength: 120, placeholder: '이름 쓰고 추가 (쉼표로 여러 명)', ariaLabel: '참가자 이름', enterKeyHint: 'done' });
      const list = el('div', { className: 'row' });
      const count = el('h2');
      const go = el('button', { className: 'btn', type: 'button' });
      const drawNames = () => {
        list.replaceChildren(...st.names.map((n, i) => {
          const c = el('span', { className: 'chip name' }, n, el('button', { type: 'button', textContent: '×', ariaLabel: n + ' 빼기', onclick() { st.names.splice(i, 1); drawNames(); } }));
          c.style.background = COLORS[i % COLORS.length]; c.style.color = '#10131c'; c.style.borderColor = 'transparent'; return c;
        }));
        count.textContent = `참가자 ${st.names.length}명`;
        go.disabled = st.names.length < 2; go.textContent = st.names.length < 2 ? '2명 이상 넣어 주세요' : `${game.emoji} 게임 들어가기 →`;
      };
      const add = () => {
        const parts = nameIn.value.split(',').map(clean).filter(Boolean); // 쉼표로 여러 명 한 번에 (이름 하나는 8자까지)
        for (const p of parts) if (st.names.length < MAX) st.names.push(p);
        if (parts.length && st.names.length >= MAX) toast('최대 12명까지예요');
        nameIn.value = ''; drawNames(); nameIn.focus();
      };
      nameIn.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); add(); } };
      const addBtn = el('button', { className: 'btn small', type: 'button', textContent: '추가', onclick: add });
      const nameBox = el('div', { className: 'box' }, count, el('div', { className: 'row' }, nameIn, addBtn), list);
      go.onclick = () => {
        if (st.names.length < 2) return;
        if (etc && !betIn.value.trim()) { toast('무슨 내기인지 적어 주세요'); return betIn.focus(); }
        if (etc) st.bet = cleanBet(betIn.value);
        store.set(st); play({ names: st.names.slice(), bet: st.bet, rule: game.rules ? st.rule : 'last', seed: newSeed() }); };
      drawNames();
      app.append(betBox);
      if (game.rules) app.append(el('div', { className: 'box' }, el('h2', { textContent: '누가 쏠까?' }), ruleRow));
      app.append(nameBox, go);
    }

    function shared(c) { // 공유 링크로 들어옴: 같은 판 다시 보기
      app.replaceChildren(top(), title(),
        el('div', { className: 'box' },
          el('h2', { textContent: '🔗 친구가 보낸 내기' }),
          el('p', { style: 'font-weight:900;font-size:20px', textContent: `${c.bet} · ${ruleText(c)}` }),
          el('p', { className: 'muted', textContent: c.names.join(', ') })),
        el('button', { className: 'btn', type: 'button', textContent: '▶ 그 판 그대로 보기', onclick: () => play(c) }),
        el('button', { className: 'btn sub', type: 'button', textContent: '✏️ 내가 새로 하기', onclick() { st.names = c.names.slice(); st.bet = c.bet; st.rule = c.rule; setup(); } }));
    }

    function play(c) {
      history.replaceState(null, '', link(c)); // 주소창 = 이 판의 공유 링크
      const { c: cv, g } = canvas(game.W, game.H);
      const startBtn = el('button', { className: 'btn', type: 'button', textContent: '▶ 시작!' });
      app.replaceChildren(top(), el('div', { className: 'head' }, el('span', { className: 'tag', textContent: c.bet }), el('span', { className: 'tag', textContent: ruleText(c) })), cv, startBtn);
      // 게임은 준비 화면만 그려 두고, 시작 버튼을 눌러야 움직임 (사다리는 그때까지 가로줄을 가림)
      const go = game.play(c, g, i => setTimeout(() => result(c, i), 600), { rng: rng(c.seed), color: i => COLORS[i % COLORS.length], beep, font, nim });
      startBtn.onclick = () => { startBtn.remove(); beep(520, .06, .05); go(); };
      startBtn.focus();
    }

    function result(c, i) {
      [880, 660, 990].forEach((f, k) => setTimeout(() => beep(f, .14, .07, 'triangle'), k * 120));
      const who = nim(c.names[i]), url = link(c); // "팀장님" 같은 이름에 님을 또 붙이지 않게
      const text = `${c.bet} 내기 결과: ${who}이 쏜다! 😂\n(${game.title}, 같은 판 다시 보기 👇)`;
      const box = el('div', { className: 'result', role: 'dialog', ariaModal: 'true', ariaLabel: '내기 결과' });
      const nameEl = el('div', { className: 'big', textContent: `${who}이` });
      nameEl.style.color = COLORS[i % COLORS.length];
      box.append(el('div', { className: 'card' },
        el('div', { className: 'who', textContent: `${c.bet} · ${ruleText(c)}` }),
        nameEl, el('div', { className: 'big', textContent: '쏜다! 💸' }),
        el('button', { className: 'btn', type: 'button', textContent: '📤 단톡방에 결과 보내기', async onclick() {
          try { if (navigator.share) return await navigator.share({ title: `${c.bet} 내기`, text, url }); } catch (e) { if (e && e.name === 'AbortError') return; }
          try { await navigator.clipboard.writeText(text + '\n' + url); toast('링크 복사했어요!'); } catch { prompt('이 링크를 복사하세요', url); }
        } }),
        el('button', { className: 'btn sub', type: 'button', textContent: '🔁 같은 사람들로 한 판 더', onclick() { box.remove(); play({ ...c, seed: newSeed() }); } }),
        el('button', { className: 'btn sub', type: 'button', textContent: '✏️ 사람·내기 바꾸기', onclick() { box.remove(); st.names = c.names.slice(); st.bet = c.bet; setup(); } })));
      document.body.append(box);
      box.querySelector('.btn').focus();
    }

    const c = fromHash();
    c ? shared(c) : setup();
  }

  return { start, rng, COLORS };
})();
