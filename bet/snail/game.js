// 달팽이 레이스: 이름 단 달팽이들이 달린다. 💨 부스트·💤 졸음으로 역전. 꼴찌(또는 1등)가 쏜다
BET.start({
  emoji: '🐌', title: '달팽이 레이스', desc: '이름 단 달팽이 경주! 꼴찌가 쏠까, 1등이 쏠까?', rules: true, W: 360, H: 560,
  play(c, g, done, k) {
    const N = c.names.length, r = k.rng, W = 360, H = 560, S = 96, F = 326, top = 64;
    const lane = Math.min(56, (H - top - 40) / N), DT = 1 / 60;
    const sn = c.names.map(() => ({ x: S, v: 0, tv: 25, t: 0, boost: 0, nap: 0, done: false, rank: 0 }));
    let finished = 0, loser = -1, acc = 0, last = null, count = 1.8, started = false;
    function step() { // 고정 간격 시뮬레이션: 같은 seed면 화면 속도와 상관없이 같은 결과
      sn.forEach((s, i) => {
        if (s.done) return;
        s.t -= DT;
        if (s.t <= 0) { s.t = .4 + r() * .5; s.tv = 14 + r() * 30; const e = r(); if (e < .07) s.boost = .7; else if (e < .13) s.nap = .9; }
        if (s.nap > 0) { s.nap -= DT; s.v *= .9; }
        else { const tv = s.boost > 0 ? 80 : s.tv; s.boost -= DT; s.v += (tv - s.v) * Math.min(1, DT * 3); }
        s.x += s.v * DT;
        if (s.x >= F) { s.x = F; s.done = true; s.rank = ++finished; k.beep(500 + Math.max(0, 9 - s.rank) * 60, .08, .05);
          if (c.rule === 'first' && s.rank === 1) loser = i; }
      });
      if (c.rule === 'last' && finished === N - 1) loser = sn.findIndex(s => !s.done);
    }
    function draw() {
      g.fillStyle = '#111a2e'; g.fillRect(0, 0, W, H);
      g.textAlign = 'center';
      for (let i = 0; i < N; i++) { g.fillStyle = i % 2 ? '#16213a' : '#1b2743'; g.fillRect(0, top + i * lane, W, lane); }
      g.fillStyle = '#ffffff22'; g.fillRect(S - 2, top, 3, N * lane);
      for (let y = top, j = 0; y < top + N * lane; y += 8, j++) { g.fillStyle = j % 2 ? '#fff' : '#111'; g.fillRect(F + 14, y, 6, 8); g.fillStyle = j % 2 ? '#111' : '#fff'; g.fillRect(F + 20, y, 6, 8); }
      g.font = k.font(13); g.fillStyle = '#ffd166'; g.fillText('🏁 결승', F + 4, top - 18); g.fillStyle = '#9aa6c4'; g.fillText('출발', S, top - 18);
      const fs = Math.max(11, Math.min(15, lane * .34));
      sn.forEach((s, i) => {
        const y = top + (i + .5) * lane;
        g.textAlign = 'left'; g.font = k.font(fs); g.fillStyle = k.color(i); g.fillText(c.names[i].slice(0, 5), 8, y);
        g.textAlign = 'center';
        g.fillStyle = k.color(i); g.beginPath(); g.arc(s.x - 4, y + 2, Math.min(11, lane * .3), 0, 7); g.fill();
        g.font = `${Math.min(26, lane * .62)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`; g.save(); g.translate(s.x, y); g.scale(-1, 1); g.fillText('🐌', 0, 0); g.restore();
        g.font = `${Math.min(16, lane * .4)}px system-ui, sans-serif`;
        if (!s.done && s.boost > 0) g.fillText('💨', s.x - 26, y);
        if (!s.done && s.nap > 0) g.fillText('💤', s.x + 4, y - lane * .38);
        if (s.done) { g.font = k.font(Math.min(14, lane * .36)); g.fillStyle = '#fff'; g.fillText(s.rank + '등', F - 30, y); }
        if (i === loser) { g.strokeStyle = '#ff6b6b'; g.lineWidth = 3; g.strokeRect(2, top + i * lane + 2, W - 4, lane - 4); }
      });
      g.font = k.font(15); g.fillStyle = '#9aa6c4';
      const msg = !started ? '시작을 누르면 출발해요' : count > 0 ? '' : loser >= 0 ? `💸 ${k.nim(c.names[loser])} 당첨!` : c.rule === 'last' ? '꼴찌가 쏜다… 끝까지 봐요!' : '1등이 쏜다! 천천히 가요…';
      g.fillText(msg, W / 2, H - 18);
      if (started && count > 0) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = k.font(72); g.fillText(String(Math.ceil(count / .6)), W / 2, H / 2); }
    }
    let shownCount = 4;
    function frame(now) {
      const dt = last === null ? 0 : Math.min(.1, (now - last) / 1000); last = now;
      if (count > 0) {
        count -= dt; const n = Math.ceil(count / .6);
        if (n !== shownCount && n > 0) { shownCount = n; k.beep(440, .12, .07); }
        if (count <= 0) k.beep(880, .25, .08);
      } else {
        acc += dt;
        while (acc >= DT && loser < 0) { step(); acc -= DT; }
      }
      draw();
      if (loser >= 0) { k.beep(196, .35, .09, 'sawtooth'); return done(loser); }
      requestAnimationFrame(frame);
    }
    draw();
    return () => { started = true; requestAnimationFrame(frame); };
  },
});
