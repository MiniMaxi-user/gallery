'use client';

import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import ClosedLink from './ClosedLink';
import PhotoViewer from './PhotoViewer';
import WatermarkedImage from './WatermarkedImage';
import { albumCover, formatDateLong, shootCover } from '@/lib/photos';
import type { ClientGallery } from '@/lib/types';

type Screen = 'welcome' | 'folders' | 'photos' | 'review' | 'sent';
type Problem = 'closed' | 'missing' | 'error';

const ALL = 'alle';

export default function GalleryApp({ shareKey }: { shareKey: string }) {
  const [gallery, setGallery] = useState<ClientGallery | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [screen, setScreen]   = useState<Screen>('welcome');
  const [tab, setTab]         = useState(ALL);
  const [chosen, setChosen]   = useState<Set<string>>(new Set());
  const [viewer, setViewer]   = useState(-1);
  const [ratios, setRatios]   = useState<Record<string, number>>({});
  const [sending, setSending] = useState(false);
  const [error, setError]     = useState('');

  const draftKey = `velaro_keuze_${shareKey}`;

  const load = useCallback(async () => {
    setProblem(null);
    try {
      const res = await fetch(`/api/g/${shareKey}`);
      if (res.status === 410) { setProblem('closed'); return; }
      if (res.status === 404) { setProblem('missing'); return; }
      if (!res.ok) throw new Error();
      const data: ClientGallery = await res.json();
      const known = new Set(data.photos.map(p => p.url));
      let start = data.selections;
      try {
        const draft = JSON.parse(localStorage.getItem(draftKey) ?? 'null');
        if (Array.isArray(draft)) start = draft;
      } catch { /* geen bewaarde keuze */ }
      setChosen(new Set(start.filter(url => known.has(url))));
      setGallery(data);
    } catch {
      setProblem('error');
    }
  }, [shareKey, draftKey]);

  useEffect(() => { load(); }, [load]);

  // Bij een nieuw scherm bovenaan beginnen.
  useEffect(() => { window.scrollTo(0, 0); }, [screen, tab]);

  function toggle(url: string) {
    const next = new Set(chosen);
    if (!next.delete(url)) next.add(url);
    setChosen(next);
    // Bewaren op dit toestel, zodat een klant later verder kan kiezen.
    try { localStorage.setItem(draftKey, JSON.stringify([...next])); } catch { /* opslag niet beschikbaar */ }
  }

  async function send() {
    setError('');
    setSending(true);
    try {
      const res = await fetch(`/api/g/${shareKey}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selections: [...chosen] }),
      });
      if (res.status === 410) { setProblem('closed'); return; }
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error);
      try { localStorage.removeItem(draftKey); } catch { /* opslag niet beschikbaar */ }
      setScreen('sent');
    } catch (err) {
      setError((err instanceof Error && err.message) || 'Versturen mislukt. Probeer het opnieuw.');
    } finally {
      setSending(false);
    }
  }

  if (problem === 'closed') {
    return <ClosedLink title="Deze link is gesloten" text="De keuze is al verstuurd. Wil je nog iets wijzigen? Stuur je fotograaf een bericht." />;
  }
  if (problem === 'missing') {
    return <ClosedLink title="Deze link klopt niet" text="Kijk of je de hele link hebt geopend, of vraag je fotograaf om een nieuwe." />;
  }
  if (problem === 'error') {
    return (
      <main className="min-h-dvh p-6 flex flex-col items-center justify-center gap-5 text-center">
        <p>De foto&apos;s konden niet worden geladen.</p>
        <button className="knop-goud" onClick={load}>Probeer opnieuw</button>
      </main>
    );
  }
  if (!gallery) {
    return <main className="min-h-dvh flex items-center justify-center text-soft">Je foto&apos;s worden geladen</main>;
  }

  const { photos } = gallery;
  const albums   = gallery.albums.filter(a => a.photos.length > 0);
  const byUrl    = new Map(photos.map(p => [p.url, p]));
  const picked   = photos.filter(p => chosen.has(p.url));
  const album    = albums.find(a => a.id === tab);
  const visible  = album ? album.photos.flatMap(url => byUrl.get(url) ?? []) : photos;
  const count    = picked.length;
  const countText = count === 1 ? '1 foto' : `${count} foto's`;

  if (screen === 'welcome') {
    const cover = shootCover({ photos: photos.map(p => p.url), coverPhoto: gallery.coverPhoto });
    return (
      <main className="h-dvh min-h-[560px] flex flex-col">
        <div className="relative flex-1 min-h-0 bg-velaro-surf2 overflow-hidden">
          {cover && <WatermarkedImage src={cover} alt="" className="absolute inset-0 w-full h-full object-cover" />}
          <Image src="/logo.png" alt="Velaro" width={125} height={26} priority className="absolute top-7 left-6" />
        </div>
        <div className="shrink-0 px-6 pt-7 pb-[max(32px,env(safe-area-inset-bottom))] flex flex-wrap items-center justify-between gap-6">
          <div className="flex-1 basis-[280px] flex flex-col gap-2">
            <h1 className="font-serif text-5xl leading-[1.05] break-words">{gallery.name}</h1>
            <p className="text-soft max-w-[440px]">
              {photos.length === 0
                ? "Er staan nog geen foto's klaar. Kijk later nog eens."
                : `Je foto's${gallery.date ? ` van ${formatDateLong(gallery.date)}` : ''} staan klaar. Kies je favorieten en verstuur ze naar ${gallery.photographerName}.`}
            </p>
          </div>
          {photos.length > 0 && (
            <button className="knop-goud !min-h-[54px] flex-[0_1_342px]" onClick={() => setScreen(albums.length ? 'folders' : 'photos')}>Bekijk je foto&apos;s</button>
          )}
        </div>
      </main>
    );
  }

  if (screen === 'sent') {
    return (
      <main className="min-h-dvh px-6 py-7 flex flex-col items-center gap-8">
        <Image src="/logo.png" alt="Velaro" width={125} height={26} className="self-start" />
        <div className="flex-1 w-full max-w-[440px] flex flex-col justify-center gap-6">
          <div className="grid grid-cols-4 gap-1.5">
            {picked.slice(0, 8).map(p => <WatermarkedImage key={p.url} src={p.url} alt={p.name} coverSquare className="w-full aspect-square rounded-sm" />)}
          </div>
          <div className="flex flex-col gap-2.5">
            <h1 className="font-serif text-[44px] leading-[1.05]">Je keuze is verstuurd</h1>
            <p className="text-soft">{gallery.photographerName} ziet nu welke {countText} je hebt gekozen en gaat ermee aan de slag.</p>
            <p className="text-soft">Deze link werkt nu niet meer. Toch iets wijzigen? Stuur je fotograaf een bericht.</p>
          </div>
        </div>
      </main>
    );
  }

  const review = screen === 'review' && count > 0;
  const back   = review
    ? { label: 'Verder kiezen', go: () => setScreen('photos') }
    : screen !== 'folders' && albums.length ? { label: 'Mappen', go: () => setScreen('folders') } : null;

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="px-4 sm:px-8 py-3.5 min-h-[72px] flex items-center justify-between gap-3">
        <h1 className="font-serif text-[28px] leading-tight min-w-0 break-words">{review ? 'Jouw keuze' : gallery.name}</h1>
        {back && <button onClick={back.go} className="shrink-0 min-h-[44px] text-soft">{back.label}</button>}
      </header>

      <main className="flex-1 px-4 sm:px-8 pb-6">
        {review ? (
          <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-x-2.5 gap-y-3">
            {picked.map(p => (
              <figure key={p.url} className="min-w-0">
                <WatermarkedImage src={p.url} alt={p.name} coverSquare className="w-full aspect-square rounded-sm bg-velaro-surf2" />
                <figcaption className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate">{p.name}</span>
                  <button onClick={() => toggle(p.url)} aria-label={`Haal ${p.name} uit je keuze`} className="shrink-0 min-h-[44px] text-soft underline underline-offset-[3px]">Weg</button>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : screen === 'folders' ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...albums.map(a => ({ id: a.id, name: a.name, cover: albumCover(a), urls: a.photos })), { id: ALL, name: "Alle foto's", cover: shootCover({ photos: photos.map(p => p.url), coverPhoto: gallery.coverPhoto }), urls: photos.map(p => p.url) }].map(f => {
              const n = f.urls.filter(u => chosen.has(u)).length;
              return (
                <button key={f.id} onClick={() => { setTab(f.id); setScreen('photos'); }} className="text-left flex flex-col gap-2.5">
                  {f.cover && <WatermarkedImage src={f.cover} alt="" className="w-full aspect-[3/2] object-cover rounded bg-velaro-surf2" />}
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-lg font-medium">{f.name}</span>
                    <span className="shrink-0 text-[15px] text-soft">{f.urls.length === 1 ? '1 foto' : `${f.urls.length} foto's`}{n > 0 && `, ${n} gekozen`}</span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <>
            {albums.length > 0 && (
              <div className="no-scrollbar -mx-4 sm:-mx-8 px-4 sm:px-8 pb-3 flex gap-6 overflow-x-auto sticky top-0 z-10 bg-velaro-bg">
                {[...albums, { id: ALL, name: "Alle foto's" }].map(a => {
                  const active = a.id === (album?.id ?? ALL);
                  return (
                    <button key={a.id} aria-pressed={active} onClick={() => setTab(a.id)} className={`shrink-0 min-h-[44px] border-b-2 text-[15px] font-medium ${active ? 'border-velaro-gold' : 'border-transparent text-soft'}`}>{a.name}</button>
                  );
                })}
              </div>
            )}
            <div className="flex flex-wrap gap-x-2 gap-y-3.5 pt-1">
              {visible.map((p, i) => {
                const on    = chosen.has(p.url);
                const ratio = ratios[p.url] ?? 1.5;
                return (
                  <figure key={p.url} className="relative min-w-0" style={{ flex: `${ratio} 1 calc(${ratio} * clamp(142px, 19vw, 240px))`, maxWidth: `calc(${ratio} * 420px)` }}>
                    <button onClick={() => setViewer(i)} aria-label={`Open ${p.name}`} className={`block w-full rounded-sm overflow-hidden bg-velaro-surf2 ${on ? 'ring-2 ring-velaro-gold' : ''}`} style={{ aspectRatio: ratio }}>
                      <WatermarkedImage src={p.url} alt={p.name} className="w-full h-full object-cover" onRatio={r => setRatios(prev => prev[p.url] === r ? prev : { ...prev, [p.url]: r })} />
                    </button>
                    <button onClick={() => toggle(p.url)} aria-pressed={on} aria-label={on ? `Haal ${p.name} uit je keuze` : `Kies ${p.name}`} className="absolute top-0 right-0 w-12 h-12 flex items-center justify-center">
                      <span className={`w-[30px] h-[30px] rounded-full border-2 flex items-center justify-center ${on ? 'bg-velaro-gold border-velaro-gold' : 'bg-black/45 border-white'}`}>
                        {on && <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0B0B0D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>}
                      </span>
                    </button>
                    <figcaption className="pt-1.5 text-[13px] text-soft truncate">{p.name}</figcaption>
                  </figure>
                );
              })}
            </div>
          </>
        )}
      </main>

      <footer className="sticky bottom-0 z-10 bg-velaro-surf2 px-4 sm:px-8 pt-3.5 pb-[max(16px,env(safe-area-inset-bottom))]">
        {review ? (
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <p className="flex-1 basis-[280px] text-sm text-soft">Controleer je keuze goed. Na het versturen werkt deze link niet meer.</p>
            {error && <p role="alert" className="basis-full text-sm text-red-300">{error}</p>}
            <button className="knop-goud !min-h-[54px] flex-[0_1_358px]" disabled={sending} onClick={send}>{sending ? 'Bezig met versturen' : `Verstuur ${countText}`}</button>
          </div>
        ) : count === 0 ? (
          <p className="min-h-[50px] flex items-center text-[15px] text-soft">Tik op het rondje bij een foto om hem te kiezen.</p>
        ) : (
          <div className="flex items-center justify-between gap-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex gap-1">
                {picked.slice(-3).map(p => <WatermarkedImage key={p.url} src={p.url} alt="" coverSquare className="w-[38px] h-[38px] rounded-sm" />)}
              </div>
              <span aria-live="polite" className="text-[15px] font-medium whitespace-nowrap">{count} gekozen</span>
            </div>
            <button className="knop-goud !min-h-[50px] whitespace-nowrap" onClick={() => setScreen('review')}>Bekijk keuze</button>
          </div>
        )}
      </footer>

      {viewer >= 0 && visible[viewer] && (
        <PhotoViewer
          photos={visible}
          index={viewer}
          chosen={chosen.has(visible[viewer].url)}
          onNav={setViewer}
          onToggle={() => toggle(visible[viewer].url)}
          onClose={() => setViewer(-1)}
        />
      )}
    </div>
  );
}
