import { getPageMetadata } from '@/lib/pageSeo';

export async function generateMetadata() {
  return getPageMetadata('local-keywords');
}

export default function Layout({ children }) {
  return children;
}
