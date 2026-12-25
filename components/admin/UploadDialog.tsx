'use client';

import { useState, DragEvent } from 'react';
import Dialog from './Dialog';
import { apiFetch, resizeImage } from './utils';
import { nextNumber, numbered, photoName } from '@/lib/photos';
import type { Shoot } from './types';

interface Props {
  shoot:     Shoot;
  albumId:   string | null;
  onUpdated: (shoot: Shoot) => void;
  onClose:   () => void;
}

export default function UploadDialog({ shoot, albumId, onUpdated, onClose }: Props) {
  const albums = shoot.albums ?? [];
  const nameOf = (id: string) => albums.find(a => a.id === id)?.name ?? shoot.name;

  const [target, setTarget]     = useState(albumId ?? '');
  const [series, setSeries]     = useState(nameOf(albumId ?? ''));
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [failed, setFailed]     = useState<string[]>([]);

  const title = series.trim() || nameOf(target);
  const start = nextNumber(shoot.photos.map(p => photoName(shoot, p)), title);

  async function upload(list: FileList | null) {
    const files = Array.from(list ?? []).filter(f => f.type.startsWith('image/'));
    if (!files.length || progress) return;

    let current = shoot;
    const errors: string[] = [];
    setFailed([]);

    // Eén voor één: de server voegt elke foto toe aan de lijst van de shoot.
    for (let i = 0; i < files.length; i++) {
      setProgress({ done: i, total: files.length });
      try {
        const fd = new FormData();
        fd.append('file', await resizeImage(files[i], numbered(title, start + i)));
        fd.append('shootId', String(shoot.id));
        if (target) fd.append('albumId', target);
        const { url } = await apiFetch('/api/upload', { method: 'POST', body: fd });
        current = {
          ...current,
          photos: [...current.photos, url],
          albums: (current.albums ?? []).map(a => a.id === target ? { ...a, photos: [...a.photos, url] } : a),
        };
        onUpdated(current);
      } catch {
        errors.push(files[i].name);
      }
    }

    setProgress(null);
    if (errors.length) setFailed(errors); else onClose();
  }

  function drop(e: DragEvent) {
    e.preventDefault();
    upload(e.dataTransfer.files);
  }

  return (
    <Dialog title="Foto's toevoegen" onClose={() => { if (!progress) onClose(); }}>
      <label className="veld-label">Map
        <select className="veld" value={target} disabled={!!progress} onChange={e => { setTarget(e.target.value); setSeries(nameOf(e.target.value)); }}>
          <option value="">Geen map</option>
          {albums.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </label>
      <label className="veld-label">Naam van de foto&apos;s
        <input className="veld" value={series} disabled={!!progress} onChange={e => setSeries(e.target.value)} />
      </label>
      <p className="text-sm text-soft">Velaro nummert door: {numbered(title, start)}, {numbered(title, start + 1)}</p>

      {progress ? (
        <div aria-live="polite" className="flex flex-col gap-2 py-6">
          <p>Foto {progress.done + 1} van {progress.total} uploaden</p>
          <div className="h-1.5 rounded bg-white/10 overflow-hidden">
            <div className="h-full bg-velaro-gold transition-[width]" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
          </div>
        </div>
      ) : (
        <label
          onDragOver={e => e.preventDefault()}
          onDrop={drop}
          className="rounded border border-dashed border-soft/70 px-5 py-9 text-center text-soft cursor-pointer hover:border-velaro-gold focus-within:border-velaro-gold"
        >
          Sleep foto&apos;s hierheen of <span className="text-velaro-gold underline underline-offset-4">kies bestanden</span>
          <input type="file" multiple accept="image/*" className="sr-only" onChange={e => upload(e.target.files)} />
        </label>
      )}
      {failed.length > 0 && <p role="alert" className="text-sm text-red-300">Niet gelukt: {failed.join(', ')}. Probeer deze opnieuw.</p>}
    </Dialog>
  );
}
