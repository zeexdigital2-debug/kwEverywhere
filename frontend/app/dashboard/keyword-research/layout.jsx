import { getPageMetadata } from '@/lib/pageSeo';

export async function generateMetadata() {
  return getPageMetadata('keyword-research');
}

export default function Layout({ children }) {
  return children;
}
