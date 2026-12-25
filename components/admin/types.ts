import type { Shoot as StoredShoot, Album } from '@/lib/types';

export type View = 'auth' | 'dashboard' | 'detail';

/** Zoals de API een shoot teruggeeft: zonder wachtwoord. */
export type Shoot = Omit<StoredShoot, 'password'>;

export type { Album };
