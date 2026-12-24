import { Check } from 'lucide-react';
import Link from 'next/link';

import type { PricingPlan } from '@/lib/pricing-view';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface PlanGridProps {
  readonly plans: readonly PricingPlan[];
}

function PlanCard({ plan }: { readonly plan: PricingPlan }): React.ReactElement {
  return (
    <article
      className={cn(
        'bg-card text-card-foreground flex flex-col gap-6 rounded-lg border p-6',
        plan.highlighted && 'border-primary',
      )}
    >
      <div>
        <h2 className="text-lg font-medium">{plan.label}</h2>
        <p className="mt-2 text-3xl font-bold">{plan.priceLabel}</p>
        <p className="text-muted-foreground text-sm">{plan.period}</p>
      </div>
      <ul className="flex-1 space-y-2 text-sm">
        {plan.inclusions.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <Check aria-hidden className="mt-0.5 size-4 shrink-0" />
            {item}
          </li>
        ))}
      </ul>
      <Button asChild className="h-11" variant={plan.highlighted ? 'default' : 'outline'}>
        <Link href="/signup">{plan.ctaLabel}</Link>
      </Button>
    </article>
  );
}

export function PlanGrid({ plans }: PlanGridProps): React.ReactElement {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-32 pb-24 sm:px-6 lg:px-8">
      <h1 className="text-center text-3xl font-bold">Pricing</h1>
      <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} />
        ))}
      </div>
    </section>
  );
}
