// 연애 길 장면 고르기와 되풀이 판의 규칙 (src/narrative/arc.ts, src/relationship/lines.ts, src/narrative/vn.ts 회식): 진짜 대본으로 본다.
// 2026-12-24 대본 검수에서 나온 문제를 고정한다: 앞에 반응 줄이 붙으면 같은 판이 두 번 나옴, 다툰 날에 평소의 다정한 말, 하루 걸러 만나는 크루의 인사가 두 줄만 돎, 국밥집에서 노래방 예약.
import { expect, test } from '@playwright/test';
import { expectNoErrors, openGame, watchErrors, SEED } from './helpers';

const QUERY = `manual=1&seed=${SEED}&debug=1`;
const CREWS = ['seongdo', 'minjun', 'gwangsik', 'gwancheol', 'daeheon', 'taebeom'];
/** 시험에 쓰는 날짜 (예시 값: 앞뒤만 본다). */
const FIGHT = 41, TODAY = 42;

type Node = Record<string, unknown> & { n?: string; s?: string; c?: { t: string }[]; _i?: string | number };
type Scene = { id: string; slot: string | string[]; edition?: string };
type Sv = { week: number; day: number; partner: string | null; partnerSince: number; route: Record<string, string>; aff: Record<string, number>; seen: Record<string, number>; seenAt: Record<string, number>; arcSeen: Record<string, number>; ensSeen: Record<string, number>; pair: Record<string, { bond: number; rival: number }>; bond: Record<string, { strain: number; heart: number }>; inc: { count: Record<string, number> }; today: unknown };
type Gb = {
  G: { scene: string; state: { save: Sv; sum: unknown; vn: { nodes: Node[]; place: string } } }; tune: Record<string, number>; STORY: { arc: Record<string, Scene[]>; ensemble: Scene[]; crew: Record<string, { name: string }>; arcUi: Record<string, string>; incidents: { hoesik: { editions: { id: string; place: string }[] } } };
  newSave(n: string, s: number): Sv; ensurePlan(): Record<string, unknown>; forceIncident(id: string): void;
  arc: { pickArc(c: string, s: string): Scene | null; pickEns(s: string, p: string[]): Scene | null; startHoesik(): void; numbered(n: Node[], tag?: string): Node[]; prepNodes(n: Node[], o: null, id: string, path: string, keys: string[]): Node[]; nextHint(c: string): string | null; finishScene(id: string, k: null, keys: string[]): void; strainLine(b: { strain: number }, c: string, was: boolean): string | null; dailyLine(c: string, k: string, pool: string[]): string; lineState(c: string): { stage: number } };
};
declare global { interface Window { __arc: () => { gb: Gb; sv: Sv; quarrel(c: string, day: number): void } } }

test.beforeEach(async ({ page }) => {
  await openGame(page, QUERY);
  await page.evaluate(today => { // 새 저장으로 today 일째를 만든다
    window.__arc = () => {
      const gb = (window as unknown as { __gb: Gb }).__gb, sv = gb.newSave('감자', 7);
      sv.week = Math.floor((today - 1) / gb.tune.weekDays) + 1; sv.day = ((today - 1) % gb.tune.weekDays) + 1;
      gb.G.state.save = sv;
      return { gb, sv, quarrel: (c, day) => { sv.route[c] = 'dating'; sv.partner = c; sv.partnerSince = 1; sv.seenAt[c + '_rd3'] = day; sv.arcSeen[c + '_rd3'] = 1; } };
    };
  }, TODAY);
});

test('앞에 반응 줄이 붙은 날이 섞여도 되풀이 장면의 판이 차례로 넘어간다', async ({ page }) => {
  const errors = watchErrors(page);
  const got = await page.evaluate(() => {
    const { gb } = window.__arc(), A = gb.arc, scene: Node[] = [{ n: '가' }, { n: '처음', vary: [{ n: '둘째' }, { n: '셋째' }] }];
    const see = (pre: Node[]) => { const keys: string[] = [], out = A.prepNodes(A.numbered(pre, 'r').concat(A.numbered(scene)), null, 't', '', keys); A.finishScene('t', null, keys); return out[out.length - 1].n; };
    return [see([{ n: '반응' }, { n: '반응 둘' }]), see([]), see([{ n: '반응' }])];
  });
  expect(got).toEqual(['처음', '둘째', '셋째']);
  expectNoErrors(errors);
});

test('다툼 장면은 판을 다 봤어도 새로 다툰 뒤에 한 번은 나온다', async ({ page }) => {
  for (const crew of CREWS) {
    const r = await page.evaluate(({ crew, fight, today }) => {
      const { gb, sv, quarrel } = window.__arc(), ts = gb.STORY.arc[crew].filter(e => /_ts\d*$/.test(e.id)).map(e => e.id);
      for (const id of ts) { sv.arcSeen[id] = 99; sv.seenAt[id] = 1; }
      quarrel(crew, fight);
      const first = gb.arc.pickArc(crew, 'before');
      for (const id of ts) sv.seenAt[id] = today;
      const again = gb.arc.pickArc(crew, 'before');
      return { ts, first: first && first.id, again: again && again.id };
    }, { crew, fight: FIGHT, today: TODAY });
    expect(r.ts, crew).toContain(r.first);
    expect(r.ts, crew).not.toContain(r.again);
  }
});

test('마감 후 결과 줄: 다투기 시작한 날, 이어지는 날, 화해한 날의 말이 다르다', async ({ page }) => {
  const r = await page.evaluate(day => {
    const { gb, sv, quarrel } = window.__arc(), line = gb.arc.strainLine;
    sv.bond.minjun.strain = 2; const up = line({ strain: 0 }, 'minjun', false);
    quarrel('minjun', day); sv.bond.minjun.strain = 3;
    const start = line({ strain: 1 }, 'minjun', false), still = line({ strain: 3 }, 'minjun', true);
    sv.seenAt.minjun_rd4 = day; sv.bond.minjun.strain = 0;
    return { up, start, still, over: line({ strain: 3 }, 'minjun', true), T: gb.STORY.arcUi };
  }, TODAY);
  expect(r.up).toContain('서운해 보여요');
  expect(r.start).toContain('서먹해졌어요');
  expect(r.still).toBe(r.T.tenseNow);
  expect(r.over).toContain('화해했어요');
});

test('출근 인사는 하루 걸러 만나도 모든 줄이 돌고, 친구로 정한 사이는 설레는 줄을 쓰지 않는다', async ({ page }) => {
  const r = await page.evaluate(() => {
    const { gb, sv } = window.__arc(), A = gb.arc, pool = ['a', 'b', 'c', 'd'], got: string[] = [];
    for (let k = 0; k < pool.length; k++) { sv.day = 1 + 2 * (k % 2); got.push(A.dailyLine('daeheon', 'hello', pool)); }
    const other = [A.dailyLine('taebeom', 'hello', pool), A.dailyLine('daeheon', 'start', pool), A.dailyLine('daeheon', 'start', [])];
    sv.aff.minjun = 999; const love = A.lineState('minjun').stage; sv.route.minjun = 'friend';
    return { got, other, love, friend: A.lineState('minjun').stage };
  });
  expect(r.got).toEqual(['a', 'b', 'c', 'd']);
  expect(r.other).toEqual(['a', 'a', '']);
  expect([r.love, r.friend]).toEqual([3, 2]);
});

test('광식의 진실은 열리면 먼저 뽑히고, 본 뒤에는 옛 사장 장면이 닫힌다', async ({ page }) => {
  const r = await page.evaluate(() => {
    const { gb, sv } = window.__arc(), here = ['gwangsik', 'gwancheol'], id = () => { const e = gb.arc.pickEns('card', here); return e && e.id; };
    sv.seen.gwangsik = 9; for (let k = 1; k <= 9; k++) sv.seenAt['gwangsik' + k] = k;
    sv.pair['gwancheol|gwangsik'] = { bond: 10, rival: 10 }; sv.week = 9; sv.day = 2;
    const all: (string | null)[] = [], first = id();
    if (first) { sv.ensSeen[first] = 1; sv.seenAt[first] = -99; }
    for (let k = 0; k < 30; k++) { const x = id(); if (!x) break; all.push(x); sv.ensSeen[x] = 1; sv.seenAt[x] = -99; }
    return { first, all };
  });
  expect(r.first).toBe('ens_gs_truth');
  expect(r.all).not.toContain('ens_old_boss');
  expect(r.all).not.toContain('ens_sorry_ten_years');
});

test('노래방 회식은 호프집에서 열리고, 그 자리에서 말한 크루 옆에 앉을 수 있다', async ({ page }) => {
  const errors = watchErrors(page);
  const r = await page.evaluate(() => {
    const { gb, sv } = window.__arc();
    sv.inc.count.hoesik = 2; sv.today = null; gb.ensurePlan(); gb.forceIncident('hoesik');
    gb.G.state.sum = { partner: 'minjun', rider: 'taebeom', grade: 'A', len: 'normal', week: sv.week, day: sv.day, plan: gb.ensurePlan() };
    gb.arc.startHoesik();
    const vn = gb.G.state.vn, seats = vn.nodes.filter(n => n.c).map(n => n.c!.map(o => o.t));
    return { ens: sv.ensSeen.ens_karaoke || 0, place: vn.place, hof: gb.STORY.incidents.hoesik.editions.find(e => e.id === 'hof')!.place, text: JSON.stringify(vn.nodes), seats };
  });
  expect(r.ens).toBe(1);
  expect(r.place).toBe(r.hof);
  expect(r.text).not.toContain('조금 늦게 들어서니');
  expect(r.seats.some(s => s.length === 3 && s.every(t => t.includes('옆에 앉는다')))).toBe(true);
  expectNoErrors(errors);
});

test('화해 장면이 끝나면 고른 말과 상관없이 서운함이 0 이 되고 더는 서먹하지 않다', async ({ page }) => {
  const r = await page.evaluate(({ crews, fight }) => crews.map(c => {
    const { gb, sv, quarrel } = window.__arc();
    quarrel(c, fight); sv.bond[c].strain = 8; gb.arc.finishScene(c + '_rd4', null, []);
    return { c, strain: sv.bond[c].strain, line: gb.arc.strainLine({ strain: 8 }, c, true) };
  }), { crews: CREWS, fight: FIGHT });
  for (const x of r) { expect(x.strain, x.c).toBe(0); expect(x.line, x.c).toContain('화해했어요'); }
});

test('서먹한 동안의 귀띔은 그 크루의 줄이 먼저다', async ({ page }) => {
  const r = await page.evaluate(() => {
    const { gb, sv } = window.__arc(), hint = (c: string) => gb.arc.nextHint(c);
    for (const c of ['daeheon', 'taebeom', 'gwangsik', 'seongdo']) sv.bond[c].strain = 6;
    const own = ['daeheon', 'taebeom', 'gwangsik'].map(hint), common = hint('seongdo');
    sv.route.daeheon = 'dating'; sv.partner = 'daeheon'; sv.partnerSince = 1;
    return { own, common, dating: hint('daeheon') };
  });
  for (const t of r.own) expect(t).not.toBe(r.common);
  expect(r.dating).toBe(r.common); // 사귀는 사이의 다툼은 화해 장면이 따로 있다
});
