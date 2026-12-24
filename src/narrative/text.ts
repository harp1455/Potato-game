// 대사 안의 {name}(+조사), {partner}(+조사), {weeks}, {weeksDone} 채우기 (design/gdd/relationships.md 부록 C, C-11)
import type { Loose } from '../core/types';
import { G } from '../core/globals';
import { STORY } from '../content/index';
import { today } from '../relationship/bonds';
import { tune } from '../config';
import { fillWith } from '../game/fill';

/** 지금 저장으로 채운다. */
export function fill(s: Loose) {
  const sv: Loose = G.state.save;
  if (!/\{(partner|weeks|name[^}])/.test(s)) return s.replace(/\{name\}/g, sv.name);
  const p = sv.partner && STORY.crew[sv.partner] ? STORY.crew[sv.partner].name : null;
  const wd = (tune as Loose).weekDays || 5, done = sv.partnerSince ? Math.floor((today() - sv.partnerSince) / wd) : 0;
  return fillWith(s, sv.name, p, Math.max(1, done + 1), Math.max(1, done));
}
