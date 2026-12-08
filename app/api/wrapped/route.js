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
  const preview = view === 'preview';
  if (view && !['club', 'status', 'preview'].includes(view)) {
    return reply({}, 404);
  }

  const authorization = request.headers.get('authorization');
  if (preview && !authorization?.startsWith('Bearer ')) return reply({}, 404);
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: preview ? { Authorization: authorization } : {} },
    },
  );

  if (preview) {
    const { data } = await supabase.auth.getUser(authorization.slice(7));
    if (!data.user) return reply({}, 401);
    const { data: manager } = await supabase.rpc('current_user_is_admin');
    if (manager !== true) return reply({}, 404);
  }

  let editionQuery = supabase.from('wrapped_editions').select(view === 'status' ? 'edition' : 'club').eq('edition', 2026);
  if (!preview) editionQuery = editionQuery.eq('published', true);
  const { data: edition, error } = await editionQuery.maybeSingle();
  if (error) return reply({}, error.code === 'PGRST205' || error.code === '42P01' ? 404 : 503);
  if (!edition) return reply({}, 404);

  if (view === 'status') return reply({ published: true });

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
  return reply({ club: { slides: hydrated, summary, period } });
}
