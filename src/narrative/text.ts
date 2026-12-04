// 대사 안의 {name} 채우기
import type { Loose } from '../core/types';
import { G } from '../core/globals';
export function fill(s: Loose) { return s.replace(/\{name\}/g, G.state.save.name); }
