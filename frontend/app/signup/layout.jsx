import { getPageMetadata } from '@/lib/pageSeo';

export async function generateMetadata() {
  return getPageMetadata('signup');
}

export default function Layout({ children }) {
  return children;
}
