'use client';

import { useEffect } from 'react';

/** Switches the landing header to its solid style once the hero scrolls away. */
export function LandingHeaderObserver(): null {
  useEffect(() => {
    const root = document.documentElement;
    const hero = document.querySelector('[data-landing-hero]');

    if (!hero) {
      root.dataset.landingHeaderSolid = 'true';
      return () => {
        delete root.dataset.landingHeaderSolid;
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        root.dataset.landingHeaderSolid = entry?.isIntersecting ? 'false' : 'true';
      },
      { threshold: 0.12 },
    );

    observer.observe(hero);

    return () => {
      observer.disconnect();
      delete root.dataset.landingHeaderSolid;
    };
  }, []);

  return null;
}
