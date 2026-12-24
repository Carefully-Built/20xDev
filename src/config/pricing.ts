/**
 * Pricing tier configuration.
 *
 * Data only, so a project (or a script) can replace this file to change the
 * offer. Presentation lives in `src/lib/pricing-view.ts`, which accepts any
 * number of tiers.
 */

export interface PricingTier {
  name: string;
  priceEur: number;
  interval: 'month' | 'year' | 'once';
  highlights: readonly string[];
  cta: string;
  highlighted?: boolean;
}

export const PRICING_TIERS: readonly PricingTier[] = [
  {
    name: 'Lifetime access',
    priceEur: 79,
    interval: 'once',
    highlights: [
      'Full source code for the starter',
      'Auth, organizations, dashboard, files, and billing foundations',
      'Built-in stack for shipping B2B SaaS faster',
      'One-time payment, no subscription',
    ],
    cta: 'Get the 79€ deal',
    highlighted: true,
  },
];
