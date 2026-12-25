'use client';

import { useState, FormEvent } from 'react';
import Header from './Header';
import Dialog from './Dialog';
import ShootForm from './ShootForm';
import ShareDialog from './ShareDialog';
import UploadDialog from './UploadDialog';
import { apiFetch, copyText, statusOf } from './utils';
import { albumCover, formatDateLong, photoName, shootCover } from '@/lib/photos';
import type { Shoot, Album } from './types';

interface Props {
  shoot:            Shoot;
  photographerName: string;
  onBack:           () => void;
  onLogout:         () => void;
  onUpdated:        (shoot: Shoot) => void;
  onDeleted:        () => void;
}

const STEPS = ["Foto's toegevoegd", 'Link gedeeld', 'Selectie binnen', 'Klaar'];
const STEP_OF = { leeg: 0, concept: 1, wacht: 2, binnen: 3, klaar: 4 };
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export default function ShootDetail({ shoot, photographerName, onBack, onLogout, onUpdated, onDeleted }: Props) {
  const [albumId, setAlbumId]       = useState<string | null>(null);
  const [dialog, setDialog]         = useState<'upload' | 'share' | 'edit' | null>(null);
  const [newAlbum, setNewAlbum]     = useState('');
  const [onlyChosen, setOnlyChosen] = useState(false);
  const [copied, setCopied]         = useState(false);
  const [error, setError]           = useState('');

  const status   = statusOf(shoot);
  const step     = STEP_OF[status];
  const albums   = shoot.albums ?? [];
  const album    = albums.find(a => a.id === albumId);
  const reviewed = status === 'binnen' || status === 'klaar';
  const chosen   = new Set(reviewed ? shoot.selections : []);
  const inView   = album ? album.photos : shoot.photos;
  const visible  = onlyChosen && reviewed ? inView.filter(p => chosen.has(p)) : inView;
  const cover    = album ? albumCover(album) : shootCover(shoot);

  async function run(action: () => Promise<void>) {
    setError('');
    try { await action(); } catch (err) { setError(err instanceof Error ? err.message : 'Opslaan mislukt'); }
  }

  const save = (patch: Record<string, unknown>) => run(async () => {
    onUpdated(await apiFetch(`/api/shoots/${shoot.id}`, { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify(patch) }));
  });
  const saveAlbums = (next: Album[]) => save({ albums: next });

  function createAlbum(e: FormEvent) {
    e.preventDefault();
    const name = newAlbum.trim();
    if (!name) return;
    const id = crypto.randomUUID();
    setNewAlbum('');
    saveAlbums([...albums, { id, name, photos: [] }]).then(() => setAlbumId(id));
  }

  function renameAlbum() {
    const name = album && prompt('Nieuwe naam van de map', album.name)?.trim();
    if (album && name) saveAlbums(albums.map(a => a.id === album.id ? { ...a, name } : a));
  }

  function deleteAlbum() {
    if (!album || !confirm(`Map "${album.name}" verwijderen? De foto's blijven staan bij "Alle foto's".`)) return;
    setAlbumId(null);
    saveAlbums(albums.filter(a => a.id !== album.id));
  }

  function movePhoto(url: string, target: string) {
    saveAlbums(albums.map(a => {
      const photos = a.photos.filter(p => p !== url);
      return a.id === target ? { ...a, photos: [...photos, url] } : { ...a, photos, coverPhoto: a.coverPhoto === url ? undefined : a.coverPhoto };
    }));
  }

  function makeCover(url: string) {
    if (album) saveAlbums(albums.map(a => a.id === album.id ? { ...a, coverPhoto: url } : a));
    else save({ coverPhoto: url });
  }

  function renamePhoto(url: string, value: string) {
    const name = value.trim();
    if (name && name !== photoName(shoot, url)) save({ photoNames: { ...shoot.photoNames, [url]: name } });
  }

  function deletePhoto(url: string) {
    if (!confirm(`${photoName(shoot, url)} verwijderen?`)) return;
    run(async () => {
      await apiFetch(`/api/shoots/${shoot.id}/photos`, { method: 'DELETE', headers: JSON_HEADERS, body: JSON.stringify({ url }) });
      onUpdated({
        ...shoot,
        photos: shoot.photos.filter(p => p !== url),
        albums: albums.map(a => ({ ...a, photos: a.photos.filter(p => p !== url) })),
      });
    });
  }

  function deleteShoot() {
    if (!confirm(`Shoot "${shoot.name}" en alle foto's verwijderen? Dit kan niet ongedaan worden gemaakt.`)) return;
    run(async () => {
      await apiFetch(`/api/shoots/${shoot.id}`, { method: 'DELETE' });
      onDeleted();
    });
  }

  async function copyNames() {
    if (await copyText(shoot.selections.map(p => photoName(shoot, p)).join('\n'))) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  }

  const folders = [
    { id: null as string | null, name: "Alle foto's", count: shoot.photos.length, cover: shootCover(shoot) },
    ...albums.map(a => ({ id: a.id as string | null, name: a.name, count: a.photos.length, cover: albumCover(a) })),
  ];

  return (
    <div>
      <Header name={photographerName} onHome={onBack} onLogout={onLogout} />
      <main className="max-w-[1184px] mx-auto px-4 sm:px-8 pt-7 pb-16 flex flex-col gap-7">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="flex flex-col items-start gap-1 min-w-0">
            <button onClick={onBack} className="min-h-[36px] text-sm text-soft hover:text-white">Terug naar shoots</button>
            <h1 className="font-serif text-[44px] leading-tight">{shoot.name}</h1>
            <span className="text-soft">{[shoot.clientName, formatDateLong(shoot.date)].filter(Boolean).join(', ')}</span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button className="knop" onClick={() => setDialog('edit')}>Bewerk</button>
            <button className="knop" onClick={() => setDialog('upload')}>Foto&apos;s toevoegen</button>
            {(status === 'concept' || status === 'wacht') && (
              <button className={status === 'concept' ? 'knop-goud' : 'knop'} onClick={() => setDialog('share')}>Link delen</button>
            )}
            {reviewed && <button className="knop" onClick={() => save({ selectionSubmitted: false, status: null })}>Zet link weer open</button>}
            {status === 'binnen' && <button className="knop-goud" onClick={() => save({ status: 'klaar' })}>Sluit af als klaar</button>}
          </div>
        </div>

        <ol aria-label="Status van deze shoot" className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {STEPS.map((label, i) => (
            <li
              key={label}
              aria-current={i === step - 1 ? 'step' : undefined}
              className={`border-t-[3px] pt-2.5 text-sm ${i < step ? 'border-velaro-gold' : 'border-white/20 text-soft'} ${i === step - 1 ? 'font-semibold' : ''}`}
            >
              {label}
            </li>
          ))}
        </ol>

        {error && <p role="alert" className="error-box">{error}</p>}

        <div className="flex flex-col md:flex-row gap-8 items-stretch md:items-start">
          <nav aria-label="Mappen" className="md:w-[264px] shrink-0 flex flex-col gap-0.5">
            {folders.map(f => (
              <button
                key={f.id ?? 'alle'}
                aria-pressed={f.id === (album?.id ?? null)}
                onClick={() => setAlbumId(f.id)}
                className={`min-h-[52px] pl-2 pr-3 rounded flex items-center gap-3 text-left ${f.id === (album?.id ?? null) ? 'bg-white/10 font-semibold' : 'hover:bg-white/5'}`}
              >
                {f.cover
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={f.cover} alt="" className="w-12 h-9 rounded-sm object-cover shrink-0" />
                  : <span className="w-12 h-9 rounded-sm bg-white/10 shrink-0" />}
                <span className="flex-1 truncate">{f.name}</span>
                <span className="text-sm font-normal text-soft">{f.count}</span>
              </button>
            ))}
            <form onSubmit={createAlbum} className="flex gap-2 mt-3">
              <input className="veld !h-11 min-w-0" aria-label="Naam van de nieuwe map" placeholder="Nieuwe map" value={newAlbum} onChange={e => setNewAlbum(e.target.value)} />
              <button className="knop !min-h-[44px] !px-3.5">Maak</button>
            </form>
          </nav>

          <section className="flex-1 min-w-0 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">{album?.name ?? "Alle foto's"}</h2>
                {inView.length > 0 && (
                  <p className="text-sm text-soft">Klik op een ster om de hoofdfoto van {album ? 'deze map' : 'de shoot'} te kiezen.</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {album && <button className="knop !min-h-[44px] !px-4 !text-sm" onClick={renameAlbum}>Hernoem map</button>}
                {album && <button className="knop !min-h-[44px] !px-4 !text-sm" onClick={deleteAlbum}>Verwijder map</button>}
                {reviewed && (
                  <>
                    <button
                      aria-pressed={onlyChosen}
                      onClick={() => setOnlyChosen(v => !v)}
                      className={`min-h-[44px] px-4 rounded border border-velaro-gold text-sm font-medium ${onlyChosen ? 'bg-velaro-gold text-velaro-bg' : 'text-velaro-gold'}`}
                    >
                      Alleen gekozen ({inView.filter(p => chosen.has(p)).length})
                    </button>
                    <button className="knop !min-h-[44px] !px-4 !text-sm" onClick={copyNames}>{copied ? 'Namen gekopieerd' : 'Kopieer namen'}</button>
                  </>
                )}
              </div>
            </div>

            {visible.length === 0 && (
              <div className="rounded border border-dashed border-line px-6 py-16 flex flex-col items-center gap-4 text-center">
                <span className="text-soft">{inView.length ? "Hier zijn geen foto's gekozen." : "Hier staan nog geen foto's."}</span>
                {!inView.length && <button className="knop-goud" onClick={() => setDialog('upload')}>Foto&apos;s toevoegen</button>}
              </div>
            )}

            <div className="grid grid-cols-[repeat(auto-fill,minmax(165px,1fr))] gap-x-3.5 gap-y-5">
              {visible.map(url => {
                const name = photoName(shoot, url);
                return (
                  <figure key={url} className="flex flex-col min-w-0">
                    <div className={`relative aspect-square rounded overflow-hidden bg-velaro-surf2 ${chosen.has(url) ? 'ring-2 ring-velaro-gold' : ''}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt={name} loading="lazy" className="w-full h-full object-cover" />
                      {chosen.has(url) && (
                        <span role="img" aria-label="Gekozen door de klant" className="absolute top-2.5 right-2.5 w-[30px] h-[30px] rounded-full bg-velaro-gold flex items-center justify-center">
                          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0B0B0D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                        </span>
                      )}
                      {url === cover ? (
                        <span className="absolute left-2 bottom-2 h-[30px] pl-2 pr-2.5 rounded bg-white text-velaro-bg text-[13px] font-semibold flex items-center gap-1.5"><Star filled />Hoofdfoto</span>
                      ) : (
                        <button onClick={() => makeCover(url)} title="Maak hoofdfoto" aria-label={`Maak ${name} de hoofdfoto`} className="group absolute left-0 bottom-0 w-[46px] h-[46px] flex items-center justify-center">
                          <span className="w-[30px] h-[30px] rounded bg-velaro-bg/75 group-hover:bg-velaro-bg flex items-center justify-center"><Star /></span>
                        </button>
                      )}
                    </div>
                    <input
                      key={name}
                      aria-label={`Naam van ${name}`}
                      defaultValue={name}
                      onBlur={e => renamePhoto(url, e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                      className="h-10 px-0.5 bg-transparent border-b border-white/15 text-sm outline-none focus:border-velaro-gold"
                    />
                    <div className="flex items-center gap-1 text-soft">
                      <select
                        aria-label={`Map van ${name}`}
                        value={albums.find(a => a.photos.includes(url))?.id ?? ''}
                        onChange={e => movePhoto(url, e.target.value)}
                        className="flex-1 min-w-0 h-10 bg-velaro-bg text-[13px] rounded"
                      >
                        <option value="">Geen map</option>
                        {albums.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                      </select>
                      {!reviewed && (
                        <button onClick={() => deletePhoto(url)} title="Verwijder foto" aria-label={`Verwijder ${name}`} className="w-10 h-10 flex items-center justify-center hover:text-red-300">
                          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
                        </button>
                      )}
                    </div>
                  </figure>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      {dialog === 'upload' && <UploadDialog shoot={shoot} albumId={album?.id ?? null} onUpdated={onUpdated} onClose={() => setDialog(null)} />}
      {dialog === 'share' && (
        <ShareDialog shoot={shoot} onShared={() => { if (!shoot.sharedAt) save({ shared: true }); }} onClose={() => setDialog(null)} />
      )}
      {dialog === 'edit' && (
        <Dialog title="Shoot bewerken" onClose={() => setDialog(null)}>
          <ShootForm shoot={shoot} onSaved={s => { onUpdated(s); setDialog(null); }} />
          <button onClick={deleteShoot} className="self-start min-h-[44px] text-red-300 hover:text-red-200 underline underline-offset-4">Verwijder shoot</button>
        </Dialog>
      )}
    </div>
  );
}

function Star({ filled }: { filled?: boolean }) {
  return (
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M12 3l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.5l-5.7 3 1.1-6.3L2.8 9.7l6.4-.9z" />
    </svg>
  );
}
