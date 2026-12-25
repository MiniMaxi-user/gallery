import { NextRequest, NextResponse } from 'next/server';
import { getShootsForPhotographer, getPhotographerById, createShoot } from '@/lib/data';
import { getAuthenticatedPhotographerIdFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const photographerId = getAuthenticatedPhotographerIdFromRequest(req);
  if (!photographerId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [shoots, photographer] = await Promise.all([
      getShootsForPhotographer(photographerId),
      getPhotographerById(photographerId),
    ]);
    return NextResponse.json({
      photographerName: photographer?.name ?? '',
      shoots: shoots.map(({ password: _, ...rest }) => rest),
    });
  } catch (err) {
    console.error('GET /api/shoots failed:', err);
    return NextResponse.json({ error: 'Kon shoots niet ophalen. Probeer het opnieuw.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const photographerId = getAuthenticatedPhotographerIdFromRequest(req);
  if (!photographerId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { name, date, clientName } = body;

  if (!name || !clientName) {
    return NextResponse.json({ error: 'Verplichte velden ontbreken' }, { status: 400 });
  }

  try {
    const shoot = await createShoot(photographerId, { name, date: date ?? '', clientName });
    const { password: _, ...rest } = shoot;
    return NextResponse.json(rest, { status: 201 });
  } catch (err) {
    console.error('POST /api/shoots failed:', err);
    return NextResponse.json({ error: 'Kon shoot niet aanmaken. Probeer het opnieuw.' }, { status: 500 });
  }
}
