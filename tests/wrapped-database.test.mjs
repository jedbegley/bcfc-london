import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const { PGlite } = await import(process.env.BCFC_PGLITE_MODULE || '@electric-sql/pglite');

test('edition, account snapshots and referenced media respect the release and ownership boundaries', async (context) => {
  const db = new PGlite();
  context.after(() => db.close());
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create schema storage;
    create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('wrapped.test.uid', true), '')::uuid $$;
    grant usage on schema auth, storage to anon, authenticated;
    create table public."Players"(id bigint primary key,user_id uuid,approved boolean,is_guest boolean,is_admin boolean);
    grant select on "Players" to authenticated;
    alter table "Players" enable row level security;
    create policy "Own profile" on "Players" for select to authenticated using (user_id = auth.uid());
    create function public.current_user_is_admin() returns boolean language sql stable security definer set search_path = ''
    as $$select exists (select 1 from public."Players" where user_id=auth.uid() and is_admin)$$;
    create table public.app_push_messages(kind text,target text);
    create table storage.buckets(id text primary key,name text,public boolean,allowed_mime_types text[]);
    create table storage.objects(bucket_id text,name text);
    alter table storage.objects enable row level security;
    grant select on storage.objects to anon, authenticated;
  `);
  await db.exec(await readFile(new URL('../supabase/migrations/20261208190000_wrapped_2026.sql', import.meta.url), 'utf8'));
  await db.exec(await readFile(new URL('../supabase/migrations/20261209120000_wrapped_release_control.sql', import.meta.url), 'utf8'));
  const manager = '00000000-0000-0000-0000-000000000001';
  const player = '00000000-0000-0000-0000-000000000002';
  const inactive = '00000000-0000-0000-0000-000000000003';
  await db.exec(`
    insert into public."Players" values
    (1,'${manager}',true,false,true),(2,'${player}',true,false,false),(3,'${inactive}',false,true,false);
    insert into public.wrapped_editions (edition,club) values
    (2026,'{"slides":[{"media":{"object":"video.mp4"},"gallery":[{"object":"photo.webp"}]}]}');
    insert into public.wrapped_player_snapshots values
    (2026,1,'{"appearances":1}'),(2026,2,'{"appearances":2}'),(2026,3,'{"appearances":3}');
    insert into storage.objects values
    ('wrapped-2026','video.mp4'),('wrapped-2026','photo.webp'),('wrapped-2026','unused.webp');
  `);
  async function as(role, uid, sql) {
    await db.exec(`set role ${role}; set wrapped.test.uid = '${uid}';`);
    try {
      return (await db.query(sql)).rows;
    } finally {
      await db.exec('reset role');
    }
  }

  const edition = 'select edition from public.wrapped_editions';
  const snapshots = 'select player_id from public.wrapped_player_snapshots';
  const media = 'select name from storage.objects order by name';

  assert.deepEqual(await as('anon', '', edition), []);
  assert.deepEqual(await as('anon', '', media), []);
  await assert.rejects(() => as('anon', '', snapshots), /permission denied/);
  assert.deepEqual(await as('authenticated', player, edition), []);
  assert.deepEqual(await as('authenticated', player, snapshots), []);
  assert.deepEqual(await as('authenticated', player, media), []);
  assert.deepEqual(await as('authenticated', manager, edition), [{ edition: 2026 }]);
  assert.deepEqual(await as('authenticated', manager, snapshots), [{player_id: 1}]);
  assert.equal((await as('authenticated', manager, media)).length, 3);
  await assert.rejects(() => as('authenticated', manager, 'update public.wrapped_editions set published = true'), /permission denied/);

  const wrappedPush = "insert into public.app_push_messages values ('news','bcfc-london-2026-wrapped')";
  await assert.rejects(() => db.exec(wrappedPush), /Publish Club Wrapped before announcing it/);
  await assert.rejects(() => as('anon', '', 'select public.set_wrapped_2026_publication(true)'), /permission denied/);
  await assert.rejects(() => as('authenticated', player, 'select public.set_wrapped_2026_publication(true)'), /Manager access required/);
  assert.deepEqual(await as('authenticated', manager, 'select public.set_wrapped_2026_publication(true) as published'), [{published:true}]);
  assert.deepEqual((await db.query('select * from public.app_push_messages')).rows, []);
  await db.exec(wrappedPush);
  assert.deepEqual(await as('anon', '', edition), [{ edition: 2026 }]);
  assert.deepEqual(await as('anon', '', media), [{name: 'photo.webp'}, {name: 'video.mp4'}]);
  assert.deepEqual(await as('authenticated', player, snapshots), [{player_id: 2}]);
  assert.deepEqual(await as('authenticated', player, snapshots + ' where player_id=1'), []);
  assert.deepEqual(await as('authenticated', inactive, snapshots), []);
  assert.deepEqual(await as('authenticated', manager, 'select public.set_wrapped_2026_publication(false) as published'), [{published:false}]);
  assert.deepEqual(await as('anon', '', edition), []);
  await assert.rejects(() => db.exec(wrappedPush), /Publish Club Wrapped before announcing it/);
  await db.exec("insert into public.app_push_messages values ('news','another-story')");
});
