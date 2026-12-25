'use client';

import { useEffect, useRef, ReactNode } from 'react';

export default function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  // showModal regelt de focus, de Escape-toets en het blokkeren van de pagina erachter.
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      className="w-[calc(100%-32px)] max-w-[520px] rounded-md border border-line/70 bg-velaro-surf2 text-white p-0 backdrop:bg-black/75"
    >
      <div className="p-7 flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-serif text-[32px] leading-tight">{title}</h2>
          <button onClick={onClose} aria-label="Sluiten" className="w-11 h-11 -mr-2 flex items-center justify-center">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 5L19 19M19 5L5 19" /></svg>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
