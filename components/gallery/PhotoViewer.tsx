'use client';

import { useEffect, useRef } from 'react';
import WatermarkedImage from './WatermarkedImage';

interface Props {
  photos:   { url: string; name: string }[];
  index:    number;
  chosen:   boolean;
  onNav:    (index: number) => void;
  onToggle: () => void;
  onClose:  () => void;
}

const SQUARE = 'shrink-0 w-[54px] h-[54px] rounded border border-line flex items-center justify-center';

export default function PhotoViewer({ photos, index, chosen, onNav, onToggle, onClose }: Props) {
  const ref    = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const photo  = photos[index];
  const go     = (dir: number) => onNav((index + dir + photos.length) % photos.length);

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={photo.name}
      onCancel={e => { e.preventDefault(); onClose(); }}
      onKeyDown={e => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); }}
      className="fixed inset-0 m-0 w-screen h-dvh max-w-none max-h-none bg-black text-white p-0"
    >
      <div className="h-full flex flex-col">
        <div className="shrink-0 flex items-center justify-between pl-5 pr-2 py-3">
          <div aria-live="polite">
            <p className="font-medium">{photo.name}</p>
            <p className="text-sm text-soft">{index + 1} van {photos.length}</p>
          </div>
          <button onClick={onClose} aria-label="Sluiten" className="w-12 h-12 flex items-center justify-center">
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 5L19 19M19 5L5 19" /></svg>
          </button>
        </div>
        <div
          className="flex-1 min-h-0 touch-pan-y"
          onTouchStart={e => { touchX.current = e.touches.length === 1 ? e.touches[0].clientX : null; }}
          onTouchEnd={e => {
            if (touchX.current === null) return;
            const delta = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(delta) > 40) go(delta < 0 ? 1 : -1);
          }}
        >
          <WatermarkedImage key={photo.url} src={photo.url} alt={photo.name} className="w-full h-full object-contain" />
        </div>
        <div className="shrink-0 px-4 pt-4 pb-[max(24px,env(safe-area-inset-bottom))] flex items-center justify-center gap-2.5">
          <button onClick={() => go(-1)} aria-label="Vorige foto" className={SQUARE}><Arrow d="15 5 8 12 15 19" /></button>
          <button
            onClick={onToggle}
            aria-pressed={chosen}
            className={`flex-1 max-w-[320px] min-h-[54px] rounded border border-velaro-gold font-semibold ${chosen ? 'bg-velaro-gold text-velaro-bg' : 'text-velaro-gold'}`}
          >
            {chosen ? 'Gekozen' : 'Kies deze foto'}
          </button>
          <button onClick={() => go(1)} aria-label="Volgende foto" className={SQUARE}><Arrow d="9 5 16 12 9 19" /></button>
        </div>
      </div>
    </dialog>
  );
}

function Arrow({ d }: { d: string }) {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points={d} /></svg>;
}
