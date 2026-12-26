// Heart refills, Sasha's two included, and what one is worth. No Phaser here, so the sim can use it.
import type { Hero } from './heroes';

/** Sasha's: heart refills under another name, which nobody sells. */
export const FOODS = ['bread', 'potato'] as const;
export type Food = (typeof FOODS)[number];
export const isFood = (item: string): item is Food => FOODS.some((f) => f === item);

/** Hearts in a refill, or in a heart from treasure: Sasha gets twice as many. Always cap what you add at the most you can have. */
export const refillHearts = (hero: Hero) => (hero === 'sasha' ? 2 : 1);
/** What's in your bag as a run starts. */
export const startBag = (hero: Hero): Food[] => (hero === 'sasha' ? [...FOODS] : []);
