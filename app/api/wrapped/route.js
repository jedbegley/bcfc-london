import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function reply(data, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      Vary: 'Authorization',
    },
  });
}

export async function GET(request) {
  const view = request.nextUrl.searchParams.get('view');
  const preview = view?.startsWith('preview');
  const playerOnly = view === 'player' || view === 'preview-player';
  if (view && !['club', 'status', 'player', 'preview', 'preview-player', 'preview-example'].includes(view)) {
    return reply({}, 404);
  }

  const authorization = request.headers.get('authorization');
  if ((preview || playerOnly) && !authorization?.startsWith('Bearer ')) return reply({}, 404);
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: authorization ? { Authorization: authorization } : {} },
    },
  );

  let user;
  if (authorization?.startsWith('Bearer ')) {
    const { data } = await supabase.auth.getUser(authorization.slice(7));
    user = data.user;
    if (!user) return reply({}, 401);
  }
  if (preview) {
    const { data: manager } = await supabase.rpc('current_user_is_admin');
    if (manager !== true) return reply({}, 404);
  }

  let editionQuery = supabase.from('wrapped_editions').select(view === 'status' ? 'edition' : 'club').eq('edition', 2026);
  if (!preview) editionQuery = editionQuery.eq('published', true);
  const { data: edition, error } = await editionQuery.maybeSingle();
  if (error) return reply({}, error.code === 'PGRST205' || error.code === '42P01' ? 404 : 503);
  if (!edition) return reply({}, 404);

  let player = null;
  if (user) {
    const { data: profiles, error: profileError } = await supabase.from('Players')
      .select('id').eq('user_id', user.id).eq('approved', true).not('is_guest', 'is', true).limit(2);
    if (profileError) return reply({}, 503);
    if (profiles.length === 1) {
      const { data: row, error: snapshotError } = await supabase.from('wrapped_player_snapshots')
        .select('snapshot').eq('edition', 2026).eq('player_id', profiles[0].id).maybeSingle();
      if (snapshotError) return reply({}, 503);
      player = row?.snapshot ?? null;
    }
  }
  if (view === 'preview-example') {
    player = { firstName: 'Alex', appearances: 1, goals: 0, assists: 0, period: 'Illustrative manager preview' };
  }
  if (playerOnly || view === 'preview-example') return player ? reply({ player }) : reply({}, 404);

  if (view === 'status') return reply({ eligible: Boolean(player) });

  const { slides, summary, period } = edition.club;
  async function sign(media) {
    if (!media?.object) return media;
    const { object, ...details } = media;
    const { data } = await supabase.storage.from('wrapped-2026').createSignedUrl(object, 3600);
    return { ...details, src: data?.signedUrl };
  }
  const hydrated = await Promise.all(slides.map(async (slide) => ({
    ...slide,
    media: await sign(slide.media),
    gallery: slide.gallery ? await Promise.all(slide.gallery.map(sign)) : undefined,
  })));
  return reply({ club: { slides: hydrated, summary, period }, eligible: Boolean(player) });
}
