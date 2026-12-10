import { getPageMetadata } from '@/lib/pageSeo';

export async function generateMetadata() {
  return getPageMetadata('history');
}

export default function Layout({ children }) {
  return children;
}
