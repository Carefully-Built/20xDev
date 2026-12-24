import { describe, expect, test } from 'vitest';

import { isLightOnlyPath } from '@/lib/light-only-paths';
import { pickFeaturedPlan, toPricingPlan } from '@/lib/pricing-view';

const free = { name: 'Free', priceEur: 0, interval: 'month', highlights: ['One'], cta: 'Start' };
const pro = { ...free, name: 'Pro Plus', priceEur: 19, highlighted: true };

describe('pricing view', () => {
  test('derives display values from a tier', () => {
    expect(toPricingPlan(pro)).toMatchObject({
      id: 'pro-plus',
      oneTime: false,
      period: 'per month',
      priceLabel: '19€',
    });
  });

  test('features the highlighted plan, then the first, and accepts none', () => {
    const plans = [free, pro].map((tier) => toPricingPlan(tier));
    expect(pickFeaturedPlan(plans)?.label).toBe('Pro Plus');
    expect(pickFeaturedPlan(plans.slice(0, 1))?.label).toBe('Free');
    expect(pickFeaturedPlan([])).toBeUndefined();
  });
});

describe('light-only paths', () => {
  test('covers the marketing site only', () => {
    expect(isLightOnlyPath('/', true)).toBe(true);
    expect(isLightOnlyPath('/blog/post', true)).toBe(true);
    expect(isLightOnlyPath('/dashboard', true)).toBe(false);
    expect(isLightOnlyPath('/login', true)).toBe(false);
  });

  test('covers only the contact page when the marketing site is off', () => {
    expect(isLightOnlyPath('/', false)).toBe(false);
    expect(isLightOnlyPath('/pricing', false)).toBe(false);
    expect(isLightOnlyPath('/contact', false)).toBe(true);
  });
});
