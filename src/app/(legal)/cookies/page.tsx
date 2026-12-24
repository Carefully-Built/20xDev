import { LegalDocumentClient } from '../legal-document-client';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cookie Policy',
};

export default function CookiesPage(): React.ReactElement {
  return <LegalDocumentClient type="cookies" />;
}
