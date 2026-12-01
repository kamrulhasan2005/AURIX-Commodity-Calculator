import { describe, expect, it } from 'vitest';
import {
  GRAMS_PER_BHORI,
  bhoriPriceToGramPrice,
  calculateMetalPrice,
  componentsToGrams,
  convertUnitValue,
  gramPriceToBhoriPrice,
  gramsToDecomposed,
  gramsToUnit,
  unitToGrams,
} from './weight';

describe('Bangladesh Jewellery Weight Engine', () => {
  it('converts 1 Bhori accurately to 16 Ana, 96 Roti, 960 Point, and 11.664 Grams', () => {
    const res = convertUnitValue(1, 'bhori');
    expect(res.grams).toBe(GRAMS_PER_BHORI);
    expect(res.bhori).toBe(1);
    expect(res.ana).toBe(16);
    expect(res.roti).toBe(96);
    expect(res.point).toBe(960);
    expect(res.decomposed).toEqual({ bhori: 1, ana: 0, roti: 0, point: 0, remainderPoints: 0 });
  });

  it('converts 1 Ana to 6 Roti, 60 Point, and 0.729 Grams', () => {
    const res = convertUnitValue(1, 'ana');
    expect(res.roti).toBe(6);
    expect(res.point).toBe(60);
    expect(res.grams).toBe(0.729);
    expect(res.bhori).toBe(0.0625);
  });

  it('converts 1 Roti to 10 Point and 0.1215 Grams', () => {
    const res = convertUnitValue(1, 'roti');
    expect(res.point).toBe(10);
    expect(res.grams).toBe(0.1215);
    expect(res.bhori).toBeCloseTo(1 / 96, 6);
  });

  it('converts 960 Point back to exactly 1 Bhori and 11.664 Grams', () => {
    const res = convertUnitValue(960, 'point');
    expect(res.bhori).toBe(1);
    expect(res.grams).toBe(11.664);
  });

  it('converts 11.664 Grams back to exactly 1 Bhori', () => {
    expect(gramsToUnit(11.664, 'bhori')).toBe(1);
    expect(gramsToDecomposed(11.664)).toEqual({
      bhori: 1,
      ana: 0,
      roti: 0,
      point: 0,
      remainderPoints: 0,
    });
  });

  it('combines mixed traditional components accurately without rounding drift', () => {
    const grams = componentsToGrams({ bhori: 2, ana: 8, roti: 3, point: 5 });
    const back = gramsToDecomposed(grams);
    expect(back).toEqual({ bhori: 2, ana: 8, roti: 3, point: 5, remainderPoints: 0 });
    expect(unitToGrams(2.5, 'bhori')).toBe(29.16);
  });

  it('handles zero and negative inputs safely without NaN', () => {
    expect(convertUnitValue(-5, 'bhori').grams).toBe(0);
    expect(componentsToGrams({ bhori: -2, ana: 0, roti: 0, point: 0 })).toBe(0);
    expect(calculateMetalPrice(-10, 5000)).toBe(0);
    expect(bhoriPriceToGramPrice(-100)).toBe(0);
  });

  it('carries over cleanly when fractional points round to 10 (1 roti)', () => {
    // 0.121499 grams is ~9.9999 points -> should carry cleanly to 1 roti, 0 point
    expect(gramsToDecomposed(0.121499)).toEqual({
      bhori: 0,
      ana: 0,
      roti: 1,
      point: 0,
      remainderPoints: 0,
    });
  });

  it('converts Bhori and Gram prices accurately', () => {
    const gramPrice = bhoriPriceToGramPrice(116640);
    expect(gramPrice).toBe(10000);
    expect(gramPriceToBhoriPrice(10000)).toBe(116640);
    expect(calculateMetalPrice(11.664, gramPrice)).toBe(116640);
  });
});
