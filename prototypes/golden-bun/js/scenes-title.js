// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-25
// 장면: 시작 화면
'use strict';
let titleCrew = null; // 시작 화면에 서는 크루 한 명. 열 때마다 달라진다 (보이는 것에만 쓰는 값이라 게임 난수와 무관)
scenes.title = {
  keys: { Enter: 'start', KeyC: 'continue' },
  act(id) {
    if (id === 'start') {
      wipeSave(); reset();
      state.save = newSave((nameInput.value || '').trim().slice(0, 8));
      startIntro(); // 인트로 → 성도의 연습 제안 → (연습) → 파트너 선택 (js/scenes-tutor.js)
    } else if (id === 'practice') { // 연습 다시 하기: 저장은 그대로 두고 연습만 하고 돌아온다
      const s = loadSave(); if (!s) return;
      reset(); state.save.name = s.name; startTutor('replay');
    } else if (id === 'continue') {
      const s = loadSave(); if (!s) return;
      reset(); state.save = s; curSeason = seasonOf(s); scene = s.day > tune.weekDays ? 'results' : 'pick';
    }
  },
  update(dt) { state.t += dt; },
  draw() {
    const t = state.t, T = state.sceneT, has = !!loadSave();
    // 바탕: 브랜드색 한 가지 + 천천히 흐르는 옅은 띠
    clear(UI.brand); ctx.globalAlpha = 0.38; uiBands(0, 0, W, 800, UI.brandL, t); ctx.globalAlpha = 1;
    // 키 비주얼: 크루 한 명이 크게 서고, 아래를 크림색 판이 덮는다. 그림이 없으면 버니를 크게
    if (artKey('seongdo', 'smile')) {
      if (!titleCrew) { const pool = CREW_IDS.filter(id => artKey(id, 'smile')); titleCrew = pool[Math.floor(Date.now() / 1000) % pool.length]; }
      const F = ART.face && ART.face[titleCrew] && ART.face[titleCrew][artKey(titleCrew, 'smile')], S = tune.titleCrewSize;
      const p = easeOut((T - 0.12) / tune.titleCrewIn), sway = Math.sin(t * 1.3) * 0.004;
      ctx.globalAlpha = p; ctx.save(); ctx.translate(360, 830); ctx.scale(1, 1 + sway); ctx.translate(-360, -830);
      drawChar(titleCrew, 'smile', 360 - (F ? (F[0] - 0.5) * S : 0), 830 + (1 - p) * 40, S); // 얼굴이 화면 가운데에 오게
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      const p = easeOut((T - 0.12) / tune.titleCrewIn);
      ctx.globalAlpha = p; drawBunny(360, 588 + (1 - p) * 36 + Math.sin(t * 1.6) * 5, 4.4); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = UI.paper; ctx.beginPath(); ctx.roundRect(0, 760, W, H - 760 + 40, 40); ctx.fill();
    // 로고: 위에서 떨어져 앉는다. 외곽선 없이 아래 6px 단색 그림자 하나
    const lp = clamp(T / tune.titleLogoIn, 0, 1), ly = 150 - (1 - easeBack(lp)) * 150;
    ctx.globalAlpha = clamp(lp * 3, 0, 1);
    ctx.font = `150px "GB Title", ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = UI.navy; ctx.fillText('골든번', 360, ly + 6); ctx.fillStyle = UI.cherry; ctx.fillText('골든번', 360, ly);
    ctx.font = `40px "GB Title", ${FONT}`; ctx.fillStyle = UI.navy; ctx.fillText('GOLDEN BUN', 360, ly + 100);
    ctx.globalAlpha = 1;
    uiTag(360, 760, '오늘부터 출근합니다', UI.navy, '#ffffff', { align: 'center', size: 22, h: 46 });
    // 아래 판: 이름, 버튼, 안내. 불러오는 동안에는 막대만 보인다
    if (!boot.done) drawLoading(360, 950, 360);
    else {
      enter(stagger(0));
      text('이름', 360, 812, 22, UI.ink2, 'center');
      uiCard(190, 832, 340, 72, { r: 20, shadow: 0 }); // 이름 입력 칸의 자리: DOM 입력 칸이 정확히 이 위에 겹친다 (js/core.js 의 fit)
      enterEnd();
      enter(stagger(1)); uiBtn('start', 150, 928, 420, 100, '새 게임', 'accent', { size: 36 }); enterEnd();
      if (has) {
        enter(stagger(2));
        uiBtn('continue', 84, 1056, 330, 84, '이어하기', 'ghost');
        uiBtn('practice', 430, 1056, 206, 84, STORY.tutorial.ui.replay, 'ghost', { size: 22 });
        enterEnd();
      }
    }
    const gy = has || !boot.done ? 1184 : 1116;
    text('주문을 확인하고, 만들고, 손님을 터치해 제공하세요', 360, gy, 20, UI.ink2);
    text('PC: B 조립대 · Q~Y 재료 · A S D 구역 · F 콘 · H 도움 · Z C 잡담 · 1~4 손님', 360, gy + 30, 20, UI.ink2);
    text('v0.1.0 beta', 360, 1254, 20, UI.ink3);
  },
};
