'use client';

import { useState } from 'react';
import Header from './Header';
import Dialog from './Dialog';
import ShootForm from './ShootForm';
import type { Shoot } from './types';
import { FILTERS, STATUS, STATUS_ORDER, statusOf } from './utils';
import { formatDateLong, photoName, shootCover } from '@/lib/photos';

interface Props {
  shoots:           Shoot[];
  photographerName: string;
  onOpen:           (shoot: Shoot) => void;
  onCreated:        (shoot: Shoot) => void;
  onLogout:         () => void;
}

export default function Dashboard({ shoots, photographerName, onOpen, onCreated, onLogout }: Props) {
  const [filterId, setFilterId] = useState('open');
  const [creating, setCreating] = useState(false);

  const filter  = FILTERS.find(f => f.id === filterId)!;
  const visible = shoots
    .filter(s => filter.statuses.includes(statusOf(s)))
    .sort((a, b) => STATUS_ORDER.indexOf(statusOf(a)) - STATUS_ORDER.indexOf(statusOf(b)));
  const featured = visible.find(s => statusOf(s) === 'binnen');

  return (
    <div>
      <Header name={photographerName} onLogout={onLogout} />
      <main className="max-w-[1184px] mx-auto px-4 sm:px-8 pt-10 pb-16 flex flex-col gap-9">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-serif text-5xl">Je shoots</h1>
          <button className="knop-goud" onClick={() => setCreating(true)}>Nieuwe shoot</button>
        </div>

        <div role="group" aria-label="Filter shoots op status" className="flex flex-wrap gap-2">
          {FILTERS.map(f => (
            <button
              key={f.id}
              aria-pressed={f.id === filterId}
              onClick={() => setFilterId(f.id)}
              className={`min-h-[44px] px-4 rounded border text-sm font-medium transition-colors ${
                f.id === filterId ? 'bg-white border-white text-velaro-bg' : 'border-line hover:border-white/60'
              }`}
            >
              {f.label} ({shoots.filter(s => f.statuses.includes(statusOf(s))).length})
            </button>
          ))}
        </div>

        {visible.length === 0 && (
          <p className="py-12 text-soft">
            {shoots.length === 0 ? 'Je hebt nog geen shoots. Begin met "Nieuwe shoot".' : 'Er zijn nu geen shoots met deze status.'}
          </p>
        )}

        {featured && <Featured shoot={featured} onOpen={() => onOpen(featured)} />}

        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-5 gap-y-7">
          {visible.filter(s => s !== featured).map(s => {
            const status = STATUS[statusOf(s)];
            return (
              <button key={s.id} onClick={() => onOpen(s)} className="group text-left flex flex-col gap-3 min-w-0">
                <Cover url={shootCover(s)} className="w-full aspect-[3/2] rounded group-hover:opacity-90 transition-opacity" />
                <span className="flex flex-col gap-0.5">
                  <span className="text-[17px] font-medium truncate">{s.name}</span>
                  <span className="text-sm text-soft">{[s.clientName, formatDateLong(s.date)].filter(Boolean).join(', ')}</span>
                  <span className={`flex items-center gap-2 text-sm ${status.text}`}>
                    <span aria-hidden="true" className={`w-2 h-2 rounded-full ${status.dot}`} />{status.label}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </main>

      {creating && (
        <Dialog title="Nieuwe shoot" onClose={() => setCreating(false)}>
          <ShootForm onSaved={onCreated} />
        </Dialog>
      )}
    </div>
  );
}

function Cover({ url, className }: { url?: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt="" loading="lazy" className={`object-cover ${className}`} /> : <span className={`block bg-velaro-surf2 ${className}`} />;
}

function Featured({ shoot, onOpen }: { shoot: Shoot; onOpen: () => void }) {
  const total = shoot.selections.length;
  return (
    <section className="flex flex-wrap rounded-md overflow-hidden bg-velaro-surf2">
      <div className="relative flex-1 basis-[340px] min-h-[260px]">
        <Cover url={shootCover(shoot)} className="absolute inset-0 w-full h-full" />
      </div>
      <div className="flex-1 basis-[420px] min-w-0 p-8 flex flex-col justify-center gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-velaro-gold font-semibold">Te beoordelen</span>
          <h2 className="font-serif text-4xl leading-tight">{shoot.name}</h2>
          <span className="text-soft">{shoot.clientName} koos {total} van de {shoot.photos.length} foto&apos;s</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {shoot.selections.slice(0, 6).map(url => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={url} src={url} alt={photoName(shoot, url)} className="w-[60px] h-[60px] rounded-sm object-cover" />
          ))}
          {total > 6 && <span className="pl-2 text-soft">en {total - 6} meer</span>}
        </div>
        <button className="knop-goud self-start" onClick={onOpen}>Bekijk selectie</button>
      </div>
    </section>
  );
}
