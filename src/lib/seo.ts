import { profile } from '@/data/portfolio';

/**
 * Single source of truth for site metadata.
 *
 * Consumed twice:
 *  - `src/app/layout.tsx` builds the Next.js `Metadata` object (used by the
 *    React app at /desktop and every other Next route).
 *  - `src/app/api/shell/route.ts` renders the static HTML landing shell at `/`
 *    (which bypasses the Next layout, so it emits these tags by hand).
 */
export const siteUrl = profile.siteUrl;

export const seoTitle = 'Nischal Bhandari — Full Stack Developer & IT Professional';

export const seoDescription =
  'Windows XP themed portfolio of Nischal Bhandari — Full Stack Developer & IT Professional with 3+ years of experience in JavaScript, Angular, Python, Node.js and more.';

export const seoKeywords = [
  'Nischal Bhandari',
  'Full Stack Developer',
  'IT Professional',
  'Portfolio',
  'JavaScript',
  'Angular',
  'React',
  'Node.js',
  'Python',
];

export const ogDescription =
  'Windows XP themed portfolio of Nischal Bhandari — Full Stack Developer & IT Professional.';

export const ogSiteName = 'Nischal Bhandari Portfolio';

export const twitterTitle = 'Nischal Bhandari — Full Stack Developer';

export const ogImage = `${siteUrl}/api/og`;

export const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: profile.name,
  jobTitle: 'Full Stack Developer & IT Professional',
  url: siteUrl,
  email: profile.email,
  sameAs: [profile.github, profile.linkedin],
};
