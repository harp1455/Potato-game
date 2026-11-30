// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-25
// 장면: 이야기(대화) 화면
'use strict';
scenes.event = {
  keys: { Enter: 'next', Space: 'next', Digit1: 'c0', Digit2: 'c1', Digit3: 'c2' },
  act(id) { if (id === 'next') vnNext(); else vnChoose(Number(id[1])); },
  update(dt) {
    state.t += dt;
    const v = state.vn, n = v.nodes[v.i];
    v.age += dt;
    if (n && n.c) v.choiceT += dt;
    if (n && !n.c) {
      const before = Math.floor(v.chars);
      v.chars = Math.min(vnText(n).length, v.chars + tune.typeSpeed * dt);
      if (Math.floor(v.chars) > before && Math.floor(v.chars) % 3 === 0) sfx.blip(n.s);
    }
  },
  draw() {
    const v = state.vn, n = v.nodes[v.i], t = state.t;
    drawLoc(v.loc, t);
    const show = n && n.c ? v.last : n, who = v.shown, cg = v.id && ART.cg[v.id];
    if (cg) drawPortrait(v.owner || who || 'seongdo', v.face, 30, 150, 660, 440, v.id);
    else if (who) { // 캐릭터를 틀 없이 크게: 뒤에 그 크루의 색 원, 아래는 대사 창이 받친다
      const cr = STORY.crew[who], pop = 1 + 0.025 * (1 - easeOut(v.age / 0.25)) * (show && show.s ? 1 : 0);
      const k = ctx.getTransform().a;
      ctx.save(); ctx.translate(360, 900); ctx.scale(pop, pop); ctx.translate(-360, -900);
      ctx.shadowColor = 'rgba(12,20,34,0.45)'; ctx.shadowBlur = 34 * k; ctx.shadowOffsetY = 10 * k; // 배경에 그림자를 떨어뜨려 붙여 준다
      drawChar(who, v.face, 360, 900, 730, 1);
      ctx.restore();
      const tint = { alley: 'rgba(20,40,90,0.14)', hall: 'rgba(20,40,90,0.12)', eaves: 'rgba(20,50,100,0.16)', street: 'rgba(20,40,90,0.14)', bar: 'rgba(120,50,20,0.10)', cafe: 'rgba(255,170,80,0.07)', home: 'rgba(255,190,110,0.06)', freezer: 'rgba(120,200,255,0.10)' }[v.loc];
      if (tint) fillRect(0, 0, W, 900, tint); // 장면의 빛을 캐릭터에도 살짝 입힌다
    } else drawBunny(360, 500 + Math.sin(t * 2) * 6, 3);
    panel(24, 26, 290, 58, 20, C.white, C.white); text(v.place, 169, 56, 24, C.ink, 'center', true);
    if (v.owner) { const R = relOf(v.owner); panel(406, 26, 290, 58, 20, C.white, C.white); text(`${R.e} ${R.label}`, 551, 56, 24, C.ink, 'center', true); }
    panel(24, 884, 672, 300, 26, C.white, C.white);
    if (show) {
      const s = vnText(show), shown = n && n.c ? s : s.slice(0, Math.floor(v.chars));
      if (show.s) { const cr = STORY.crew[show.s]; panel(44, 856, 196, 58, 20, cr.color, cr.color, { shadow: 4 }); textO(cr.name, 142, 886, 30, C.white, C.ink, 6); }
      let left = shown.length; // 줄바꿈은 전체 문장으로 미리 정하고, 글자만 차례로 드러낸다
      wrap(s, 604, 28).forEach((l, i) => { if (left > 0) text(l.slice(0, left), 58, 962 + i * 44, 28, show.s ? C.ink : C.ink2, 'left'); left -= l.length + 1; });
      if (!(n && n.c) && v.chars >= s.length) { const by = 1150 + Math.sin(t * 6) * 4; poly([640, by - 8, 664, by - 8, 652, by + 8], C.cherry, C.ink, 3); }
    }
    if (n && n.c) {
      n.c.forEach((o, k) => {
        const p = easeBack((v.choiceT - k * 0.08) / 0.3), y = 870 - n.c.length * 104 + k * 104;
        if (v.choiceT < k * 0.08) return;
        ctx.save(); ctx.translate((1 - p) * 90, 0); ctx.globalAlpha = clamp(p, 0, 1);
        btn('c' + k, 24, y, 672, 92, C.white, C.white, () => {
          ell(72, y + 46, 24, 24, C.mint, C.ink, 4); textO(String(k + 1), 72, y + 47, 26, C.white, C.ink, 5);
          const lines = wrap(fill(optText(o)), 560, 24, true);
          lines.forEach((l, j) => text(l, 112, y + 46 + (j - (lines.length - 1) / 2) * 30, 24, C.ink, 'left', true));
        }, { r: 24 });
        ctx.restore();
      });
    } else { zone('next', 0, 0, W, H); panel(250, 1206, 220, 44, 22, C.ink, C.ink, { shadow: 0, lip: false }); text('터치해서 계속', 360, 1228, 20, C.white, 'center', true); }
  },
};
