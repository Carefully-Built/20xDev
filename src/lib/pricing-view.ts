import { PRICING_TIERS } from '@/config/pricing';

export interface PricingPlan {
  readonly id: string;
  readonly label: string;
  readonly priceLabel: string;
  readonly period: string;
  readonly inclusions: readonly string[];
  readonly ctaLabel: string;
  readonly highlighted: boolean;
  readonly oneTime: boolean;
}

/**
 * Structural on purpose: a replaced `src/config/pricing.ts` may declare a
 * narrower `interval` and still satisfy it.
 */
export interface PricingTierInput {
  readonly name: string;
  readonly priceEur: number;
  readonly interval: string;
  readonly highlights: readonly string[];
  readonly cta: string;
  readonly highlighted?: boolean;
}

const PERIOD_LABELS: Readonly<Record<string, string>> = {
  month: 'per month',
  once: 'one-time payment',
  year: 'per year',
};

export function toPricingPlan(tier: PricingTierInput): PricingPlan {
  return {
    ctaLabel: tier.cta,
    highlighted: tier.highlighted ?? false,
    id: tier.name.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-'),
    inclusions: tier.highlights,
    label: tier.name,
    oneTime: tier.interval === 'once',
    period: PERIOD_LABELS[tier.interval] ?? '',
    priceLabel: `${String(tier.priceEur)}€`,
  };
}

/** The highlighted plan, or the first one. */
export function pickFeaturedPlan(plans: readonly PricingPlan[]): PricingPlan | undefined {
  return plans.find((plan) => plan.highlighted) ?? plans[0];
}

export const pricingPlans: readonly PricingPlan[] = PRICING_TIERS.map((tier) =>
  toPricingPlan(tier),
);

const featuredPlan: PricingPlan | undefined = pickFeaturedPlan(pricingPlans);

/** A single one-time offer gets the launch-deal page; anything else gets the tier grid. */
export const launchDeal: PricingPlan | undefined =
  pricingPlans.length === 1 && featuredPlan?.oneTime ? featuredPlan : undefined;
