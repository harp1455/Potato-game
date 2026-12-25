// 매점 물건의 표식 (src/render/goods.ts): 이모지 대신 직접 그린 그림이라, 물건을 새로 넣고 표식을 빠뜨리면 빈 칸이 된다.
import { describe, expect, it, vi } from 'vitest';

import SHOP from '../../data/shop.json';

// 그리기 모듈은 화면(document)을 찾는다. 여기서는 목록만 보므로 빈 것으로 갈음한다.
vi.mock('../../src/core/screen', () => ({ ctx: {} }));
vi.mock('../../src/render/art', () => ({ UI: {} }));
vi.mock('../../src/render/tokens', () => ({ LW: {}, R: {} }));

const { GOODS_IDS } = await import('../../src/render/goods');

/** 매점 목록과 큰 목표 카드에 표식이 놓이는 물건들 (꾸미기는 색 견본이 따로 있어 뺀다). */
const SHOWN = [SHOP.snacks.items, [SHOP.treat], SHOP.gifts.items, SHOP.gear, SHOP.savings, [SHOP.nestEgg]]
  .flat().map(it => it.id);

describe('GOODS_IDS', () => {
  it('has a mark for every item the shop lists', () => {
    expect(SHOWN.filter(id => !GOODS_IDS.includes(id))).toEqual([]);
  });
  it('has no mark left over from an item that was removed', () => {
    expect(GOODS_IDS.filter(id => !SHOWN.includes(id))).toEqual([]);
  });
});
