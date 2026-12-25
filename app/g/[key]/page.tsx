import type { Metadata } from 'next';
import GalleryApp from '@/components/gallery/GalleryApp';

export const metadata: Metadata = {
  title: "Je foto's",
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default async function ClientGalleryPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  return <GalleryApp shareKey={key} />;
}
