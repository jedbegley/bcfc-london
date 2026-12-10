# Current status and next-session handover

Checked 22 November 2026 (Europe/London). Recheck GitHub, the live site and Supabase before acting. Keep credentials and unpublished player/article details out of Git.

## Wrapped mobile photo framing, 9 December 2026

- Production is at `6cfbeb2170a479a12cd38ef2eec248ac6ddaa87d` (PR #53). The club edition remains unpublished.
- An individual slide can now opt into a left-aligned background crop on small portrait screens through its private media metadata. The full-bleed layout and desktop crop are preserved. This fix awaits production approval.

## Wrapped final statistics additions, 9 December 2026

- Production is at `392c90c645df50c10901d75667b2c1c92eaeaa50` (PR #52). The manager still controls publication and sends the announcement separately.
- The private edition has two additional slides immediately after the calendar-year totals. The original slide data and summary were verified unchanged. Private source evidence and slide copy stay outside Git.
- The distinct-player figure is a verified minimum. Use dated match records and reports for actual appearances, including identifiable guests and friendly appearances. Do not count selection alone or combine full-season totals.
- The matchday tally groups explicit same-day withdrawals or no-shows by fixture date. Exclude messages about ordinary lateness, potential absences alone, and matches that were not played.
- The new visual treatments are on `feature/wrapped-final-stats` for manager review. Production deployment and publication require separate approval.

## Wrapped launch integration, 9 December 2026

- Draft PR #50 adds the release-gated homepage article and crest cover, dashboard shortcut and manager controls. The release-control migration is pending production approval. The feature branch preview continues to use the existing private edition.
- Keep the edition unpublished until the manager releases it. Use the existing news announcement selector after checking the published website and PWA.

## 2026 Wrapped, 8 December 2026

- Production homepage returned HTTP 200. GitHub reports Vercel success for main at `329288e7347e08c6f6750d0906c08d0fd9ab971d`. Direct Vercel access to the project and deployment was unavailable. Existing fixture and handover PRs remain independent of Wrapped.
- Jed’s 8 December review narrowed PR #50 to the interactive Club Wrapped. The private edition has 25 slides and reflects the latest editorial feedback. The player experience and its unapplied account-link migration were removed from the branch.
- Jed authorised private staging on 8 December. The draft Vercel build and private Supabase edition are in place. Production deployment, content publication and notifications still await their respective approvals. See the [Wrapped guide](WRAPPED_2026.md).
- Prior live RLS checks confirmed that ordinary players and anonymous visitors cannot read the draft edition or its private media. Recheck manager sign-in and mobile PWA rendering in the preview.
- The club-only review adds individual award reveals, the three monthly winners, club-record leaderboards, source screenshots and a community thank-you. The year tally tracks the Porto shootout separately. Goal and clean-sheet totals use the 22 matches with agreed scores. Complete 2026 player coverage is unavailable, so a distinct annual player total is omitted. Keep private manifests out of Git.

## Guest MOTM winner display, 6 December 2026

- Fixture 15 voting is closed and the award is already saved. Guest winners were hidden by the public squad lookup. Branch `fix/guest-motm-winner` uses a public RPC scoped to awarded winners of closed, completed fixtures. Apply its migration before deploying the UI, after release approval.

## Sue’s Angels result, 6 December 2026

- Fixture 15 is completed with the match report and player stats entered. The result update uses the Barnes layout and limits MOTM nominations to players with recorded appearances. Confirmed 14 records, including 10 starters.
- After release approval, apply `20261206130000_sues_angels_played_motm.sql` and deploy the page before opening voting and saving the match's SumUp link. Preserve the existing result, report, player stats and votes.

## Kew Antigua MOTM and payment, 22 November

- Current main is `1a6787e267404fd29a83256159af3aef5ff990eb` (PR #39 merged). Live fixture 10 is Completed, 1–5, with no report text, 12 saved stat rows, voting already open and zero votes at audit. Preserve every saved statistic, result and squad row.
- Branch `fix/kew-motm-payment` makes the existing picker read those saved appearances, including the recorded substitute. A restrictive insert policy checks the same source and requires completed/open voting. Existing voter ownership, one-vote and no-self-vote rules remain.
- The migration sets only fixture 10's SumUp URL; the existing payment button reads it without changing the page layout. No other results page content changes. Production migration/merge/deployment await Jed's approval. No notifications authorised or sent. Local Next.js build and focused PGlite policy tests passed; production fixture returned HTTP 200 and main has a successful Vercel check. Tests cover recorded substitute nomination, exclusion, ownership, duplicates, self-votes, closed/upcoming denial, unchanged statistics and historical payment links.

## Kew Antigua preview, 22 November

- Existing fixture 10 is Upcoming, at home to Kew Antigua in the London Cup second round, 10:30 at Clapham Common. At review, 16 players including the manager-added availability response were Available. The public preview already reads the current Available list through the existing squad RPC.
- Branch `preview/kew-antigua-matchday` adds the 09:45 meet, nets-up reminder and own-kit/black shorts/black socks instructions in the usual matchday section. After release approval, set `matches.meet_time` to `09:45` for existing fixture 10 on 22 November. Preserve all squad, stats and availability records.
- No player announcement is authorised. Production merge and deployment await Jed's approval.

## Downing Street victory news, 18 November

- Jed explicitly authorised publication of the supplied victory article dated 18 November, with the original 1600 × 1200 image. The article uses the existing static news routes and shared homepage/archive list. Image bytes are copied unchanged and displayed at their natural aspect ratio.
- Route `/news/city-victorious-against-downing-street`. Release branch `news/downing-street-victory`. Verify it is the homepage lead and visible on the News page after release. No push notification is authorised.

## Downing Street XI friendly, 18 November

- Production commit `236f1e1d06811ff7630f04ef9dc7f36e907ae8f6` passed Vercel. Public fixture `/fixtures/9` is Upcoming and shows Harris Academy Bermondsey, SE16 3TZ. The current kickoff is 19:30.
- Branch `preview/downing-street-friendly` adds the AstroTurf, duration, format, kit, playing-time, venue contingency and post-match details. After explicit approval, set fixture 9's `matches.kickoff_time` to `20:00` for 18 November 2026, scoped to the existing Upcoming Downing Street XI fixture. Keep the venue, postcode and all availability and squad records. Verify the public preview and fixture listing after deployment.
- The existing public squad function reads players currently marked Available. There were 20 at review. New availability is closed and withdrawals are enabled. No player notification was sent.

## Haydons Park match report, 15 November

- Fixture 13 is Completed, 1–3 away. The report is public at `/fixtures/13`. The saved squad has 10 players marked as starters and five as substitutes, and 15 matching stat rows. The manager confirmed all five substitutes played. Preserve the report, squad, stats and any cast votes.
- Production commit `09e87c65d817f0374f3de10752288c54fde3160a` (PR #33) passed Vercel and added the match-specific SumUp button. Voting is open, and that release limits nominations to starters.
- Branch `fix/haydons-park-played-subs-photo` adds the supplied match-action photo as the lead image, removes the public stats tables, and permits all 15 confirmed participants to be nominated. It keeps voter ownership, one vote per profile and the no-self-vote constraint. Apply the new Supabase migration before deploying, after approval.
- After deployment, verify the lead photo loads, the stats tables are absent, and the MOTM picker and database both use the fixture-specific candidate list. Do not send player notifications as part of this release.

## Three Little Birds result, 8 November

- Fixture 12 is completed, 2–4. The new fixture-specific SumUp URL and the requested additional starter and zero goal/assist stat row are saved in Supabase. No report or push was created. Seven starters are recorded.
- The results fix is pending approval. Apply its migration before deploying: it exposes the recorded starting lineup and limits fixture 12 votes to selected starters. The current live vote flag is open and its old page can still offer non-starters. Do not announce until the release is verified.

## 8 November match preview preparation (6 November)

- Main was at `15b74514e8af0abe9c55547d77de8e96936729f9` when the separate `feature/three-little-birds-preview` branch was started. PR #23 had already merged; the older recruitment section below is historical and needs a fresh production check.
- Existing fixture 12 (Three Little Birds FC, 8 November home league match) was located without creating a duplicate. Its 09:45 meet time and “Nets need to go up” venue detail were saved in Supabase. Ten currently Available active squad records were selected in `match_squad`; no prior squad rows existed. Two Maybe responses were excluded. Recheck availability and any manager changes before announcing.
- Branch prepares a fixture-specific introduction, the two supplied badge crops, an atmospheric matchday graphic, public profile photos where records have one, social metadata, and a manual manager squad-announcement button. A migration changes the public squad RPC to respect saved selections, with availability fallback where no selection exists. This migration is **pending**, and no branch code is in production until approval and merge.
- The fixture announcement is **not sent**. A prior availability announcement for fixture 12 exists; the fixture announcement is a separate kind and currently has no queued row. Do not press the manager notification button until the manager approves the artwork, squad and send.

## Pending recruitment page (5 November)

- PR #23 on `feature/join-bcfc-london` is ready for review. It prepares permanent `/join` content, internal links, contact options, Open Graph/X metadata, canonical URL QR, and digital card assets. It is separate from the news feed. No production merge or deployment authorised yet.
- The CSS-module build failure in the initial preview was reproduced locally: a bare `a:focus-visible` selector was rejected as non-pure. A scoped selector fixes it. The supplied real current-squad and West Ham cup photographs were recovered, exported and added, along with a 1200 × 630 squad social crop. Local `npm run build` passes with nonsecret public-variable placeholders and lists `/join` as a static page. Await the new Vercel preview check after pushing this branch.
- Vercel check for PR #23 commit `6adeec2cbd6b49c1ef7acb3bade59637dc341f79` succeeded. The connected Vercel account is denied access to the protected preview (403), so external browser/mobile rendering remains to be checked by an authorised account.
- The QR SVG's payload was independently decoded to `https://www.bcfclondon.co.uk/join`; `qr.png` (1480 square) remains unchanged. The first card design was replaced with a clean white one-sided card, 75 mm square sticker, 75 mm round sticker and 1080 × 1600 phone PNG. Print PDFs have 3 mm bleed and vector QR. All four final PNGs decode to the canonical URL. Physical camera scanning and production destination remain outstanding until the page is deployed.
- Recruitment enquiry form and private manager notification are deferred until private storage, validation, rate limiting and notification delivery can be tested. Email, Instagram and X contacts work without a form. No player notification is part of recruitment work.
- Main release status below predates PR #22; recheck main and live Supabase when this branch resumes. No player notification is part of recruitment work.

## 29 November 2026 — reusable Player of the Month artwork

- PR #44 is live at `baa978c196895a186d52a844ba33475ae1f11f26`. The November award article is published and features on the homepage. The generic artwork loads in production.
- A follow-up proposes homepage-specific headline and summary copy for the November award. News listing, social previews and notification copy still use their existing spoiler-free fields. Production release of this follow-up awaits approval.
- PR #44 also previews the homepage treatment separately for awards using the generic artwork. Once the award is published and is the latest story, the homepage reads the full headline and existing player photo from the published-only article RPC. News listing, social metadata and the separate push title retain their spoiler-free treatment.
- The November article footer and private manager preview show the linked Sue’s Angels fixture while it is upcoming. Public share buttons retain the spoiler-free title. Manager preview buttons are display-only.
- Use the existing player photo field for the full article and reuse October’s floodlit stadium artwork for the spoiler-free cards. The generic version omits the month, which belongs in the preview headline, and any winner details.

## Production and recently completed

- Main release commit `814b203b7e8bd4bff512630b0898af1efc191d5a` merged PR #20; GitHub's Vercel check is `success`. Production `/fixtures/11` HTML contains the new payment section and East Putney SumUp URL. The connected Vercel API could not independently inspect project configuration; verify team scope before the next release.
- The separate 8 November Three Little Birds home league fixture is ID 12, Sunday 10:30 at Clapham Common, `Upcoming` with `availability_open=true`; it appears as Next Match. The completed October away fixture ID 6 remains separate. Player availability uses existing authenticated upsert/RLS. No availability announcement was queued.
- East Putney ID 11 remains `Completed`, Bristol City 0–7, with its existing match report and SumUp link `https://pay.sumup.com/b2c/XS8WMVF0GJ`. The new button is rendered beneath the report; historical match links were not changed. Thirteen match-stat rows (11 starters and two substitutes Jed confirmed played) are the voting source; minutes stayed at their default zero. MOTM voting has since been closed by the manager. Do not reopen without an explicit instruction.
- Production Supabase migration `east_putney_motm_eligibility` (live version `20261102083753`) adds a no-self-vote constraint and a policy requiring a recorded East Putney candidate while the completed match's voting is open. Existing voter ownership and one-vote-per-player constraints remain. Focused PGlite test passed. Next.js build passed with nonsecret public-variable placeholders.
- Two duplicate legacy player profiles with no linked login were archived after manager approval; signed-in profiles remain active. Historical match references were consolidated onto the active profile, preserving existing statistics and voting records. Verify protected Supabase records for details; do not place player-level data in this handover.
- October's scheduled news approval workflow completed separately; its article is published and its squad announcement was sent on 31 October. Do not republish or resend. No player notification was sent during this November fixture work.

## Open work and verification limits

- PR #20 is merged. PR #21 is an unmerged documentation handover. This availability fix branch includes its handover update and proposes filtering archived guest profiles from the manager dashboard and `get_fixture_availability` viewer RPC. Obtain Jed's approval before merging/deploying this branch or applying its migration; PR #21 can then be closed as superseded.
- Live fixture 12 currently has two archived guest profiles appearing as `No Response` because both current availability readers include all `Players` rows. The proposed filter excludes guests while preserving all availability responses and historical records. A read-only count showed 21 active profiles with no response and 16 active profiles with responses at preparation time; these counts can change as players respond.
- Read-only production checks returned HTTP 200 for `/`, `/fixtures`, `/fixtures/11` and `/fixtures/12`. Database confirmed next-match inputs, availability open, result/report and eligible candidates at release, with no fixture announcements queued then. Voting is now closed.
- A signed-in player save/vote and mobile/PWA rendering were not tested on a real device. The Vercel preview was protected and the connected Vercel API lacked access. The external SumUp checkout returned 403 to automated requests; Jed should open the button in a normal browser to confirm payment page details without submitting a test payment.
- Jed can separately send `Notify players: availability open` for fixture 12 and `Notify players: match report live` for fixture 11 from the manager dashboard. Broadcasts were enabled at the last check. Sending either requires Jed's decision; do not send automatically.

## Continuity procedure

Read `AGENTS.md`, this file, `PROJECT_GUIDE.md`, and the deployment checklist. Inspect current main/PRs/live data. Update this dated record with production SHA, release/test evidence, decisions, open tasks, deadlines and approvals before handing over.
