'use client';

import { usePathname } from 'next/navigation';
import { ThemeProvider } from 'next-themes';
import { NuqsAdapter } from 'nuqs/adapters/next/app';

import type { ReactNode } from 'react';

import { isLightOnlyPath } from '@/lib/light-only-paths';

export { OrganizationProvider, useOrganization } from './organization-provider';
export { UserProvider, useUser } from './user-provider';
export { ConvexClientProvider } from './convex-provider';

interface ProvidersProps {
  readonly children: ReactNode;
}

export const Providers = ({ children }: ProvidersProps): React.ReactElement => {
  const pathname = usePathname();

  return (
    <NuqsAdapter>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
        forcedTheme={isLightOnlyPath(pathname) ? 'light' : undefined}
      >
        {children}
      </ThemeProvider>
    </NuqsAdapter>
  );
};
