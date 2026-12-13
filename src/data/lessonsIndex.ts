import { Lesson } from '../types';
import { SEERAH_LESSONS } from './seerahLessons';
import { HISTORY_LESSONS, BATTLES_LESSONS } from './historyAndBattlesLessons';
import { PERSONALITIES_LESSONS } from './personalitiesLessons';

export const ALL_LESSONS: Lesson[] = [
  ...SEERAH_LESSONS,
  ...HISTORY_LESSONS,
  ...BATTLES_LESSONS,
  ...PERSONALITIES_LESSONS,
];

export { SEERAH_LESSONS, HISTORY_LESSONS, BATTLES_LESSONS, PERSONALITIES_LESSONS };
