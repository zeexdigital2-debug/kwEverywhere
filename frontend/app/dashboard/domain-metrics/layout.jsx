import { getPageMetadata } from '@/lib/pageSeo';

export async function generateMetadata() {
  return getPageMetadata('domain-metrics');
}

export default function Layout({ children }) {
  return children;
}
