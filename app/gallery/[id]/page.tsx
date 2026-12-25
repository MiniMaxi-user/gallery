import ClosedLink from '@/components/gallery/ClosedLink';

export const metadata = { title: 'Link vervallen', robots: { index: false } };

// Oude links met een (te raden) shootnummer geven geen toegang meer.
export default function OldGalleryPage() {
  return <ClosedLink title="Deze link is vervallen" text="Vraag je fotograaf om een nieuwe link." />;
}
