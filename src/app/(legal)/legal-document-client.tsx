'use client';

import {
  LegalDocument,
  privacyPolicyText,
  termsAndConditionsText,
} from '@carefully-built/saas-kit/legal-ui';

import { cookiePolicyText } from './cookie-policy-text';

import { BrandLogo } from '@/components/shared/brand-logo';
import { siteConfig } from '@/config/site';

type LegalDocumentType = 'cookies' | 'privacy' | 'terms';

interface LegalDocumentClientProps {
  readonly type: LegalDocumentType;
}

const legalDocuments = {
  cookies: { title: 'Cookie Policy', content: cookiePolicyText },
  privacy: { title: 'Privacy Policy', content: privacyPolicyText },
  terms: { title: 'Terms and Conditions', content: termsAndConditionsText },
} satisfies Record<LegalDocumentType, { title: string; content: string }>;

/** The kit's standard texts name its own brand; show the configured one instead. */
function applyBrand(content: string): string {
  return content
    .replaceAll('hello@20xdev.com', siteConfig.email)
    .replaceAll('20xDev', siteConfig.companyName);
}

function Logo(): React.ReactElement {
  return <BrandLogo width={162} height={36} className="h-8 w-auto object-contain sm:h-9" />;
}

export function LegalDocumentClient({ type }: LegalDocumentClientProps): React.ReactElement {
  const document = legalDocuments[type];

  return (
    <LegalDocument
      classes={{ content: 'text-foreground' }}
      content={applyBrand(document.content)}
      logo={<Logo />}
      title={document.title}
    />
  );
}
