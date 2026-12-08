# 2026 Wrapped review and release

The target is Saturday 19 December 2026, Europe/London. The public branch contains presentation code, tests and empty schema definitions. Keep the draft manifest, media, evidence ledgers and snapshot rows in access-controlled storage outside Git.

## Routes and data

- `/wrapped?view=preview` verifies the existing Supabase session and manager role server-side. It offers `preview-player` for the manager's own snapshot and `preview-example` for an illustrative player. Examples carry a visible preview label.
- The public club route and signed-in player route use the same renderer. Supabase row policies gate the draft edition, own snapshot and private bucket. No player ID is accepted from the browser. Only the assets referenced by a published edition are eligible for anonymous signing. The API uses private, no-store responses. The push-only service worker does not cache stories.
- Home and dashboard links render only when the release row is published. Personal links also need an unambiguous authenticated account-to-profile match with a snapshot.
- Use one frozen set of player snapshots through 6 December 2026. Data comes from confirmed appearances rather than all stat rows. The script `node scripts/build-wrapped-snapshots.mjs <private-input.json> <private-output.json>` accepts reviewed fixture, profile, appearance, stat and vote aggregates. Each appearance has a match ID, player ID and evidence string. A vote row carries only match ID and recipient player ID. Use explicit alias IDs only after identity review. The input/output must remain outside the checkout.
- Supplement existing reports with actual lineups, trusted substitute confirmations and documented scoring. Unknown goal, assist or fantasy totals stay absent when source coverage is incomplete. Participation percentage requires complete lineup verification. MOTM figures come from closed votes. Review fantasy ranking and standout performances separately before adding that content.
- Public share graphics export locally on an explicit player action. Manager previews disable the share button.

## Review gate

1. Prepare the reviewed private content and any assets in the `wrapped-2026` bucket. Use the file paths referenced by the manifest, verify each object and confirm that a draft link cannot be signed by anonymous or ordinary authenticated callers.
2. On an isolated review environment, apply the two Wrapped migrations and insert edition 2026 with `published=false`. Insert only reviewed snapshots. Use a test manager and test player there, or obtain separate approval to stage the additive private schema and content against the existing live authentication project.
3. Test the branch build, player snapshot generation and RLS. Test the signed-in and signed-out URLs on the Vercel preview and on a physical iPhone/PWA. Confirm signed videos support seek and each document loads at full size. Exercise swipe, tap, keyboard, reduced motion and PNG sharing.
4. Resolve the Porto regulation-score discrepancy before approval. Confirm full participant coverage on 2026/27 fixtures, the scope of August friendlies, and the final player snapshots. Keep the FA league figures and calendar totals in different slides. Keep the management copy and correspondence private until approved.
5. After Jed approves production, verify target and commit. Apply any pending additive Wrapped migrations and load approved protected records before releasing. Flip `published` only once the edition and snapshots are ready. Verify public story, anonymous media boundaries, dashboard eligibility, own-only access and live PWA. An explicit revert to `published=false` withdraws access for new requests. Already issued media URLs can remain valid for their one-hour lifetime and already shared graphics are outside app control.
6. Request separate approval for a push. For an approved send, confirm the push queue and service worker support the intended Wrapped destination. Use the existing notification workflow and avoid embedding player metrics in the announcement.

Suggested push copy for review

> Your 2026 Wrapped is here
>
> Relive the goals, the new kit and a night against Downing Street XI. Open BCFC London to see the club’s year and, if you played, your own Wrapped.
