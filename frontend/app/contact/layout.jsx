import { getPageMetadata } from '@/lib/pageSeo';

export async function generateMetadata() {
  return getPageMetadata('contact');
}

export default function Layout({ children }) {
  return children;
}
