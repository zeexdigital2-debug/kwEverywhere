import { getPageMetadata } from '@/lib/pageSeo';

export async function generateMetadata() {
  return getPageMetadata('remove-metadata');
}

export default function Layout({ children }) {
  return children;
}
