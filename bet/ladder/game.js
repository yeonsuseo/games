// 사다리 타기: 💸 칸 하나가 숨어 있고, 한 명씩 사다리를 타고 내려가다 💸에 닿은 사람이 쏜다
BET.start({
  emoji: '🪜', title: '사다리 타기', desc: '이름 넣고 사다리 타기! 숨은 💸 칸에 걸린 사람이 쏜다', rules: false, W: 360, H: 600,
  play(c, g, done, k) {
    const N = c.names.length, r = k.rng, W = 360, top = 78, bot = 500, mx = N > 8 ? 22 : 34;
    const X = i => mx + i * (W - 2 * mx) / (N - 1);
    const LV = 12, step = (bot - top) / LV, rungs = [];
    for (let lv = 0; lv < LV; lv++) {
      let prev = false; // 같은 높이에서 이어진 가로줄 금지
      for (let gp = 0; gp < N - 1; gp++) {
        if (!prev && r() < .42) { rungs.push({ gp, y: top + (lv + .5) * step + (r() - .5) * step * .5 }); prev = true; } else prev = false;
      }
    }
    for (let gp = 0; gp < N - 1; gp++) if (!rungs.some(q => q.gp === gp)) // 가로줄 없는 칸이 없게
      for (let lv = 0; lv < LV; lv++) { const y = top + (lv + .5) * step; if (!rungs.some(q => Math.abs(q.gp - gp) === 1 && Math.abs(q.y - y) < step * .5)) { rungs.push({ gp, y }); break; } }
    rungs.sort((a, b) => a.y - b.y);
    const prize = Math.floor(r() * N);
    const paths = c.names.map((_, i) => {
      let col = i; const pts = [[X(col), top - 8]];
      for (const q of rungs) {
        if (q.gp === col) { pts.push([X(col), q.y], [X(col + 1), q.y]); col++; }
        else if (q.gp === col - 1) { pts.push([X(col), q.y], [X(col - 1), q.y]); col--; }
      }
      pts.push([X(col), bot + 8]);
      return { pts, end: col };
    });
    const loser = paths.findIndex(p => p.end === prize);
    const seg = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    const partial = (p, d) => {
      const out = [p[0]];
      for (let j = 1; j < p.length; j++) {
        const s = seg(p[j - 1], p[j]);
        if (d >= s) { out.push(p[j]); d -= s; } else { const t = d / s; out.push([p[j - 1][0] + (p[j][0] - p[j - 1][0]) * t, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * t]); break; }
      }
      return out;
    };
    const total = p => p.reduce((s, q, j) => j ? s + seg(p[j - 1], q) : 0, 0);
    const short = n => n.slice(0, N > 8 ? 2 : N > 5 ? 3 : 5), fs = N > 8 ? 11 : N > 5 ? 13 : 15;
    const shown = {}; // 공개된 아래 칸: 칸 번호 → 사람
    let cur = 0, prog = -400, last = 0, fin = false, hidden = true;

    function line(pts, color, w) { g.strokeStyle = color; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach((q, j) => j ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); }
    function draw() {
      g.fillStyle = '#111a2e'; g.fillRect(0, 0, W, 600);
      for (let i = 0; i < N; i++) line([[X(i), top - 8], [X(i), bot + 8]], '#3b4a6e', 3);
      if (!hidden) for (const q of rungs) line([[X(q.gp), q.y], [X(q.gp + 1), q.y]], '#3b4a6e', 3);
      for (let i = 0; i < cur; i++) line(paths[i].pts, k.color(i), 5);
      if (!fin && prog > 0) line(partial(paths[cur].pts, prog), k.color(cur), 6);
      if (fin) line(paths[loser].pts, k.color(loser), 7);
      c.names.forEach((n, i) => { // 위: 이름
        const w = Math.min(64, (W - 2 * mx) / Math.max(1, N - 1) - 3);
        g.fillStyle = k.color(i); g.beginPath(); g.roundRect(X(i) - w / 2, top - 46, w, 30, 9); g.fill();
        g.fillStyle = '#10131c'; g.font = k.font(fs); g.fillText(short(n), X(i), top - 31);
        if (i === cur && !fin && !hidden) { g.fillStyle = '#fff'; g.font = k.font(14); g.fillText('▼', X(i), top - 58); }
      });
      for (let col = 0; col < N; col++) { // 아래: 숨은 칸
        const who = shown[col], w = Math.min(64, (W - 2 * mx) / Math.max(1, N - 1) - 3), y = bot + 14;
        const hit = who !== undefined && col === prize;
        g.fillStyle = who === undefined ? '#24314f' : hit ? '#ff6b6b' : '#2b8a3e';
        g.beginPath(); g.roundRect(X(col) - w / 2, y, w, 34, 9); g.fill();
        g.fillStyle = '#fff'; g.font = k.font(who === undefined ? 16 : N > 8 ? 13 : 15);
        g.fillText(who === undefined ? '?' : hit ? '💸' : '통과', X(col), y + 17);
      }
      g.fillStyle = '#9aa6c4'; g.font = k.font(13, 700);
      g.fillText(hidden ? '시작을 누르면 사다리가 나타나요' : fin ? `💸 ${k.nim(c.names[loser])} 당첨!` : `${k.nim(c.names[cur])} 내려가는 중…`, W / 2, 584);
    }
    function frame(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      prog += dt * 520;
      const p = paths[cur];
      if (prog >= total(p.pts)) {
        shown[p.end] = cur;
        if (cur === loser) { fin = true; k.beep(196, .35, .09, 'sawtooth'); draw(); return done(loser); }
        k.beep(784, .1, .06); cur++; prog = -250;
      }
      draw(); requestAnimationFrame(frame);
    }
    draw();
    return () => { hidden = false; last = performance.now(); draw(); requestAnimationFrame(frame); };
  },
});
