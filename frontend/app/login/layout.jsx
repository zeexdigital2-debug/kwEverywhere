import { getPageMetadata } from '@/lib/pageSeo';

export async function generateMetadata() {
  return getPageMetadata('login');
}

export default function Layout({ children }) {
  return children;
}
