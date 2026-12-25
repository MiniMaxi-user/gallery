'use client';

import { useState, useEffect, useCallback } from 'react';
import AuthView    from './AuthView';
import Dashboard   from './Dashboard';
import ShootDetail from './ShootDetail';
import type { Shoot, View } from './types';
import { apiFetch } from './utils';

export default function AdminApp() {
  const [view, setView]         = useState<View>('auth');
  const [shoots, setShoots]     = useState<Shoot[]>([]);
  const [current, setCurrent]   = useState<Shoot | null>(null);
  const [loading, setLoading]   = useState(true);
  const [photographerName, setPhotographerName] = useState('');

  const loadShoots = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/api/shoots');
      setShoots(data.shoots ?? []);
      setPhotographerName(data.photographerName ?? '');
      return true;
    } catch {
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleAuthSuccess() {
    const ok = await loadShoots();
    if (ok) setView('dashboard');
  }

  async function handleLogout() {
    try {
      await fetch('/api/auth', { method: 'DELETE' });
    } catch (err) {
      console.error('Uitloggen mislukt:', err);
    } finally {
      setView('auth');
      setShoots([]);
      setCurrent(null);
    }
  }

  function handleOpenShoot(shoot: Shoot) {
    setCurrent(shoot);
    setView('detail');
  }

  function handleShootUpdated(updated: Shoot) {
    setShoots(prev => prev.map(s => s.id === updated.id ? updated : s));
    if (current?.id === updated.id) setCurrent(updated);
  }

  function handleShootCreated(shoot: Shoot) {
    setShoots(prev => [shoot, ...prev]);
    setCurrent(shoot);
    setView('detail');
  }

  function handleShootDeleted() {
    if (current) setShoots(prev => prev.filter(s => s.id !== current.id));
    setCurrent(null);
    setView('dashboard');
  }

  useEffect(() => {
    loadShoots().then(ok => { if (ok) setView('dashboard'); });
  }, [loadShoots]);

  if (loading && view === 'auth') {
    return <div className="min-h-screen flex items-center justify-center text-velaro-muted text-sm">Laden…</div>;
  }

  if (view === 'auth') {
    return <AuthView onSuccess={handleAuthSuccess} />;
  }

  if (view === 'detail' && current) {
    return (
      <ShootDetail
        shoot={current}
        photographerName={photographerName}
        onBack={() => { setView('dashboard'); loadShoots(); }}
        onLogout={handleLogout}
        onUpdated={handleShootUpdated}
        onDeleted={handleShootDeleted}
      />
    );
  }

  return (
    <Dashboard
      shoots={shoots}
      photographerName={photographerName}
      onOpen={handleOpenShoot}
      onCreated={handleShootCreated}
      onLogout={handleLogout}
    />
  );
}
