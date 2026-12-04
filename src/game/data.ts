// 3단계 데이터(data/*.json)를 타입을 붙여 내놓는다. 규칙(src/game/*.ts)은 이것을 직접 읽지 않고 인자로 받는다:
// 게임 쪽(shop/, scenes/, save/)과 테스트가 여기서 꺼내 넘긴다. 모양이 맞는지는 tools/content/validate.ts 의 validateGrowthData 가
// npm run check:content 와 단위 테스트에서 본다 (JSON 의 글자 값은 TypeScript 가 좁혀 주지 않으므로 타입은 여기서 한 번 붙인다).
import progression from '../../data/progression.json';
import shop from '../../data/shop.json';
import incidents from '../../data/incidents.json';
import difficulty from '../../data/difficulty.json';
import crewSkills from '../../data/crew-skills.json';
import bonds from '../../data/bonds.json';
import type { BondTables } from './bond';
import type { CrewSkillData, DifficultyData, IncidentData, ProgressionData, ShopData } from './growth-types';

/** 직급, 숙련, 급여, 근무 길이, 오늘의 목표. */
export const PROGRESSION = progression as unknown as ProgressionData;
/** 지갑으로 사는 것. */
export const SHOP = shop as unknown as ShopData;
/** 사건 엔진의 규칙과 사건 정의. */
export const INCIDENTS = incidents as unknown as IncidentData;
/** 난이도. */
export const DIFFICULTY = difficulty as unknown as DifficultyData;
/** 크루의 특기·약점·궁합·호흡, 라이더의 배달 방식. */
export const CREW_SKILLS = crewSkills as unknown as CrewSkillData;

/** 규칙에 한꺼번에 넘기는 데이터 묶음. */
export interface GrowthData { progression: ProgressionData; shop: ShopData; incidents: IncidentData; difficulty: DifficultyData; crew: CrewSkillData }
/** 게임이 쓰는 데이터 묶음. */
export const GROWTH: GrowthData = { progression: PROGRESSION, shop: SHOP, incidents: INCIDENTS, difficulty: DIFFICULTY, crew: CREW_SKILLS };

/** 4단계 관계 엔진의 표 (크루별 배분, 답 장면 조건, 크루 사이 처음 값, 이관 보정 표시, 재등장 간격). */
export const BONDS = bonds as unknown as BondTables;
