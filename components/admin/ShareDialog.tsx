'use client';

import { useState } from 'react';
import Dialog from './Dialog';
import { copyText } from './utils';
import type { Shoot } from './types';

export default function ShareDialog({ shoot, onShared, onClose }: { shoot: Shoot; onShared: () => void; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/g/${shoot.shareToken}`;

  async function copy() {
    if (await copyText(link)) { setCopied(true); onShared(); }
  }

  if (!shoot.shareToken) {
    return (
      <Dialog title="Link delen" onClose={onClose}>
        <p className="text-soft">De links zijn nog niet actief. Voer eerst de databasewijziging uit (zie supabase/migrations) en laad de pagina opnieuw.</p>
      </Dialog>
    );
  }

  return (
    <Dialog title="Link delen" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <h3 className="font-semibold">Link voor {shoot.clientName}</h3>
        <p className="rounded border border-line/70 bg-velaro-bg px-4 py-3 break-all">{link}</p>
        <div className="flex flex-wrap gap-2.5">
          <button className="knop-goud flex-1 basis-44" onClick={copy}>{copied ? 'Link gekopieerd' : 'Kopieer link'}</button>
          <a
            className="knop flex-1 basis-44"
            href={`https://wa.me/?text=${encodeURIComponent(`Je foto's staan klaar: ${link}`)}`}
            target="_blank"
            rel="noreferrer"
            onClick={onShared}
          >
            Open WhatsApp
          </a>
        </div>
      </div>
      <p className="text-[15px] text-soft">
        Iedereen met deze link kan de foto&apos;s bekijken. Zodra {shoot.clientName} de keuze verstuurt, werkt de link niet meer.
      </p>
    </Dialog>
  );
}
