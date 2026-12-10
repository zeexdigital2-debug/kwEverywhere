import { getPageMetadata } from '@/lib/pageSeo';

export async function generateMetadata() {
  return getPageMetadata('privacy');
}

export default function Layout({ children }) {
  return children;
}
