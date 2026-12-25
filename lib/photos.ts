import type { Album, Shoot } from './types';

type NamedShoot = Pick<Shoot, 'photoNames'>;

/** Aangepaste naam, of anders de bestandsnaam zonder tijdstempel, Blob-achtervoegsel en extensie. */
export function photoName(shoot: NamedShoot, url: string): string {
  const custom = shoot.photoNames?.[url];
  if (custom) return custom;
  let file = url.split('/').pop() ?? '';
  try { file = decodeURIComponent(file); } catch { /* laat de naam zoals die is */ }
  return file.replace(/^\d+-/, '').replace(/\.\w+$/, '').replace(/-[A-Za-z0-9]{20,}$/, '') || 'Foto';
}

/** Gekozen hoofdfoto, of anders de eerste foto. */
export function shootCover(shoot: Pick<Shoot, 'photos' | 'coverPhoto'>): string | undefined {
  return shoot.coverPhoto && shoot.photos.includes(shoot.coverPhoto) ? shoot.coverPhoto : shoot.photos[0];
}

export function albumCover(album: Album): string | undefined {
  return album.coverPhoto && album.photos.includes(album.coverPhoto) ? album.coverPhoto : album.photos[0];
}

/** Eerstvolgende vrije nummer in een reeks zoals "Stallen 01", "Stallen 02". */
export function nextNumber(names: string[], series: string): number {
  const prefix = `${series} `;
  return 1 + names.reduce((max, name) => {
    const rest = name.startsWith(prefix) ? name.slice(prefix.length) : '';
    return /^\d+$/.test(rest) ? Math.max(max, Number(rest)) : max;
  }, 0);
}

export const numbered = (series: string, n: number) => `${series} ${String(n).padStart(2, '0')}`;

export function formatDateLong(date: string): string {
  if (!date) return '';
  return new Date(`${date}T12:00:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
}
