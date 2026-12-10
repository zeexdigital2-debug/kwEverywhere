import { getPageMetadata } from '@/lib/pageSeo';

export async function generateMetadata() {
  return getPageMetadata('competitor-gap');
}

export default function Layout({ children }) {
  return children;
}
