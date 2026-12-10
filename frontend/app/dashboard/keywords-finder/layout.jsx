import { getPageMetadata } from '@/lib/pageSeo';

export async function generateMetadata() {
  return getPageMetadata('keywords-finder');
}

export default function Layout({ children }) {
  return children;
}
