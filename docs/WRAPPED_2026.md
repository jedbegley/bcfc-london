# 2026 Wrapped review and release

The target is Saturday 19 December 2026, Europe/London. The public branch contains presentation code, tests and empty schema definitions. Keep the draft manifest, media, evidence ledgers and snapshot rows in access-controlled storage outside Git.

## Routes and data

- `/wrapped?view=preview` verifies the existing Supabase session and manager role server-side. The club story is the only Wrapped experience. Former player story pages redirect to the corresponding club page, and the API rejects former player views.
- Supabase row policies gate the draft edition and private bucket. Only assets referenced by the published edition can be signed anonymously. The API uses private, no-store responses. The service worker does not cache stories.
- The home and dashboard link renders only when the release row is published. Public share graphics export locally on an explicit viewer action. Manager previews disable sharing.
- The existing private snapshot schema was installed during staging. Club Wrapped does not query it or need any additional player migrations.

## Review gate

1. Prepare the reviewed private content and any assets in the `wrapped-2026` bucket. Use the file paths referenced by the manifest, verify each object and confirm that a draft link cannot be signed by anonymous or ordinary authenticated callers.
2. On an isolated review environment, apply the base Wrapped migration and insert edition 2026 with `published=false`. Use test manager and non-manager logins there, or obtain separate approval to stage the additive private schema and content against the existing live authentication project.
3. Test the branch build, club preview and release RLS. Test the signed-in and signed-out URLs on the Vercel preview and on a physical iPhone/PWA. Confirm signed videos support seek and each document loads at full size. Exercise swipe, tap, keyboard, reduced motion and PNG sharing.
4. Keep the Porto shootout outcome separate from the score in play. If that score is still disputed, keep goal and clean-sheet totals scoped to the 22 matched scores. Keep 2025/26 FA figures, 2026 match totals and 2026/27 club statistics separate. Website appearance rows must be cross-checked against starts, reports and other evidence of time on the pitch. Keep the management copy and correspondence private until approved.
5. After Jed approves production, verify target and commit. Verify the applied base Wrapped migration and load approved protected records before releasing. Flip `published` only once the club edition is ready. Verify public story, anonymous media boundaries, the dashboard link and live PWA. An explicit revert to `published=false` withdraws access for new requests. Already issued media URLs can remain valid for their one-hour lifetime and already shared graphics are outside app control.
6. Request separate approval for a push. For an approved send, confirm the push queue and service worker support the intended Wrapped destination. Use the existing notification workflow and avoid embedding player metrics in the announcement.

Suggested push copy for review

> Your 2026 Wrapped is here
>
> Relive the goals, the new kit and a night against Downing Street XI. Open BCFC London to see the club’s year.

## Launch controls

- Deploy the reviewed branch and apply the release-control migration after production approval. Confirm edition 2026 remains unpublished immediately afterwards.
- On 19 December, open **Dashboard → Club Wrapped release**. Preview the story and featured article, then select **Publish Club Wrapped**. A single edition flag exposes the story, news article, homepage feature and player dashboard shortcut.
- Check the homepage, News and the installed app. In **Notify players**, choose **BCFC London: 2026 Wrapped**, select **Notify players of this story**, then confirm separately. The existing queue handles subscribed devices, preferences and duplicate prevention.
- **Unpublish Club Wrapped** hides the story, article and shortcut. It blocks further announcement inserts. Previously queued or delivered notifications and any already issued media links have a separate lifecycle.
