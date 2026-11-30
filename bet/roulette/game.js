// 돌림판: 이름 칸으로 나뉜 판이 돌다가 위쪽 화살표에 멈춘 사람이 쏜다
BET.start({
  emoji: '🎡', title: '돌림판', desc: '이름 넣고 빙글빙글! 화살표에 멈춘 사람이 쏜다', rules: false, W: 360, H: 470,
  play(c, g, done, k) {
    const N = c.names.length, r = k.rng, cx = 180, cy = 250, R = 165, seg = 2 * Math.PI / N, TAU = 2 * Math.PI;
    const target = Math.floor(r() * N), f = .2 + r() * .6;
    const norm = a => ((a % TAU) + TAU) % TAU;
    // 화살표(위, -90°)가 target 칸의 f 지점에 오도록 회전량 결정 + 7~8바퀴
    const final = norm(-Math.PI / 2 - (target + f) * seg) + TAU * (7 + Math.floor(r() * 2));
    const DUR = 5.6, fs = N > 8 ? 13 : N > 5 ? 15 : 18;
    const under = rot => Math.floor(norm(-Math.PI / 2 - rot) / seg) % N;
    let t0 = null, lastIdx = -1, fin = false;
    function draw(rot) {
      g.fillStyle = '#111a2e'; g.fillRect(0, 0, 360, 470);
      g.fillStyle = 'rgba(255,209,102,.12)'; g.beginPath(); g.arc(cx, cy, R + 14, 0, TAU); g.fill();
      for (let i = 0; i < N; i++) {
        g.fillStyle = k.color(i); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, rot + i * seg, rot + (i + 1) * seg); g.closePath(); g.fill();
        g.strokeStyle = '#111a2e'; g.lineWidth = 2; g.stroke();
        const a = rot + (i + .5) * seg, flip = Math.cos(a) < 0; // 왼쪽 절반은 글자가 뒤집히지 않게 반대로
        g.save(); g.translate(cx, cy); g.rotate(flip ? a + Math.PI : a);
        g.fillStyle = '#10131c'; g.font = k.font(fs); g.textAlign = flip ? 'left' : 'right'; g.fillText(c.names[i].slice(0, 6), flip ? -(R - 14) : R - 14, 0); g.restore();
      }
      if (fin) { // 당첨 칸 테두리
        g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R - 2, rot + target * seg, rot + (target + 1) * seg); g.closePath(); g.stroke();
      }
      g.fillStyle = '#18223a'; g.beginPath(); g.arc(cx, cy, 34, 0, TAU); g.fill();
      g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.stroke();
      g.font = k.font(26); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('💸', cx, cy + 1);
      g.fillStyle = '#ffd166'; g.beginPath(); g.moveTo(cx - 16, cy - R - 22); g.lineTo(cx + 16, cy - R - 22); g.lineTo(cx, cy - R + 8); g.closePath(); g.fill();
      g.strokeStyle = '#111a2e'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#9aa6c4'; g.font = k.font(14, 700);
      g.fillText(fin ? `💸 ${k.nim(c.names[target])} 당첨!` : t0 === null ? '시작을 누르면 돌아가요' : `${c.names[under(rot)]}…?`, cx, 452);
    }
    function frame(now) {
      if (t0 === null) t0 = now + 500; // 잠깐 멈췄다가 출발
      const t = Math.max(0, Math.min(1, (now - t0) / 1000 / DUR)), rot = final * (1 - Math.pow(1 - t, 3.2));
      const idx = under(rot);
      if (idx !== lastIdx && t > 0) { k.beep(1200, .025, .035); lastIdx = idx; }
      if (t >= 1) { fin = true; draw(final); k.beep(196, .35, .09, 'sawtooth'); return done(target); }
      draw(rot); requestAnimationFrame(frame);
    }
    draw(0);
    return () => requestAnimationFrame(frame);
  },
});
