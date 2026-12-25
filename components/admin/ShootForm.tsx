'use client';

import { useState, FormEvent } from 'react';
import { apiFetch } from './utils';
import type { Shoot } from './types';

/** Nieuwe shoot maken, of met `shoot` de gegevens van een bestaande wijzigen. */
export default function ShootForm({ shoot, onSaved }: { shoot?: Shoot; onSaved: (shoot: Shoot) => void }) {
  const [name, setName]             = useState(shoot?.name ?? '');
  const [date, setDate]             = useState(shoot?.date ?? '');
  const [clientName, setClientName] = useState(shoot?.clientName ?? '');
  const [error, setError]           = useState('');
  const [busy, setBusy]             = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      onSaved(await apiFetch(shoot ? `/api/shoots/${shoot.id}` : '/api/shoots', {
        method: shoot ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, date, clientName }),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Opslaan mislukt');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="veld-label">Naam van de shoot
        <input className="veld" value={name} onChange={e => setName(e.target.value)} required />
      </label>
      <label className="veld-label">Datum
        <input className="veld" type="date" value={date} onChange={e => setDate(e.target.value)} required />
      </label>
      <label className="veld-label">Naam van de klant
        <input className="veld" value={clientName} onChange={e => setClientName(e.target.value)} required />
      </label>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <button className="knop-goud" disabled={busy}>{shoot ? 'Bewaar' : 'Maak shoot'}</button>
    </form>
  );
}
