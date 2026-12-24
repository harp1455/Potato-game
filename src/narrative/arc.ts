// 4단계 관계: 장면 고르기와 대본 새 키의 게임 쪽 처리 (design/gdd/relationships.md 부록 A, romance-branches.md, crew-ensemble.md).
// 규칙(축 나누기, 길, 약속, 조건식)은 game/bond.ts · game/cond.ts 의 순수 함수이고, 여기는 G.state.save 와 STORY 를 잇는다.
// 이 파일은 narrative/vn.ts 를 가져오지 않는다 (vn.ts 가 이것을 쓴다).
import { STORY } from '../content/index';
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { CREW_IDS, PARTNERS, relStage } from '../relationship/rel';
import { bondCfg, bsave, ctxFor, tense, today, when } from '../relationship/bonds';
import { josaTo } from '../game/fill';
import * as B from '../game/bond';
import * as pick from '../game/story';

/** 장면 종류별 본 횟수 칸. */
type Kind = 'arc' | 'ens' | 'react';

/** 작성 대기(pending)가 아니고 줄이 있는 장면인가. */
export function written(e: Loose): boolean { return !!e && !e.pending && Array.isArray(e.nodes) && e.nodes.length > 0; }

/** 그 장면이 자리 slot 에 나오는가. slot 은 하나이거나 여러 자리의 목록 (예: 첫 데이트는 약속과 주말 둘 다). */
export function hasSlot(e: Loose, slot: string): boolean { return Array.isArray(e.slot) ? e.slot.includes(slot) : e.slot === slot; }

/** 다투는 중의 장면인가: when 에 tense 가 들어 있다. 다투는 동안에는 이런 장면만 고른다 (평소의 다정한 장면이 끼어들지 않게). */
export function forTense(e: Loose): boolean { return typeof e.when === 'string' && /(^|[,(])\s*tense\b/.test(e.when); }

/** 처음 세운 표시에 날짜를 붙인다 (기억, 3.7). 표시를 세우는 곳이 여럿이라 장면·하루 끝마다 훑는다. */
export function stampFlags(): void {
  const sv = bsave(), d = today();
  for (const f of Object.keys(sv.flags)) if (sv.flags[f] && sv.flagAt[f] === undefined) sv.flagAt[f] = d;
}

/** 오늘 본 크루 장면 수 (연애 길·반응·다인). 하루 한도(dayScenesMax)에 쓴다. */
export function scenesToday(): number {
  const sv = bsave(), d = today();
  let n = 0;
  for (const id of Object.keys(sv.seenAt)) if (sv.seenAt[id] === d && (sv.arcSeen[id] !== undefined || sv.ensSeen[id] !== undefined)) n++;
  return n;
}

/** 장면 하나가 지금 나올 수 있는가: 작성됨, once, gapDays, when, gate. */
export function sceneOk(e: Loose, owner: string | null): boolean {
  if (!written(e)) return false;
  const sv = bsave(), cfg = bondCfg(), d = today(), at = sv.seenAt[e.id];
  if (e.once && at !== undefined) return false;
  if (e.gapDays && at !== undefined && d - at < e.gapDays) return false;
  if (owner && e.gate) {
    if (e.gate === 'ans') { const g = B.ansGate(sv, owner, ctxFor(owner), cfg); if (g !== 'open' && g !== 'held' && g !== 'friend') return false; }
    else if (e.gate === 'blocked') { if (B.ansGate(sv, owner, ctxFor(owner), cfg) !== 'blocked') return false; }
    else if (e.gate === 'conflict') { if (!B.conflictGate(sv, owner, d, cfg)) return false; }
    else if (e.gate === 'anniv') { if (!B.annivGate(sv, owner, d, cfg)) return false; }
    else return false;
  }
  return when(e.when, owner);
}

/**
 * 장면을 몇 번까지 볼 수 있는가 (같은 대화를 다시 틀지 않는다): 회차마다 줄이 달라지는 장면(vary)은 판 수만큼, 아니면 한 번.
 * 예: vary 가 셋인 줄이 있으면 4 (원래 줄 + 세 판).
 */
export function variants(e: Loose): number {
  let n = 0;
  const walk = (nodes: Loose[]) => { for (const x of nodes || []) { if (Array.isArray(x.vary)) n = Math.max(n, x.vary.length); if (Array.isArray(x.c)) for (const o of x.c) walk(o.then); } };
  walk(e.nodes);
  return n + 1;
}
/**
 * 본 횟수로 더 볼 수 있는가. 관계 상태가 여는 장면(gate: 답·막힌 답의 귀띔·갈등·기념일)은 그 규칙(once, gapDays, 보류 뒤 다시 답하기, 기념일 회차)을 그대로 따르고,
 * 나머지 되풀이 장면(연인·친구의 일상, 간격을 둔 다인 장면)은 줄이 달라지는 판 수까지만 나온다.
 */
function fresh(e: Loose, seen: Readonly<Record<string, number>>, crew?: string): boolean { return !!e.gate || (seen[e.id] || 0) < variants(e) || (!!crew && owed(e, crew)); }
/** 이번 다툼 뒤로 아직 안 본 다툼 장면인가: 판을 다 봤어도 다툴 때마다 한 번은 나온다 (다툰 다음 날 아무 일 없었던 듯 지나가지 않게). */
function owed(e: Loose, crew: string): boolean {
  const at = bsave().seenAt, fight = at[crew + '_rd3'];
  return forTense(e) && fight !== undefined && tense(crew) && (at[e.id] === undefined || at[e.id] < fight);
}

/** 다투는 동안에도 나오는 연애 길 장면인가: 갈등·답·막힘 문, 또는 when 에 tense 를 적은 것 (화해, 서먹한 출근). */
function tenseOk(e: Loose): boolean { return e.gate === 'conflict' || e.gate === 'ans' || e.gate === 'blocked' || forTense(e); }

/** 그 크루의 연애 길 장면 가운데 slot 에 맞고 지금 나올 수 있는 것 (안 본 것 → 덜 본 것 → 오래전, 4.7). */
export function pickArc(crew: string, slot: string): Loose | null {
  const list: Loose[] = (STORY.arc && STORY.arc[crew]) || [], sv = bsave(), cold = tense(crew);
  const ok = list.filter(e => hasSlot(e, slot) && (!cold || tenseOk(e)) && sceneOk(e, crew) && fresh(e, sv.arcSeen, crew));
  if (!ok.length) return null;
  return pick.pickScene<Loose>(ok, 3, sv.arcSeen, { seenAt: sv.seenAt, today: today(), gap: bondCfg().gap.arcDaily || 0 });
}

/** 다인 장면의 등장 크루. castRule 은 그날 정한다. */
export function castOfEns(e: Loose, present: readonly string[]): string[] {
  if (Array.isArray(e.cast)) return e.cast.slice();
  const sv = bsave(), byHeart = CREW_IDS.slice().sort((a, b) => (sv.bond[b] ? sv.bond[b].heart : 0) - (sv.bond[a] ? sv.bond[a].heart : 0));
  switch (e.castRule) {
    case 'all': return CREW_IDS.slice();
    case 'partners': return PARTNERS.slice(0, 4);
    case 'top2heart': return byHeart.slice(0, 2).concat(present.filter(c => !byHeart.slice(0, 2).includes(c)).slice(0, 1));
    case 'partner+2': return sv.partner ? [sv.partner, ...present.filter(c => c !== sv.partner), ...CREW_IDS.filter(c => c !== sv.partner && !present.includes(c))].slice(0, 3) : [];
    case 'today+2': return [...present, ...CREW_IDS.filter(c => !present.includes(c))].slice(0, 3);
    default: return [];
  }
}

/** 지금 나올 수 있는 다인 장면 (slot). present 는 그날 파트너·라이더: card 장면은 cast 에 그중 하나가 있어야 한다. */
export function pickEns(slot: string, present: readonly string[]): Loose | null {
  const list: Loose[] = STORY.ensemble || [], sv = bsave(), cfg = bondCfg(), d = today();
  const last = Math.max(-Infinity, ...list.map(e => (sv.seenAt[e.id] === undefined ? -Infinity : sv.seenAt[e.id])));
  const close = d - last < cfg.ensembleEvery; // 다인 장면끼리의 간격 안이면 soon 을 적은 것만 (내가 산 엠티처럼 바로 이어져야 하는 장면)
  const ok = list.filter(e => {
    if (close && !e.soon) return false;
    if (!hasSlot(e, slot) || !sceneOk(e, null)) return false;
    const cast = castOfEns(e, present);
    if (cast.length < 2) return false;
    if (!fresh(e, sv.ensSeen)) return false;
    return slot !== 'card' || cast.some(c => present.includes(c));
  });
  if (!ok.length) return null;
  const pref = ok.filter(e => castOfEns(e, present).some(c => present.includes(c))); // 그날 같이 일한 크루가 나오는 장면 먼저
  return pick.pickScene<Loose>(pref.length ? pref : ok, 3, sv.ensSeen, { seenAt: sv.seenAt, today: d, gap: cfg.gap.ens || 0 });
}

/** 마감 후 카드: 내가 먼저 꺼내는 답과 다인 장면. 하루 한도를 넘으면 답 장면만. */
export function afterCards(present: readonly string[]): { id: string; scene: Loose; owner: string | null; cast: string[] }[] {
  const out: { id: string; scene: Loose; owner: string | null; cast: string[] }[] = [], full = scenesToday() >= bondCfg().dayScenesMax;
  for (const c of present) {
    const e = pickArc(c, 'card');
    if (e && (!full || e.gate === 'ans')) out.push({ id: 'card_' + e.id, scene: e, owner: c, cast: [c] });
  }
  if (!full && !out.length) { const e = pickEns('card', present); if (e) out.push({ id: 'card_' + e.id, scene: e, owner: null, cast: castOfEns(e, present) }); }
  return out;
}

/** 다음 만남에 붙일 반응 조각 (출근 전). 그 크루의 대기열을 비우고 반응을 적용한다. 작성 대기면 줄 없이 반응만. */
export function takeReacts(crews: readonly string[]): Loose[] {
  const sv = bsave(), cfg = bondCfg(), d = today(), nodes: Loose[] = [], keep: B.ReactItem[] = [];
  let shown = 0;
  for (const it of sv.reactQ) {
    if (!crews.includes(it.crew) || shown >= 2) { keep.push(it); continue; }
    const list: Loose[] = (STORY.react && STORY.react[it.crew]) || [];
    const ok = (e: Loose) => written(e) && (e.once === false || sv.arcSeen[e.id] === undefined) && when(e.when, it.crew);
    const hit = list.find(e => e.on === 'dating' && e.about && e.about === it.about && ok(e)) || list.find(e => e.on === it.on && ok(e));
    if (hit) {
      nodes.push(...hit.nodes.map((n: Loose) => ({ ...n })));
      for (const t of list.filter(e => e.tail && ok(e))) nodes.push(...t.nodes.map((n: Loose) => ({ ...n })));
      B.markSeen(sv, hit.id, d, sv.arcSeen); shown++;
    }
    B.reactSeen(sv, it, d, cfg);
  }
  sv.reactQ = keep;
  return nodes;
}

// ---- 노드 준비: when · alt · vary ---------------------------------------------------------------

/**
 * 장면 안의 줄 번호(_i)를 붙인다: vary 의 본 횟수를 이 번호로 센다. 앞에 반응 줄이 붙거나 조건으로 줄이 빠져도 번호가 밀리지 않는다.
 * 이미 붙은 번호는 그대로 둔다. tag 는 앞에 덧붙인 줄이 장면의 줄과 번호가 겹치지 않게 하는 말머리.
 */
export function numbered(nodes: readonly Loose[], tag = ''): Loose[] { return nodes.map((n, i) => (n && n._i === undefined ? { ...n, _i: tag + i } : n)); }

/** 노드 목록을 보여 줄 모양으로: when 이 거짓인 노드와 선택지를 빼고, alt 첫 맞는 갈래와 vary 판을 적용한다. keys 에 vary 를 쓴 노드 키를 모은다. */
export function prepNodes(nodes: readonly Loose[], owner: string | null, sceneId: string, path: string, keys: string[]): Loose[] {
  const sv = bsave(), out: Loose[] = [];
  nodes.forEach((n0: Loose, at: number) => {
    const i = n0 && n0._i !== undefined ? n0._i : at;
    if (!n0 || (n0.when && !when(n0.when, owner))) return;
    let n: Loose = { ...n0 };
    if (Array.isArray(n.alt)) {
      const a = B.pickAlt<Loose>(n.alt, w => when(w, owner));
      if (a) n = { ...n, ...(a.t !== undefined && n.s ? { t: a.t, tb: a.tb } : {}), ...(a.n !== undefined || (a.t !== undefined && !n.s) ? { n: a.n !== undefined ? a.n : a.t } : {}), ...(a.f ? { f: a.f } : {}) };
    }
    if (Array.isArray(n.vary) && n.vary.length) {
      const key = `${sceneId}#${path}${i}`, k = B.varyIndex(sv.lineSeen[key] || 0, n.vary.length);
      keys.push(key);
      if (k > 0) { const v = n.vary[k - 1]; n = { ...n, ...(n.s ? { t: v.t, tb: v.tb } : { n: v.n !== undefined ? v.n : v.t }), ...(v.f ? { f: v.f } : {}) }; }
    }
    if (Array.isArray(n.c)) n.c = n.c.map((o: Loose, k: number) => ({ ...o, _path: `${path}${i}.${k}.` })).filter((o: Loose) => !o.when || when(o.when, owner));
    out.push(n);
  });
  return out;
}

// ---- 선택지의 새 효과 -----------------------------------------------------------------------------

/** 선택지의 4단계 효과: ax, axTo, pairTo, promise, route. 장면 주인에게 오른 호감도를 돌려준다(ax 가 없으면 0). */
export function applyChoice(o: Loose, owner: string | null): number {
  const sv = bsave(), cfg = bondCfg(), d = today();
  let g = 0;
  if (owner && o.ax) g = B.applyAx(sv, owner, o.ax, d, cfg, typeof o.aff === 'number' ? o.aff : undefined);
  if (o.axTo) for (const c of Object.keys(o.axTo)) if (sv.aff[c] !== undefined) B.applyAx(sv, c, o.axTo[c], d, cfg);
  if (o.pairTo) for (const k of Object.keys(o.pairTo)) { const [a, b] = k.split('|'); if (a && b) B.addPair(sv, a, b, o.pairTo[k], cfg); }
  if (o.promise && o.promise.id) B.makePromise(sv, { id: o.promise.id, crew: o.promise.crew || owner || '', keep: o.promise.keep, days: o.promise.days || 5, memo: o.promise.memo }, d, cfg);
  if (o.route && owner) B.setRoute(sv, owner, o.route, d, cfg);
  return g;
}

/** 장면이 끝났다: 본 날, 종류별 본 횟수, vary 줄의 본 횟수, 표시의 날짜. */
export function finishScene(id: string, kind: Kind | null, varyKeys: readonly string[]): void {
  const sv = bsave(), d = today();
  B.markSeen(sv, id, d, kind === 'arc' || kind === 'react' ? sv.arcSeen : kind === 'ens' ? sv.ensSeen : undefined);
  if (kind === 'ens') B.setFlag(sv, id, d); // 다인 장면을 본 것도 기억 (ens_<id>)
  if (/_rd4$/.test(id) && sv.bond[id.slice(0, -4)]) sv.bond[id.slice(0, -4)].strain = 0; // 화해 장면의 끝: 어떤 말을 골랐든 서운함은 남지 않는다 (relationships.md 3.6)
  for (const k of new Set(varyKeys)) sv.lineSeen[k] = (sv.lineSeen[k] || 0) + 1;
  stampFlags();
}

/** 장면을 id 로 찾는다 (연애 길, 다인, 긴 이야기, 일상, 출근 전, 주말). 선택지의 go 가 쓴다. */
export function findScene(id: string): Loose | null {
  for (const e of STORY.ensemble || []) if (e.id === id) return e;
  for (const c of CREW_IDS) for (const k of ['arc', 'events', 'daily', 'before', 'weekend']) for (const e of ((STORY as Loose)[k] && (STORY as Loose)[k][c]) || []) if (e.id === id) return e;
  return null;
}

/** 장면 id 의 종류. */
export function kindOf(id: string): Kind | null {
  if (!id) return null;
  if ((STORY.ensemble || []).some((e: Loose) => e.id === id)) return 'ens';
  for (const c of CREW_IDS) if (((STORY.arc && STORY.arc[c]) || []).some((e: Loose) => e.id === id)) return 'arc';
  return null;
}

/** 근무에서 오른 호감도(평가, 배달, 목표)를 축으로 (정산 때 부른다): 라이더는 같이 뛴 신뢰, 파트너는 같이 근무한 친밀, 나머지는 대화. */
export function syncDay(partner: string | null, rider: string | null): void {
  const sv = bsave(), cfg = bondCfg();
  B.syncAll(sv, c => (c === rider ? 'ride' : c === partner ? 'work' : 'talk'), cfg);
}

/** 근무를 마친 날: 같이 일한 크루의 서운함이 줄고, 기한이 지난 약속을 어긴 것으로 친다. */
export function closeDay(partner: string | null, rider: string | null): B.PromiseState[] {
  const sv = bsave(), cfg = bondCfg(), d = today();
  syncDay(partner, rider);
  for (const c of [partner, rider]) if (c) B.workedTogether(sv, c, d, cfg);
  const broken = B.expirePromises(sv, d, cfg);
  stampFlags();
  return broken;
}

/** 약속을 지키는 행동 (pick / after / date / weekend). 지킨 약속의 결과 줄을 돌려준다. */
export function keepPromises(kind: string, crew: string, type?: string): string[] {
  const kept = B.notePromise(bsave(), kind, crew, today(), bondCfg(), type), T = STORY.arcUi || {};
  return kept.map(p => String(T.promiseKept || '').replace('{name}', STORY.crew[p.crew] ? STORY.crew[p.crew].name : '')).filter(Boolean);
}

/**
 * 속마음 한 줄: 특별한 날(mindDay: 사귄 날, 다툰 밤, 화해한 날 …) → 길·서운함 판(mindR) → 관계 단계(mind). 목록이면 본 순서대로 돌려 쓴다.
 * 본 횟수는 lineSeen 의 mind:<크루>:<판> 에 센다: 같은 줄이 이어서 나오지 않고, 다 돌면 처음부터.
 */
export function mindOf(crew: string): string {
  const cr: Loose = STORY.crew[crew], sv = bsave(), d = B.mindDayKey(sv, crew, today()), day = d && cr.mindDay && cr.mindDay[d], k = B.mindKey(sv, crew, bondCfg()), road = k && cr.mindR && cr.mindR[k];
  const key = `mind:${crew}:` + (day ? d : road ? k : relStage(crew)), list = day || road || cr.mind[relStage(crew)], n = sv.lineSeen[key] || 0;
  sv.lineSeen[key] = n + 1;
  return B.rotate<string>(list, n) || '';
}

/** 마감 후 결과 줄에 붙일 한 줄: 다투기 시작했거나 화해한 날, 서운함이 오르거나 풀린 날, 다투는 중인 날에는 그 말. 아니면 null (그때는 가장 많이 오른 축). */
export function strainLine(before: { strain: number } | null, crew: string, wasTense: boolean): string | null {
  const T: Loose = STORY.arcUi || {}, b = bsave().bond[crew], now = tense(crew), name = STORY.crew[crew].name;
  if (!b) return null;
  const put = (x: Loose) => (typeof x === 'string' ? josaTo(x, name) : null);
  if (wasTense && !now) return put(T.tenseOver);
  if (now && !wasTense) return put(T.tenseNew); // 오늘 다투기 시작했다: 서운함이 올랐다는 말보다 먼저
  if (before && b.strain > before.strain) return put(T.strainUp);
  if (now) return put(T.tenseNow);
  return before && b.strain < before.strain ? put(T.strainDown) : null;
}

/**
 * 다음에 무엇을 하면 되는지 한 줄 (내 정보의 크루 칸, 추억 화면). 연인·친구로 정한 사이거나 알려 줄 것이 없으면 null.
 * 이야기가 열렸다 → 단계가 모자라다 → (이야기 9 뒤) 더 가까워져야 한다 → 며칠 기다린다 → 막힌 까닭(gateHint) → 할 말이 있다.
 */
export function nextHint(crew: string): string | null {
  const T: Loose = (STORY.arcUi && STORY.arcUi.nextHint) || {}, sv = bsave(), cfg = bondCfg(), k = relStage(crew), n = sv.seen[crew] || 0, evs: Loose[] = STORY.events[crew], r = sv.route[crew] || 'none';
  const put = (x: Loose, v: Record<string, string> = {}) => (typeof x === 'string' ? josaTo(x, STORY.crew[crew].name).replace(/\{(\w+)\}/g, (m, key: string) => (v[key] !== undefined ? v[key] : m)) : null);
  const hints: Loose[] = (STORY.arcUi.gateHint && STORY.arcUi.gateHint[crew]) || [];
  if (tense(crew)) { const h = r === 'dating' ? null : hints.find(x => /strain|tense/.test(x.when || '') && when(x.when, crew)); return put(h ? h.t : T.tense); } // 서먹할 때 그 크루의 줄이 있으면 그것 (사귀는 사이는 화해 장면이 따로 있다)
  if (r === 'dating' || r === 'friend') return null;
  if (n < evs.length) return pick.nextStory<Loose>(evs, n, k) ? put(T.story) : put(T.locked, { stage: STORY.rel[evs[n].rel || 0].label });
  const g = B.ansGate(sv, crew, ctxFor(crew), cfg);
  if (g === 'blocked') { const h = hints.find(x => when(x.when, crew)); return h ? put(h.t) : put(T.blocked); }
  if (g) return put(T.ready);
  return (sv.aff[crew] || 0) < B.cutsOf(crew, cfg)[3] ? put(T.closer) : put(T.wait);
}

/** 주간 평가 한 줄과 얼굴: 길·서운함 판이 있으면 그것, 없으면 단계 한 줄. 서운한 주에는 웃지 않는다. */
export function weeklyOf(crew: string): { text: string; face: string } {
  const cr = STORY.crew[crew], k = B.weeklyKey(bsave(), crew, bondCfg());
  return { text: B.rotate<string>((k && cr.weeklyR && cr.weeklyR[k]) || cr.weekly[relStage(crew)], G.state.save.week) || '', face: k === 'strain' ? 'neutral' : 'smile' };
}

/** 관계 표시 옆 꼬리표 (사귀는 중, 친구, 절친, 서운함, 대답 대기). 없으면 null. */
export function routeTag(crew: string): string | null {
  const sv = bsave(), cfg = bondCfg(), T = (STORY.arcUi && STORY.arcUi.routeTag) || {}, b = sv.bond && sv.bond[crew], r = sv.route ? sv.route[crew] : 'none';
  if (!sv.bond) return null;
  if (b && b.strain >= cfg.strainEmoji) return T.strain || null;
  if (r === 'friend') return (b && b.close >= B.bestAt(crew, cfg) ? T.best : T.friend) || null;
  if (r === 'dating' || r === 'held') return T[r] || null;
  return null;
}

/** 가장 많이 오른 축의 한 줄 (마감 후). */
export function axisLine(before: { trust: number; close: number; heart: number } | null, crew: string): string | null {
  const b = bsave().bond[crew];
  if (!before || !b) return null;
  const a = B.topAxis([b.trust - before.trust, b.close - before.close, b.heart - before.heart]);
  return a && STORY.arcUi && STORY.arcUi.axisUp ? STORY.arcUi.axisUp[a] || null : null;
}
/** 지금 축 값의 사본 (장면 앞에서 떠 두고 axisLine 에 넘긴다). */
export function axesNow(crew: string): { trust: number; close: number; heart: number; strain: number; tense: boolean } | null {
  const b = bsave().bond && bsave().bond[crew];
  return b ? { trust: b.trust, close: b.close, heart: b.heart, strain: b.strain, tense: tense(crew) } : null;
}
