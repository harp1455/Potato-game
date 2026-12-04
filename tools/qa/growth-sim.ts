// 성장 모의 실행기: 순수 규칙(src/game)만으로 N주를 돌려 주차별 직급·지갑·숙련·사건을 뽑는다. 게임(브라우저)을 띄우지 않는다.
// 영업 자체는 돌리지 않는다: 하루의 제공 수는 손님 간격 공식에서, 등급은 인자로 받은 분포에서 정한다(가정은 SimOptions 와 MODEL 에 모았다).
// 그 밖의 것(계획, 사건 뽑기와 기억, 경험치, 급여, 목표, 심사, 구매 판정)은 게임이 부르는 것과 같은 함수를 부른다.
//   npm 스크립트는 없다: node tools/qa/sim.mjs [주 수] [--grades design|S:1,A:5,B:3,C:1] [--diff hard] [--partner rotate|seongdo] [--spend none|design] [--seed 7]
// 단위 테스트(tests/unit/incidents.test.ts, economy.test.ts)가 이것으로 1,000일 빈도와 12주 경제를 본다.
import { GRADES, applyDifficulty, applyMods, adjustForPartner, applyEffects, buyOwned, castOf, closeDay, closeWeek, createRng, dayLength, difficultyOf, emptyGoalTally, emptyTally, masterySum, levelOf, modsFor, modsOf, openChoices, ownCheck, peakLength, planDay, remember, resolveAuto, resolveChoice, shiftLength, spend, unlocked, weekModsFor, blankGrowth } from '../../src/game/index';
import type { GrowthSave, Rng, StationId } from '../../src/game/index';
import type { GrowthData } from '../../src/game/data';
import { STATION_IDS } from '../../src/game/growth-types';

/** 영업을 대신하는 가정 (설계 부록의 경제 검산과 같은 값). */
export const MODEL = {
  /** 들어온 주문 가운데 내보낸 비율, 그 가운데 빨리 낸 비율, 하루에 손이 닿는 최대 제공 수(보통 근무 기준). */
  serveRate: 0.92, fastRate: 0.72, throughputCap: 32,
  /** 제공 하나에 든 메뉴의 평균 수. */
  mix: { burger: 18 / 23, fries: 10 / 23, drink: 8 / 23, cone: 4 / 23 },
  /** 더 굽고 더 튀기는 여유분, 완벽하게 건지는 비율(감자튀김, 콘). */
  spare: 1.15, perfectFry: 0.5, perfectCone: 0.3,
  /** 시즌 메뉴가 든 제공의 비율 (신메뉴 주간에는 가중치 배율만큼 는다), 제공 하나의 평균 매출. */
  seasonShare: 0.2, salePer: 6500,
  /** 지갑에 남겨 두는 돈 (design 지출 방식). */
  reserve: 30000,
};

/** 모의 실행의 인자. */
export interface SimOptions {
  weeks: number;
  seed: number;
  diff: string;
  /** 파트너: 'rotate' 면 날마다 돌아가며, 아니면 그 크루만. */
  partner: string;
  /** 그날의 등급. rng 는 모의 실행의 난수. */
  grade: (week: number, day: number, rng: Rng) => string;
  /** 지출: none 은 아무것도 안 사고, design 은 설계 부록의 고정 지출과 "남으면 싼 것부터". */
  spend: 'none' | 'design';
  /** 목표를 고르는가 (첫 후보). */
  goals: boolean;
  /** 사건의 선택지: 열린 것 가운데 첫째, 또는 난수로. */
  choice: 'first' | 'random';
  partners: readonly string[];
  riders: readonly string[];
  /** data/config.json 의 값. */
  tune: Record<string, number>;
}

/** 한 주의 결과. */
export interface SimWeek {
  week: number; rank: number; rankName: string; promoted: boolean; workPts: number;
  pay: { base: number; grade: number; tips: number; extra: number; target: number; total: number };
  /** 바로 들어온 돈: 레벨 축하금·숙련 수당, 목표 보상, 승진 축하금, 사건의 현금. */
  instant: number;
  spent: number; bought: string[];
  wallet: number; mastery: number; levels: string;
  served: number; grades: string; incidents: string[];
  gradeAvg: number; relief: number;
}
/** 모의 실행의 결과. */
export interface SimResult { weeks: SimWeek[]; days: number; incidentDays: number; byIncident: Record<string, number>; byCategory: Record<string, number>; maxStreak: number; maxQuiet: number; log: { day: number; id: string; choice: string | null }[]; save: GrowthSave }

/** 설계 부록의 등급 가정: 1~2주는 B·A 가 번갈아, 3주부터 A 넷에 B 하나. */
export function designGrades(week: number, day: number): string {
  return week <= 2 ? (day % 2 ? 'B' : 'A') : day === 3 ? 'B' : 'A';
}

/** 'S:1,A:5,B:3' 꼴의 가중치로 등급을 뽑는 함수. */
export function weightedGrades(spec: string): SimOptions['grade'] {
  const pool = spec.split(',').map(p => p.split(':')).map(([g, w]) => [g.trim(), Number(w)] as const).filter(p => (GRADES as readonly string[]).includes(p[0]) && p[1] > 0);
  const total = pool.reduce((a, p) => a + p[1], 0);
  return (_w, _d, rng) => { let r = rng.next() * total; for (const p of pool) { r -= p[1]; if (r < 0) return p[0]; } return pool[0][0]; };
}

/** N주를 돌린다. 같은 인자면 같은 결과다. */
export function simulate(o: SimOptions, data: GrowthData): SimResult {
  const P = data.progression, I = data.incidents, SH = data.shop, t0 = o.tune, weekDays = t0.weekDays;
  const rng = createRng(o.seed), crew = [...o.partners, ...o.riders];
  let s: GrowthSave = blankGrowth(P, o.riders, o.seed);
  let flags: Record<string, unknown> = {}, stamina = t0.staminaStart;
  const count: Record<string, number> = Object.fromEntries(o.partners.map(p => [p, 0]));
  const out: SimResult = { weeks: [], days: 0, incidentDays: 0, byIncident: {}, byCategory: {}, maxStreak: 0, maxQuiet: 0, log: [], save: s };
  const D = difficultyOf(o.diff, data.difficulty), base = applyDifficulty(t0, D, data.difficulty);
  const buyList = [...SH.gear, ...SH.cosmetics.tag, ...SH.cosmetics.phrase, ...SH.cosmetics.magnet, ...SH.savings].filter(x => x.price > 0).sort((a, b) => a.price - b.price);

  for (let week = 1; week <= o.weeks; week++) {
    const grades: string[] = [], seen: string[] = [], bought: string[] = [];
    let served = 0, instant = 0, spent = 0;
    for (let day = 1; day <= weekDays; day++) {
      const totalDay = (week - 1) * weekDays + day, season = week >= t0.seasonWeek;
      const open = ['cone', 'double', 'custom', 'delivery'].filter(k => unlocked(k, totalDay, t0 as never, season));
      const rider = o.riders[(totalDay - 1) % o.riders.length];
      let partner: string | null = o.partner === 'rotate' ? o.partners[(totalDay - 1) % o.partners.length] : o.partner;
      const before = s.wallet;
      const plan = planDay(s, { totalDay, week, weekday: day, open, season, rider, partners: o.partners, crew, flags }, data);
      const def = plan.incident ? I.incidents.find(d => d.id === plan.incident) || null : null;
      let choice: string | null = null;
      const weekMods = weekModsFor(I.incidents, s.inc, totalDay - day + 1);
      if (def) {
        if (plan.param.absent && plan.param.absent === partner) partner = o.partners[(o.partners.indexOf(partner) + 1) % o.partners.length];
        const cast = castOf(def, plan.param, partner, rider);
        const opts = openChoices(def, { rank: s.rank, wallet: s.wallet, owned: s.owned, hasPartner: !!partner, open }, P);
        const picked = opts.length ? opts[o.choice === 'random' ? Math.floor(rng.next() * opts.length) : 0] : null;
        const param = picked && picked.pick === 'cast' && cast.length ? { ...plan.param, pick: cast[0] } : plan.param;
        choice = picked ? picked.id : null;
        let fx = picked ? resolveChoice(def, picked.id, param, flags) : resolveAuto(def, param, s.inc, flags);
        if (picked) fx = adjustForPartner(picked.id, fx, partner, data.crew);
        if (fx.some(e => 'mod' in e && e.mod.type === 'noPartner')) partner = null;
        const r = applyEffects({ wallet: s.wallet, pay: s.pay, stamina, flags }, fx, { partner, rider, cast, crew, staminaMin: 1, staminaMax: t0.staminaStart });
        const mem = remember(s.inc, def, totalDay, choice, param, createRng(totalDay * 7919 + o.seed));
        flags = { ...r.flags };
        for (const f of mem.flags) flags[f] = true;
        for (const f of mem.clear) delete flags[f];
        stamina = r.stamina;
        s = { ...s, wallet: r.wallet, pay: r.pay, inc: mem.memory };
        out.incidentDays++; out.byIncident[def.id] = (out.byIncident[def.id] || 0) + 1; out.byCategory[def.category] = (out.byCategory[def.category] || 0) + 1;
        out.log.push({ day: totalDay, id: def.id, choice }); seen.push(def.id);
      }
      // 영업을 대신하는 가정
      const mods = modsFor(def, choice, weekMods, plan.param), T = applyMods(base, mods, data.difficulty.chanceCap);
      const L = P.shift[plan.len], peakLen = peakLength(day, T as never), shift = shiftLength(dayLength(day, T as never), peakLen, T.peak2Start, L);
      const peak = peakLen * (shift.peak2 ? 2 : 1), gapMul = Math.max(T.weekSpawnFloor, Math.pow(T.weekSpawnMul, week - 1));
      const orders = (shift.len - peak) / (T.spawnCalm * gapMul) + peak / (T.spawnPeak * gapMul);
      const sv = Math.min(MODEL.throughputCap * L.lenMul, orders * MODEL.serveRate), fast = sv * MODEL.fastRate, m = MODEL.mix;
      const cone = open.includes('cone') ? sv * m.cone : 0, del = open.includes('delivery') ? sv * T.deliveryRate : 0;
      const baskets = sv * m.fries / T.fryBatch * MODEL.spare, batches = sv * m.burger * MODEL.spare / T.grillBatch, cups = sv * m.drink;
      const perfects = baskets * MODEL.perfectFry + cone * MODEL.perfectCone;
      const tally = emptyTally();
      const made: Record<StationId, Record<string, number>> = {
        assemble: { burger: sv * m.burger }, grill: { batch: batches }, fry: { basket: baskets, perfect: baskets * MODEL.perfectFry }, drink: { cup: cups },
        cone: { done: cone, perfect: cone * MODEL.perfectCone }, service: { serve: sv, fast }, delivery: { serve: del },
      };
      // 파트너의 담당 작업(음료·콘, 그릴·프라이어)은 파트너가 만든 것으로 센다
      const duty: Record<string, StationId[]> = { seongdo: ['drink', 'cone'], minjun: ['grill', 'fry'] };
      for (const st of STATION_IDS) (partner && (duty[partner] || []).includes(st) ? tally.partner : tally.own)[st] = made[st];
      const grade = o.grade(week, day, rng);
      const tips = fast * T.tipFast + baskets * MODEL.perfectFry * T.tipFries + cone * MODEL.perfectCone * T.tipCone;
      const goalTally = { ...emptyGoalTally(), fast: Math.round(fast), perfects: Math.round(perfects), gradeIdx: GRADES.indexOf(grade as typeof GRADES[number]), total: Math.round(sv * MODEL.salePer), helped: partner ? 3 : 0, riderPts: Math.round(del), sold: { cone: Math.round(cone), season: season ? Math.round(sv * MODEL.seasonShare * modsOf(mods, 'orderWeight').reduce((x, y) => x * y.mul, 1)) : 0 }, lost: rng.next() < 0.5 ? 0 : 1, wastes: rng.next() < 0.5 ? 0 : 1 };
      const res = closeDay(s, { totalDay, week, len: plan.len, diff: o.diff, grade, tips, partner, rider, tally, goalTally, goal: o.goals && plan.goals.length ? plan.goals[0] : null, mods, incidentHappened: !!def }, partner ? count[partner] : 0, data);
      s = res.save;
      for (const f of res.report.flags) flags[f] = true;
      if (partner) count[partner]++;
      stamina = Math.max(1, Math.min(t0.staminaStart, stamina - (t0.staminaDayCost + L.staminaCostAdd) + t0.staminaSleep));
      grades.push(grade); served += sv; instant += s.wallet - before;
      out.days++; out.maxStreak = Math.max(out.maxStreak, s.inc.streak); out.maxQuiet = Math.max(out.maxQuiet, s.inc.quiet);
    }
    // 주간 마감
    const weekMods = weekModsFor(I.incidents, s.inc, (week - 1) * weekDays + 1), wk = closeWeek(s, grades, weekMods, data);
    s = wk.save;
    for (const f of wk.report.flags) flags[f] = true;
    instant += wk.report.review.bonus;
    if (o.spend === 'design') {
      // 설계 부록의 고정 지출: 삼각김밥 3 + 도시락 1, 2주차부터 약속 2번(평균 20,000)과 선물 2번(평균 22,000), 3주차부터 격주로 야식 쏘기
      const snack = SH.snacks.items[0].price * 3 + SH.snacks.items[1].price;
      const fixed = snack + (week >= 2 ? 2 * 20000 + 2 * 22000 : 12000) + (week >= 3 && week % 2 ? SH.treat.price : 0);
      const pay = Math.min(s.wallet, fixed);
      s = { ...s, wallet: spend(s.wallet, pay) }; spent += pay;
      for (;;) {
        const item = buyList.find(b => ownCheck(b, s).ok && s.wallet - b.price >= MODEL.reserve);
        if (!item) break;
        s = { ...s, ...buyOwned(item, s) }; spent += item.price; bought.push(item.name);
      }
      while (SH.savings.every(x => s.owned[x.id]) && s.wallet - SH.nestEgg.price >= MODEL.reserve) { s = { ...s, ...buyOwned(SH.nestEgg, s) }; spent += SH.nestEgg.price; bought.push(SH.nestEgg.name); }
    }
    const r = wk.report, lv = P.mastery.levelXp;
    out.weeks.push({
      week, rank: s.rank, rankName: P.ranks[s.rank].name, promoted: r.review.promoted, workPts: s.workPts,
      pay: { base: r.pay.base, grade: r.pay.grade, tips: r.pay.tips, extra: r.pay.extra, target: r.target ? r.target.pay : 0, total: r.total },
      instant, spent, bought, wallet: s.wallet, mastery: masterySum(s.xp, lv), levels: STATION_IDS.map(st => levelOf(s.xp[st], lv)).join(''),
      served: Math.round(served / weekDays), grades: grades.join(''), incidents: seen, gradeAvg: r.review.checks.gradeAvg.now, relief: r.review.checks.gradeAvg.relief,
    });
  }
  out.save = s;
  return out;
}

/** 결과를 마크다운 표로. */
export function simTable(r: SimResult): string {
  const won = (n: number) => Math.round(n).toLocaleString('en-US');
  const rows = ['| 주 | 심사 뒤 직급 | 근무 점수 | 하루 제공 | 등급 | 기본급 | 평가 수당 | 팁 몫 | 사건·목표 수당 | 주급 | 바로 받은 돈 | 지출 | 산 것 | 지갑 | 숙련 합(구역별) | 사건 |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
  for (const w of r.weeks) rows.push(`| ${w.week} | ${w.rankName}${w.promoted ? ' ▲' : ''} | ${w.workPts} | ${w.served} | ${w.grades} | ${won(w.pay.base)} | ${won(w.pay.grade)} | ${won(w.pay.tips)} | ${won(w.pay.extra + w.pay.target)} | ${won(w.pay.total)} | ${won(w.instant)} | ${won(w.spent)} | ${w.bought.join(', ') || '-'} | ${won(w.wallet)} | ${w.mastery} (${w.levels}) | ${w.incidents.join(', ') || '-'} |`);
  return rows.join('\n');
}
