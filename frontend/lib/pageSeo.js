const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_BACKEND_URL;
const API_BASE = rawApiUrl
  ? (rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`)
  : (typeof window !== 'undefined' ? '/api' : 'https://seo-keyword-research-api.onrender.com/api');

const DEFAULT_PAGE_SEO = {
  home: {
    title: 'KWEveryWhere - Free Keyword Intelligence & SERP Analytics',
    description: 'Full-stack SEO platform for keyword research, live SERP volume, CPC benchmarks, and domain authority metrics.'
  },
  about: {
    title: 'About | KWEverywhere',
    description: 'Learn about KWEverywhere, our free keyword research tools, browser extension, and mission to make SEO data accessible.'
  },
  contact: {
    title: 'Contact | KWEverywhere',
    description: 'Get in touch with the KWEverywhere team for support, feedback, partnerships, or product questions.'
  },
  privacy: {
    title: 'Privacy Policy | KWEverywhere',
    description: 'Read how KWEverywhere collects, uses, and protects your data across our web tools and Chrome extension.'
  },
  terms: {
    title: 'Terms of Service | KWEverywhere',
    description: 'Review the KWEverywhere Terms of Service governing use of our SEO keyword research tools and Chrome extension.'
  },
  login: {
    title: 'Login | KWEverywhere',
    description: 'Sign in to your KWEverywhere account to access keyword research history and SEO tools.'
  },
  signup: {
    title: 'Sign Up | KWEverywhere',
    description: 'Create a free KWEverywhere account to save keyword research history and use our SEO intelligence tools.'
  },
  dashboard: {
    title: 'Dashboard | KWEverywhere',
    description: 'Access KWEverywhere SEO tools for keyword research, competitor gap analysis, local keywords, and domain metrics.'
  },
  'keyword-research': {
    title: 'Keyword Research | KWEverywhere',
    description: 'Analyze search volume, CPC, competition, and keyword trends with the KWEverywhere Keyword Research tool.'
  },
  'keywords-finder': {
    title: 'Keywords Finder | KWEverywhere',
    description: 'Discover high-intent related keywords and long-tail search ideas with the KWEverywhere Keywords Finder.'
  },
  'local-keywords': {
    title: 'Local Keywords | KWEverywhere',
    description: 'Find location-targeted search keywords, local volume, and regional CPC metrics with KWEverywhere.'
  },
  'competitor-gap': {
    title: 'Competitor Gap | KWEverywhere',
    description: 'Uncover keyword opportunities your competitors rank for with the KWEverywhere Competitor Gap tool.'
  },
  'domain-metrics': {
    title: 'Domain Metrics | KWEverywhere',
    description: 'Check domain authority, page rank, and SEO performance metrics for any website with KWEverywhere.'
  },
  geotag: {
    title: 'Geotag Photos | KWEverywhere',
    description: 'Add or edit GPS EXIF geotag coordinates on images for local SEO optimization with KWEverywhere.'
  },
  'remove-metadata': {
    title: 'Remove Metadata | KWEverywhere',
    description: 'Strip EXIF and embedded metadata from photos quickly and privately in your browser with KWEverywhere.'
  },
  history: {
    title: 'History | KWEverywhere',
    description: 'Review and export your recent KWEverywhere keyword research queries and SEO tool lookups.'
  }
};

export async function getPageMetadata(key) {
  const fallback = DEFAULT_PAGE_SEO[key] || DEFAULT_PAGE_SEO.home;
  let settings = null;

  try {
    const res = await fetch(`${API_BASE}/content/settings`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(3000)
    });

    if (res.ok) {
      const json = await res.json();
      if (json && json.settings) {
        settings = json.settings;
      }
    }
  } catch (err) {
    // Fall back to code defaults on network or timeout errors
  }

  const pageEntry = settings?.pageSeo?.[key] || {};
  const globalSeo = settings?.seo || {};

  const customTitle = typeof pageEntry.title === 'string' ? pageEntry.title.trim() : '';
  const customDescription = typeof pageEntry.description === 'string' ? pageEntry.description.trim() : '';
  const ogImage = typeof pageEntry.ogImage === 'string' ? pageEntry.ogImage.trim() : '';

  const globalTitle = key === 'home' && typeof globalSeo.metaTitle === 'string' ? globalSeo.metaTitle.trim() : '';
  const globalDescription = key === 'home' && typeof globalSeo.metaDescription === 'string' ? globalSeo.metaDescription.trim() : '';

  const title = customTitle || globalTitle || fallback.title;
  const description = customDescription || globalDescription || fallback.description;

  const openGraph = {
    title,
    description,
    type: 'website',
    ...(ogImage ? { images: [ogImage] } : {})
  };

  const twitter = {
    card: ogImage ? 'summary_large_image' : 'summary',
    title,
    description,
    ...(ogImage ? { images: [ogImage] } : {})
  };

  return {
    title: { absolute: title },
    description,
    openGraph,
    twitter
  };
}
