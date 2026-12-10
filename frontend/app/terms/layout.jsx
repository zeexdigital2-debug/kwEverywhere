import { getPageMetadata } from '@/lib/pageSeo';

export async function generateMetadata() {
  return getPageMetadata('terms');
}

export default function Layout({ children }) {
  return children;
}
