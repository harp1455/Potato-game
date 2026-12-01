// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-25
// 장면: 시작 화면
'use strict';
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
    const t = state.t;
    sunburst(360, 330, t, C.sun, '#ffc21f');
    checker(0, 1100, W, H, 60, C.mint, '#3fd6bb'); fillRect(0, 1094, W, 8, C.ink);
    drawBunny(360, 236 + Math.sin(t * 2.4) * 10, 3, Math.sin(t * 1.2) * 0.05);
    ctx.font = `176px "GB Title", ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; // 제목만 제목용 폰트
    ctx.strokeStyle = C.ink; ctx.lineWidth = 18; ctx.fillStyle = C.ink; ctx.strokeText('골든번', 360, 482); ctx.fillText('골든번', 360, 482); // 그림자
    ctx.strokeText('골든번', 360, 470); ctx.fillStyle = C.cherry; ctx.fillText('골든번', 360, 470);
    ctx.font = `44px "GB Title", ${FONT}`; ctx.strokeStyle = C.ink; ctx.lineWidth = 10; ctx.strokeText('GOLDEN BUN', 360, 600); ctx.fillStyle = C.white; ctx.fillText('GOLDEN BUN', 360, 600);
    text('오늘부터 출근합니다', 360, 656, 24, C.ink, 'center', true);
    text('이름', 360, 716, 24, C.ink, 'center', true);
    labelBtn('start', 150, 850, 420, 104, '새 게임', C.cherry, C.cherryD, 40);
    if (loadSave()) {
      labelBtn('continue', 150, 980, 420, 90, '이어하기', C.white, C.steel, 32, false);
      labelBtn('practice', 506, 20, 198, 56, STORY.tutorial.ui.replay, C.white, C.steel, 22, false);
    }
    text('주문을 확인하고, 만들고, 손님을 터치해 제공하세요', 360, 1150, 22, C.ink, 'center', true);
    text('근무 실패는 없어요. 하루가 끝나면 평가만 남습니다', 360, 1190, 22, C.ink);
    text('PC: B 조립대 · Q~Y 재료 · A S D 구역 · F 콘 · H 도움 · Z C 잡담 · 1~4 손님', 360, 1236, 20, C.ink);
  },
};
