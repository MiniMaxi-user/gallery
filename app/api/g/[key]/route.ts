import { NextRequest, NextResponse } from 'next/server';
import { getPhotographerById, getShootByToken, submitSelection } from '@/lib/data';
import { photoName } from '@/lib/photos';
import type { ClientGallery, Shoot } from '@/lib/types';

type Params = { params: Promise<{ key: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NO_STORE = { headers: { 'Cache-Control': 'private, no-store' } };

const notFound = () => NextResponse.json({ error: 'Deze link bestaat niet.' }, { status: 404, ...NO_STORE });
const closed   = () => NextResponse.json({ error: 'Deze link is gesloten.' }, { status: 410, ...NO_STORE });

const isClosed = (shoot: Shoot) => Boolean(shoot.selectionSubmitted) || shoot.status === 'klaar';

export async function GET(_req: NextRequest, { params }: Params) {
  const { key } = await params;
  if (!UUID.test(key)) return notFound();

  try {
    const shoot = await getShootByToken(key);
    if (!shoot) return notFound();
    if (isClosed(shoot)) return closed();

    const photographer = await getPhotographerById(shoot.photographerId);
    const gallery: ClientGallery = {
      name:             shoot.name,
      date:             shoot.date,
      photographerName: photographer?.name ?? 'je fotograaf',
      coverPhoto:       shoot.coverPhoto,
      photos:           shoot.photos.map(url => ({ url, name: photoName(shoot, url) })),
      albums:           shoot.albums ?? [],
      selections:       shoot.selections,
    };
    return NextResponse.json(gallery, NO_STORE);
  } catch (err) {
    console.error('GET /api/g/[key] failed:', err);
    return NextResponse.json({ error: "Kon de foto's niet laden. Probeer het opnieuw." }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: Params) {
  const { key } = await params;
  if (!UUID.test(key)) return notFound();

  const body = await req.json().catch(() => null);
  const input: unknown = body?.selections;

  try {
    const shoot = await getShootByToken(key);
    if (!shoot) return notFound();
    if (isClosed(shoot)) return closed();

    // Alleen foto's die echt bij deze shoot horen, in de volgorde van de shoot.
    const chosen = new Set(Array.isArray(input) ? input : []);
    const selections = shoot.photos.filter(url => chosen.has(url));
    if (selections.length === 0) {
      return NextResponse.json({ error: 'Kies minimaal één foto.' }, { status: 400 });
    }

    if (!(await submitSelection(key, selections))) return closed();
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('PUT /api/g/[key] failed:', err);
    return NextResponse.json({ error: 'Versturen mislukt. Probeer het opnieuw.' }, { status: 500 });
  }
}
