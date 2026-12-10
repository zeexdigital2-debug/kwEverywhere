import { getPageMetadata } from '@/lib/pageSeo';

export async function generateMetadata() {
  return getPageMetadata('about');
}

export default function Layout({ children }) {
  return children;
}
