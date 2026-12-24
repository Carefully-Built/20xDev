import { permanentRedirect } from 'next/navigation';

/** Former address of the cookie policy. */
export default function CookiePolicyPage(): never {
  permanentRedirect('/cookies');
}
