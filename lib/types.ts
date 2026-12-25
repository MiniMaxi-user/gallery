export interface Album {
  id: string;
  name: string;
  coverPhoto?: string;
  photos: string[];
}

export interface Shoot {
  id: number;
  photographerId: string;
  name: string;
  date: string;
  clientName: string;
  clientEmail: string;
  password: string;
  photos: string[];
  coverPhoto?: string;
  albums?: Album[];
  selections: string[];
  selectionSubmitted?: boolean;
  /** Onraadbare sleutel van de klantlink. Ontbreekt zolang de migratie niet is uitgevoerd. */
  shareToken?: string;
  sharedAt?: string;
  /** Door de fotograaf aangepaste namen, per foto-URL. */
  photoNames?: Record<string, string>;
  status?: 'klaar';
}

/** Wat een klant via de deellink te zien krijgt. Bevat bewust geen e-mailadres of wachtwoord. */
export interface ClientGallery {
  name: string;
  date: string;
  photographerName: string;
  coverPhoto?: string;
  photos: { url: string; name: string }[];
  albums: Album[];
  selections: string[];
}

export interface PhotographerUser {
  id: string;
  name: string;
  email: string;
  password: string;
  registeredAt: string;
  isActive: boolean;
}
