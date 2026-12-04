// PROTOTYPE - NOT FOR PRODUCTION
// Question: 파트너 크루와 함께 피크타임을 넘기는 영업 루프가 3일 동안 재미있는가?
// Date: 2026-11-25
// 하루 영업의 규칙
'use strict';
// ---- 하루 ---------------------------------------------------------------------------------
const ITEM_NAMES = { burger: '골든번버거', burger_np: '골든번(피클 빼기)', double: '더블치즈번', fries: '감자튀김', drink: '음료', cone: '아이스크림 콘' };
const ITEMS = ['burger', 'burger_np', 'double', 'season', 'fries', 'drink', 'cone'];
const BURGERS = ['burger', 'burger_np', 'double', 'season'];
function itemName(id) { return id === 'season' ? (curSeason ? curSeason.name : '시즌 메뉴') : ITEM_NAMES[id]; }
function recOf(id) { return id === 'season' ? (curSeason ? curSeason.recipe : []) : STORY.recipes[id]; }
function ingName(id) { return id === 'special' ? (curSeason ? curSeason.specialName : '시즌 재료') : STORY.ingredients[id]; }
const JOB_NAMES = { patty: '패티', fries: '감자튀김', drink: '음료', cone: '콘' };
function priceOf(id) { return id === 'burger_np' ? tune.priceBurger : id === 'season' ? tune.priceSeason : tune['price' + id[0].toUpperCase() + id.slice(1)]; }
function itemOpen(id) { return id === 'season' ? isOpen('season') : id === 'cone' ? isOpen('cone') : id === 'double' ? isOpen('double') : id === 'burger_np' ? isOpen('custom') : true; }
function startDay(partner) {
  const sv = state.save, perks = STORY.crew[partner].perks || {};
  const zero = () => Object.fromEntries(ITEMS.map(k => [k, 0]));
  curSeason = seasonOf(sv);
  state.d = {
    partner, perks, rider: riderOf(sv), riderPts: 0, chat: null, chatDone: false, time: 0, len: tune.dayLen + tune.dayLenGrow * (sv.day - 1), peakLen: tune.peakLen + tune.peakLenGrow * (sv.day - 1),
    orders: [null, null, null, null], ghosts: [], spawnT: 1.5, spawned: 0, served: 0, lost: 0, qsum: 0, n: 0, wastes: 0,
    sold: zero(), income: 0, tips: 0, discount: 0, fee: 0, bonus: 0, shown: 0,
    shelf: zero(), pop: {}, patty: tune.pattyStart, stack: [],
    grill: 0, fry: { s: 'idle', t: 0 }, drink: 0, cone: { tier: 0, phase: rng(), tiers: [], res: null, resT: 0 },
    popup: null, popT: 0, peek: 0, ptask: null, bubble: { text: STORY.crew[partner].work.start, t: 4, age: 0 }, toast: { text: '', t: 0, kind: 'info', age: 0 },
    wasPeak: false, banner: 0, tutorial: totalDay(sv) === 1 && !sv.flags.tut_played, shake: 0, help: 0, helpTold: false, helped: 0, perfects: 0, reply: null,
    slow: (sv.stamina <= tune.staminaLow ? tune.tiredSlow : 1) * (perks.stationMul || 1),
  };
}
function inPeak(d) {
  const t = d.time;
  return (t >= tune.peak1Start && t < tune.peak1Start + d.peakLen) || (t >= tune.peak2Start && t < tune.peak2Start + d.peakLen);
}
function runs(d, what) { return (d.perks.runs || []).includes(what); } // 파트너가 맡은 일인가
function say(d, key) { d.bubble = { text: STORY.crew[d.partner].work[key], t: 4, age: 0 }; }
function note(d, s, kind = 'info') { d.toast = { text: s, t: 2.4, kind, age: 0 }; }
function rating(d) { return d.n ? clamp(100 * d.qsum / d.n - tune.wastePenalty * d.wastes + tune.perfectPts * d.perfects, 0, 100) : 100; } // 완벽한 감자튀김과 콘은 가산점
function waste(d, why) {
  if (d.practice) { d.shake = 0.3; note(d, STORY.tutorial.ui.waste); sfx.tap(); return; } // 연습: 폐기도 감점도 없다
  d.wastes++; d.shake = 0.3; note(d, why, 'bad'); sfx.bad();
}
function demand(d, id) { return d.orders.reduce((a, o) => a + (o ? o.items.filter(it => it.id === id && !it.done).length : 0), 0); }
function ready(d, o) { // 남은 메뉴가 전부 선반에 있는가
  const need = {};
  for (const it of o.items) if (!it.done) need[it.id] = (need[it.id] || 0) + 1;
  return Object.keys(need).every(id => d.shelf[id] >= need[id]);
}
function addShelf(d, id, n = 1) { d.shelf[id] += n; d.pop[id] = 0.3; }
function genOrder(d) {
  const sv = state.save; let items, delivery = false;
  const teach = d.tutorial && d.spawned < tune.tutorialOrders;
  if (teach && d.spawned === 0) items = ['burger'];
  else if (teach && d.spawned === 1) items = ['burger', 'fries', 'drink'];
  else {
    const pool = [[['burger'], tune.wBurger], [['burger', 'fries', 'drink'], tune.wSet], [['fries'], tune.wFries]];
    if (isOpen('cone')) pool.push([['cone'], tune.wCone], [['burger', 'cone'], tune.wBurgerCone]);
    if (isOpen('double')) pool.push([['double'], tune.wDouble], [['double', 'fries', 'drink'], tune.wDoubleSet]);
    if (isOpen('season')) pool.push([['season'], tune.wSeason], [['season', 'fries', 'drink'], tune.wSeasonSet]);
    const total = pool.reduce((a, p) => a + p[1], 0);
    const pick = () => { let r = rng() * total; for (const p of pool) { r -= p[1]; if (r < 0) return p[0]; } return pool[0][0]; };
    if (isOpen('delivery') && rng() < tune.deliveryRate) { delivery = true; items = pick().concat(pick()).slice(0, 4); }
    else items = pick().slice();
    if (isOpen('custom')) items = items.map(id => (id === 'burger' && rng() < tune.customChance ? 'burger_np' : id));
  }
  let kind = 'normal', bit = null;
  if (!delivery && items.length === 1 && items[0] === 'cone' && rng() < tune.gagChance) kind = 'choco';
  else if (!delivery && !teach && rng() < tune.bitChance) { kind = 'bit'; bit = STORY.bits[Math.floor(rng() * STORY.bits.length)]; } // 손님의 한마디
  let pat = (inPeak(d) ? tune.patiencePeak : tune.patienceCalm) - tune.patienceDayDrop * (sv.day - 1) - tune.patienceWeekDrop * (sv.week - 1);
  pat = Math.max(tune.patienceMin, pat) * (d.perks.patienceMul || 1);
  if (delivery) pat *= tune.deliveryPatience * (d.rider === 'taebeom' ? tune.riderPatienceMul : 1);
  if (teach) pat *= 2;
  return { items: items.map(id => ({ id, done: false })), kind, delivery, pat, patMax: pat, look: Math.floor(rng() * 10), born: d.time, enter: 0, auto: 0, bit, say: null };
}
function spawn(d) {
  const i = d.orders.indexOf(null);
  if (i < 0) return false;
  const o = genOrder(d); d.orders[i] = o; d.spawned++;
  if (o.kind === 'choco') { o.say = { text: STORY.customerLines.choco, t: 4 }; d.reply = { t: 1.3, text: STORY.crew[d.partner].work.choco }; }
  if (o.kind === 'bit') { o.say = { text: o.bit.say, t: 4.5 }; d.reply = { t: 1.5, text: o.bit.re[d.partner] }; }
  if (o.delivery) { const rc = STORY.crew[d.rider]; note(d, `${rc.name}: ${rc.call[Math.floor(rng() * rc.call.length)]}`, 'good'); }
  if (d.tutorial && d.spawned === 2) { if (!runs(d, 'drink')) d.ptask = { id: 'drink', t: 1.5, max: 1.5 }; say(d, 'assist'); } // 첫날 세트의 음료는 파트너가 내 준다
  return true;
}
function serve(d, i, byPartner) {
  const o = d.orders[i]; if (!o) return;
  let gave = false;
  for (const it of o.items) if (!it.done && d.shelf[it.id] > 0) { d.shelf[it.id]--; it.done = true; gave = true; }
  if (!gave) { note(d, '준비된 메뉴가 없어요'); return; }
  sfx.tap();
  if (!o.items.every(it => it.done)) return;
  const ids = o.items.map(it => it.id), x = 96 + i * 176;
  let pay = ids.reduce((a, id) => a + priceOf(id), 0);
  const sets = Math.min(ids.filter(id => BURGERS.includes(id)).length, ids.filter(id => id === 'fries').length, ids.filter(id => id === 'drink').length);
  pay -= sets * tune.setDiscount; d.discount += sets * tune.setDiscount;
  ids.forEach(id => d.sold[id]++);
  if (d.perks.payMul) { const b = Math.round(pay * (d.perks.payMul - 1) / 100) * 100; d.bonus += b; pay += b; }
  if (o.delivery) { const f = Math.round(tune.deliveryFee * (d.rider === 'daeheon' ? tune.riderPayMul : 1) / 100) * 100; d.fee += f; pay += f; d.riderPts++; }
  const fast = o.pat / o.patMax >= tune.fastFrac;
  d.income += pay; d.qsum += fast ? 1 : tune.slowQuality; d.n++; d.served++;
  floatText('+' + won(pay), x, 420, C.sun); burst('coin', x, 440, 6);
  if (fast) {
    const tip = tune.tipFast * (d.perks.tipMul || 1); d.tips += tip;
    floatText('팁 +' + won(tip), x, 376, C.mint); burst('star', x, 400, 3);
    if (rng() < 0.25 || byPartner) say(d, 'good');
  }
  const word = !o.delivery && rng() < tune.thanksChance ? (fast ? STORY.thanks : STORY.grumble)[Math.floor(rng() * (fast ? STORY.thanks : STORY.grumble).length)] : null;
  d.ghosts.push({ look: o.look, delivery: o.delivery, x, t: 0, word });
  d.orders[i] = null; sfx.serve(); events.push('serve');
}
function tapIngredient(d, what) {
  const st = d.stack;
  if (what === 'trash') { if (st.length) { d.stack = []; note(d, '만들던 버거를 버렸어요'); sfx.tap(); } return; }
  if (what === 'bun') {
    if (!st.length) { st.push({ id: 'bun', age: 0 }); sfx.drop(0); return; }
    const key = st.map(s => s.id).concat('bun').join(',');
    const made = BURGERS.find(id => itemOpen(id) && recOf(id).join(',') === key);
    if (made) { addShelf(d, made); sfx.ready(); burst('star', 174, 930, 6); note(d, itemName(made) + ' 완성!', 'good'); }
    else waste(d, '레시피와 달라요. 폐기했어요');
    d.stack = []; return;
  }
  if (!st.length) { note(d, '먼저 번을 깔아 주세요'); return; }
  if (st.length >= tune.stackMax) { note(d, '더 못 쌓아요. 번으로 덮어 주세요'); return; }
  if (what === 'patty') {
    if (d.patty <= 0) { note(d, runs(d, 'patty') ? '패티 굽는 중이에요. 조금만요!' : '패티가 없어요. 그릴에서 구워 주세요', 'bad'); return; }
    d.patty--;
  } else if (what === 'special' && !curSeason) { note(d, `시즌 재료는 ${tune.seasonWeek}주차에 열려요`); return;
  } else if ((what === 'cheese' || what === 'ketchup') && !isOpen('double')) { note(d, `${STORY.ingredients[what]}: ${tune.dayDouble}일차에 열려요`); return; }
  st.push({ id: what, age: 0 }); sfx.drop(st.length);
}
function tapStation(d, what) {
  const who = STORY.crew[d.partner].name;
  if (what === 'grill') {
    if (runs(d, 'patty')) return note(d, `그릴은 ${who} 담당이에요`);
    if (d.grill > 0) return;
    if (d.patty > tune.pattyMax - tune.grillBatch) return note(d, '패티는 충분해요');
    d.grill = tune.grillTime * d.slow; sfx.tap();
  } else if (what === 'fry') {
    if (runs(d, 'fries')) return note(d, `프라이어는 ${who} 담당이에요`);
    const f = d.fry;
    if (f.s === 'idle') { if (d.shelf.fries >= tune.friesMax) return note(d, '감자튀김은 충분해요'); f.s = 'cook'; f.t = tune.fryTime * d.slow; sfx.tap(); }
    else if (f.s === 'cook') note(d, '아직 덜 익었어요');
    else if (f.s === 'done') {
      addShelf(d, 'fries', Math.min(tune.fryBatch, tune.friesMax - d.shelf.fries)); f.s = 'idle';
      if (tune.fryBurn - f.t <= tune.fryPerfect) { d.perfects++; d.tips += tune.tipFries; note(d, `완벽한 타이밍! 가산점 +${tune.perfectPts} · 팁 +${won(tune.tipFries)}`, 'good'); sfx.serve(); burst('star', 130, 1130, 8); }
      else sfx.ready();
    }
    else { f.s = 'idle'; sfx.tap(); }
  } else if (what === 'drink') {
    if (runs(d, 'drink')) return note(d, `음료는 ${who} 담당이에요`);
    if (d.drink > 0) return;
    if (d.shelf.drink >= tune.drinkMax) return note(d, '음료는 충분해요');
    d.drink = tune.drinkTime * d.slow; sfx.tap();
  }
}
function openPopup(d, which) {
  if (which === 'cone') {
    if (!isOpen('cone')) return note(d, `콘 기계는 ${tune.dayCone}일차에 열려요`);
    if (runs(d, 'cone')) return note(d, `콘은 ${STORY.crew[d.partner].name} 담당이에요`);
  }
  if (d.popup === which) { d.popup = null; return; }
  d.popup = which; d.popT = 0; sfx.tap();
}
function coneSpeed(d) {
  const sv = state.save;
  return Math.min(tune.coneSpeedCap, tune.coneSpeed * (1 + tune.coneTierUp * d.cone.tier) * (1 + tune.coneWeekUp * (sv.week - 1)));
}
function conePos(d) { const u = ((d.cone.phase % 1) + 1) % 1; return (u < 0.5 ? -1 + 4 * u : 3 - 4 * u) * tune.coneAmp; }
function coneDrop(d) { // 노즐 위치에서 한 단 떨어뜨린다
  const c = d.cone;
  if (c.res) return;
  if (c.tier === 0 && d.shelf.cone >= tune.coneMax) return note(d, '콘은 충분해요. 먼저 내보내 주세요');
  const off = conePos(d);
  if (Math.abs(off) > tune.coneOk) {
    c.tiers.push({ off, age: 0, fail: true }); c.res = 'fail'; c.resT = 0.9; waste(d, '아이스크림이 떨어졌어요. 폐기!');
    return;
  }
  c.tiers.push({ off, age: 0 }); c.tier++; sfx.drop(c.tier * 2);
  if (c.tier === 3) {
    const perfect = c.tiers.every(t => Math.abs(t.off) <= tune.conePerfect);
    c.res = perfect ? 'perfect' : 'ok'; c.resT = 0.8; addShelf(d, 'cone');
    if (perfect) { d.perfects++; d.tips += tune.tipCone; note(d, `완벽한 콘! 가산점 +${tune.perfectPts} · 팁 +${won(tune.tipCone)}`, 'good'); sfx.serve(); burst('star', 360, 1060, 8); }
    else { note(d, '콘 완성!', 'good'); sfx.ready(); }
  }
}
function partnerWork(d, dt) { // 파트너가 맡은 구역을 알아서 채운다
  if (d.ptask) {
    d.ptask.t -= dt;
    if (d.ptask.t <= 0) {
      const id = d.ptask.id;
      if (id === 'patty') d.patty = Math.min(tune.pattyMax, d.patty + tune.grillBatch);
      else if (id === 'fries') addShelf(d, 'fries', Math.min(tune.fryBatch, tune.friesMax - d.shelf.fries));
      else addShelf(d, id);
      d.ptask = null;
    }
    return;
  }
  let id = null;
  if (runs(d, 'patty') && d.patty < 3) id = 'patty';
  else if (runs(d, 'fries') && d.shelf.fries < Math.max(1, demand(d, 'fries'))) id = 'fries';
  else if (runs(d, 'drink') && d.shelf.drink < Math.min(tune.drinkMax, Math.max(1, demand(d, 'drink')))) id = 'drink';
  else if (runs(d, 'cone') && isOpen('cone') && d.shelf.cone < Math.min(tune.coneMax, Math.max(1, demand(d, 'cone')))) id = 'cone';
  if (id) d.ptask = { id, t: tune.partnerTask, max: tune.partnerTask };
}
function doHelp(d, auto) { // 파트너가 가장 급한 주문의 메뉴를 만들어 준다
  const cr = STORY.crew[d.partner];
  if (d.help < 1) { if (!auto) note(d, '게이지가 차면 파트너가 도와줘요'); return; }
  let bi = -1, bf = 2;
  d.orders.forEach((o, i) => { if (o && !ready(d, o) && o.pat / o.patMax < bf) { bf = o.pat / o.patMax; bi = i; } });
  if (bi < 0) { if (!auto) note(d, '지금은 도울 주문이 없어요'); return; }
  const o = d.orders[bi], lim = tune.helpItems + (relIdx(state.save.aff[d.partner]) >= 2 ? 1 : 0), have = { ...d.shelf };
  let n = 0;
  for (const it of o.items) {
    if (it.done) continue;
    if (have[it.id] > 0) { have[it.id]--; continue; }
    if (n >= lim) break;
    addShelf(d, it.id); n++;
  }
  o.pat = Math.min(o.patMax, o.pat + tune.helpPatience);
  d.help = 0; d.helped++; say(d, 'help'); sfx.serve(); events.push('help');
  note(d, `${cr.name}의 도움! 메뉴 ${n}개가 준비됐어요`, 'good');
  burst('star', 62, 696, 8); burst('heart', 96 + bi * 176, 330, 4, { g: -120, up: 120 });
}
function hintFor(d) { // 첫날 첫 주문들: 다음에 누를 곳
  if (!d.tutorial || d.n >= tune.tutorialOrders) return null;
  let oi = -1;
  d.orders.forEach((o, i) => { if (o && (oi < 0 || o.born < d.orders[oi].born)) oi = i; });
  if (oi < 0) return null;
  const o = d.orders[oi];
  for (const it of o.items) if (!it.done && d.shelf[it.id] > 0) return 'slot' + oi;
  for (const it of o.items) {
    if (it.done) continue;
    if (it.id === 'burger') {
      if (d.popup !== 'burger') return 'open_burger';
      const rec = STORY.recipes.burger, k = d.stack.length;
      if (d.stack.some((s, j) => s.id !== rec[j])) return 'trash';
      if (rec[k] === 'patty' && d.patty <= 0) return runs(d, 'patty') ? null : 'grill';
      return 'ing_' + rec[k];
    }
    if (it.id === 'fries' && !runs(d, 'fries') && d.fry.s !== 'cook') return 'fry';
    if (it.id === 'drink' && !runs(d, 'drink') && d.drink <= 0 && !d.ptask) return 'drink';
  }
  return null;
}
function updateDay(d, dt) {
  const sv = state.save;
  if (!d.practice) d.time += dt; // 연습(성도의 연습 교실, js/scenes-tutor.js): 하루 시간이 흐르지 않아 피크도 마감도 없다
  state.t += dt;
  const peak = inPeak(d);
  if (peak && !d.wasPeak) { say(d, 'peak'); sfx.peak(); d.banner = 1.6; events.push('peak'); }
  if (!peak && d.wasPeak) say(d, 'calm');
  d.wasPeak = peak;
  // 손님
  if (d.time < d.len && !d.practice) { // 연습 손님은 단계가 부른다
    d.spawnT -= dt;
    const teach = d.tutorial && d.n < tune.tutorialOrders && d.time < tune.peak1Start; // 안내 주문은 한 명씩, 놓치거나 피크가 오면 넘어간다
    if (teach) { if (d.spawned <= d.n && d.spawnT <= 0) { spawn(d); d.spawnT = 1.5; } }
    else if (d.spawnT <= 0) {
      const gap = (peak ? tune.spawnPeak : tune.spawnCalm) * Math.max(tune.weekSpawnFloor, Math.pow(tune.weekSpawnMul, sv.week - 1));
      d.spawnT = spawn(d) ? gap : 0.5;
    }
  }
  d.orders.forEach((o, i) => {
    if (!o) return;
    o.enter = Math.min(1, o.enter + dt / 0.35);
    if (o.say && (o.say.t -= dt) <= 0) o.say = null;
    if (!d.practice) o.pat -= dt; // 연습 손님은 기다려 준다 (막대는 그대로 보인다)
    if (o.pat <= 0) {
      d.orders[i] = null; d.lost++; d.n++; d.shake = 0.3;
      note(d, o.delivery ? '배달이 취소됐어요. 클레임 +1' : '손님이 떠났어요. 클레임 +1', 'bad'); say(d, 'lost'); sfx.bad(); events.push('lost');
      return;
    }
    const auto = o.delivery ? true : d.perks.autoServe; // 준비된 배달은 라이더가 가져가고, 응대 담당은 매장 주문을 대신 내준다
    if (auto && ready(d, o)) { o.auto += dt; if (o.auto >= tune.autoDelay) serve(d, i, true); } else o.auto = 0;
  });
  d.ghosts = d.ghosts.filter(g => (g.t += dt) < (g.word ? 1.6 : 0.45));
  if (d.reply) { d.reply.t -= dt; if (d.reply.t <= 0) { if (d.reply.text) d.bubble = { text: d.reply.text, t: 4, age: 0 }; d.reply = null; } } // 손님 말에 파트너가 한 박자 뒤에 대답한다
  // 구역
  if (d.grill > 0) { d.grill -= dt; if (d.grill <= 0) { d.patty = Math.min(tune.pattyMax, d.patty + tune.grillBatch); sfx.ready(); } }
  if (d.fry.s === 'cook') { d.fry.t -= dt; if (d.fry.t <= 0) { d.fry.s = 'done'; d.fry.t = tune.fryBurn; sfx.ready(); note(d, '감자튀김이 다 됐어요. 건져 주세요!', 'good'); } }
  else if (d.fry.s === 'done') { d.fry.t -= dt; if (d.fry.t <= 0) { d.fry.s = 'burnt'; waste(d, '감자튀김이 타 버렸어요. 폐기!'); } }
  if (d.drink > 0) { d.drink -= dt; if (d.drink <= 0) { addShelf(d, 'drink'); sfx.ready(); } }
  // 콘 팝업
  const c = d.cone;
  for (const t of c.tiers) t.age += dt;
  if (c.res) { c.resT -= dt; if (c.resT <= 0) { c.res = null; c.tier = 0; c.tiers = []; c.phase = rng(); } }
  else if (d.popup === 'cone') c.phase += coneSpeed(d) * dt;
  partnerWork(d, dt);
  // 근무 중 잡담: 한산할 때 파트너가 한 번 말을 건다
  const chats = (STORY.chats[d.partner] || []).filter(c => relIdx(sv.aff[d.partner]) >= (c.rel || 0)); // rel 이 붙은 잡담은 그 관계 단계부터
  if (!d.chatDone && chats.length && d.time >= tune.chatAt && !peak && d.time < d.len && !(d.tutorial && d.n < tune.tutorialOrders)) {
    d.chat = { ...chats[sv.count[d.partner] % chats.length], t: tune.chatTime, age: 0 }; d.chatDone = true; sfx.choice();
  }
  if (d.chat) { d.chat.t -= dt; d.chat.age += dt; if (d.chat.t <= 0) d.chat = null; }
  // 도움 게이지 (연습에서는 단계가 채워 준다)
  if (d.practice) { /* 그대로 둔다 */ }
  else if (d.help < 1) {
    d.help = Math.min(1, d.help + dt / tune.helpCharge * (1 + tune.helpRelBonus * relIdx(sv.aff[d.partner])) * (peak ? tune.helpPeakMul : 1));
    if (d.help >= 1 && !d.helpTold) { d.helpTold = true; note(d, '도움 게이지가 찼어요. 파트너를 터치해 보세요!', 'good'); }
  } else if (d.orders.some(o => o && !ready(d, o) && o.pat / o.patMax < tune.helpAuto)) doHelp(d, true);
  // 화면 타이머
  for (const s of d.stack) s.age += dt;
  for (const id in d.pop) if (d.pop[id] > 0) d.pop[id] -= dt;
  if (d.popup) d.popT = Math.min(1, d.popT + dt / 0.28);
  if (d.peek > 0) d.peek -= dt;
  if (d.bubble.t > 0) { d.bubble.t -= dt; d.bubble.age += dt; }
  if (d.toast.t > 0) { d.toast.t -= dt; d.toast.age += dt; }
  if (d.banner > 0) d.banner -= dt;
  if (d.shake > 0) d.shake -= dt;
  d.shown += (d.income + d.tips - d.shown) * Math.min(1, dt * 8);
  if (d.time >= d.len && d.orders.every(o => !o)) finishDay(d);
}
function finishDay(d) {
  const sv = state.save, score = rating(d), grade = gradeOf(score);
  const wasteCost = d.wastes * tune.wasteCost, total = d.income + d.tips - wasteCost;
  const bonus = grade === 'S' ? tune.affS : grade === 'A' ? tune.affA : grade === 'B' ? tune.affB : 0;
  const before = relIdx(sv.aff[d.partner]);
  sv.aff[d.partner] += tune.affWork + bonus;
  sv.grades.push(grade); sv.sales += total; sv.total += total;
  const riderGain = Math.min(tune.riderAffMax, Math.floor(d.riderPts / tune.riderAffPer)); // 배달을 같이 뛴 라이더와도 조금 가까워진다
  sv.aff[d.rider] += riderGain;
  state.sum = { rider: d.rider, riderGain, riderPts: d.riderPts, score, grade, wasteCost, total, gain: tune.affWork + bonus, before, after: relIdx(sv.aff[d.partner]), week: sv.week, day: sv.day, partner: d.partner, t: 0, stamped: false };
  events.push('dayend:' + grade);
  scene = 'settle';
}
