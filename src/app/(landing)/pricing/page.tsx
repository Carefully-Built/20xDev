import { LaunchDeal } from './_components/launch-deal';
import { PlanGrid } from './_components/plan-grid';

import type { Metadata } from 'next';

import { siteConfig } from '@/config/site';
import { launchDeal, pricingPlans } from '@/lib/pricing-view';

export const metadata: Metadata = {
  title: 'Pricing',
  description: launchDeal
    ? `Temporary pricing for ${siteConfig.name}: lifetime deal access for ${launchDeal.priceLabel}.`
    : `Plans and pricing for ${siteConfig.name}.`,
};

export default function PricingPage(): React.ReactElement {
  return launchDeal ? <LaunchDeal plan={launchDeal} /> : <PlanGrid plans={pricingPlans} />;
}
