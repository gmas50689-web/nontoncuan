# NontonCuan

Mobile-first video discovery website. This project is separate from AIBCC Global/AIBCC EDU.

## Current setup
- Static frontend: HTML, CSS, JavaScript modules.
- Backend: Supabase project `ykexfyaknkvytmlmsisz`.
- Authentication: Supabase email/password.
- Video catalogue: published rows in the `videos` table.
- Watch history: authenticated watch sessions in `watch_events`.
- No cash-reward issuance is implemented in the browser.

## Publish with GitHub Pages
In GitHub, open **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/(root)**, then Save. Wait for the Pages deployment check to finish.

## Add videos
Only add videos that NontonCuan has permission to embed or distribute. Supported embed hosts in the initial frontend are YouTube, YouTube No-Cookie, and Vimeo Player. Keep `is_published` false until the source, title, category, embed URL, and thumbnail have been checked.

## Advertising and rewards
- Never ask viewers to click ads.
- Standard ad impressions/clicks must not be represented as viewer cash earnings.
- Do not promise cash per view or per ad.
- Any future cash reward must be funded by a verified sponsor/partner program that expressly allows incentives, with server-side validation and auditable funding.
- Reward ledger and ad revenue writes must remain server-side only.

## Security
The frontend uses only the Supabase publishable key. Never put a service-role key or other secret in this repository. Database row-level security is required. Watch events are analytics, not proof of ad engagement or reward eligibility.
