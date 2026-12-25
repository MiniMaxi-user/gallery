import type { Shoot } from './types';

export type Status = 'leeg' | 'concept' | 'wacht' | 'binnen' | 'klaar';

export function statusOf(s: Shoot): Status {
  if (s.status === 'klaar')    return 'klaar';
  if (s.selectionSubmitted)    return 'binnen';
  if (s.photos.length === 0)   return 'leeg';
  return s.sharedAt ? 'wacht' : 'concept';
}

export const STATUS: Record<Status, { label: string; text: string; dot: string }> = {
  leeg:    { label: "Geen foto's",       text: 'text-soft',         dot: 'ring-1 ring-inset ring-soft' },
  concept: { label: 'Nog niet gedeeld',  text: 'text-white',        dot: 'ring-1 ring-inset ring-white' },
  wacht:   { label: 'Wacht op selectie', text: 'text-velaro-amber', dot: 'bg-velaro-amber' },
  binnen:  { label: 'Te beoordelen',     text: 'text-velaro-gold',  dot: 'bg-velaro-gold' },
  klaar:   { label: 'Klaar',             text: 'text-green-300',    dot: 'bg-green-300' },
};

/** Volgorde in het overzicht: waar de fotograaf aan zet is staat vooraan. */
export const STATUS_ORDER: Status[] = ['binnen', 'wacht', 'concept', 'leeg', 'klaar'];

export const FILTERS: { id: string; label: string; statuses: Status[] }[] = [
  { id: 'open',    label: 'Openstaand',        statuses: ['binnen', 'wacht', 'concept', 'leeg'] },
  { id: 'binnen',  label: 'Te beoordelen',     statuses: ['binnen'] },
  { id: 'wacht',   label: 'Wacht op selectie', statuses: ['wacht'] },
  { id: 'concept', label: 'Nog niet gedeeld',  statuses: ['concept', 'leeg'] },
  { id: 'klaar',   label: 'Klaar',             statuses: ['klaar'] },
  { id: 'alles',   label: 'Alles',             statuses: STATUS_ORDER },
];

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

/** Verkleint grote foto's tot 600 px aan de korte zijde voor het uploaden. */
export function resizeImage(file: File, name: string): Promise<File> {
  const ext = file.name.match(/\.\w+$/)?.[0] ?? '.jpg';
  return new Promise(resolve => {
    const img = document.createElement('img');
    const url = URL.createObjectURL(file);
    const original = () => resolve(new File([file], name + ext, { type: file.type }));
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, 600 / Math.min(img.width, img.height));
      if (scale === 1) { original(); return; }
      const canvas = document.createElement('canvas');
      canvas.width  = Math.round(img.width  * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        blob => blob ? resolve(new File([blob], `${name}.jpg`, { type: 'image/jpeg' })) : original(),
        'image/jpeg', 0.85,
      );
    };
    img.onerror = () => { URL.revokeObjectURL(url); original(); };
    img.src = url;
  });
}

export async function apiFetch(url: string, options?: RequestInit) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? 'Verzoek mislukt');
  }
  return res.json();
}
