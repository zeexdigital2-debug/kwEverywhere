import { getPageMetadata } from '@/lib/pageSeo';

export async function generateMetadata() {
  return getPageMetadata('geotag');
}

export default function Layout({ children }) {
  return children;
}
