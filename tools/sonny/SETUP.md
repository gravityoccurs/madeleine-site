# Turning on login, Face ID, syncing, and photos

The app lives in `/sonny/`. Until these steps are done it works, but saves only on the phone it is opened on.
Never put your Claude API key or the invite code in GitHub. They only go into Cloudflare.

1. Sign up at dash.cloudflare.com (the free plan is fine for one person).
2. Create a D1 database (under Storage & databases). Name it `sonny`.
3. Create a Worker (under Workers & Pages). Name it `sonny` and deploy the starter code.
4. Choose Edit code, delete what is there, paste in all of `tools/sonny/worker.js`, and deploy.
5. In the Worker's Bindings, add a D1 database. Variable name: `DB`. Database: `sonny`.
6. In the Worker's Settings, under Variables and Secrets, add these as type Secret:
   - `SIGNUP_CODE`: an invite code you make up. Madeleine types it once to create her account.
   - `ANTHROPIC_API_KEY`: your Claude API key, for photo matching only.
7. Open the Worker's address (it ends in `workers.dev`). It should say "Sonny server is running".
8. In GitHub, edit `sonny/config.js` and put that address between the quotes.

After Madeleine has made her account, delete `SIGNUP_CODE` so nobody else can sign up.

Optional variables: `PHOTOS_PER_DAY` (default 40) and `MODEL` (default `claude-sonnet-5-6`).

## Catalog updates

GitHub checks the official Sonny Angel pages twice a week and saves anything new. To run it yourself:
Actions tab, "Update Sonny Angel catalog", Run workflow. Secret figures are not listed on those pages, so new
ones go in `tools/sonny/overrides.json`, or she can add them in the app.

## Anime list sync (`/anime/`)

The anime log at `/anime/` signs in with the same accounts and keeps each person's list in its own table (`anime_items`), separate from the Sonny Angel data.
After changing `tools/sonny/worker.js`, paste the whole file into the Worker again (Edit code, select all, paste, deploy). Nothing else changes: the new table is created by itself the first time it is used, and no new variables are needed.
Until that is done, the anime log still works and signs in, but shows "Sync isn't switched on at the server yet" and saves only on the device.

## Playlist builder (`/music/`)

Signed-in users describe a vibe and/or list songs they love. The Worker asks Claude to pick songs by how they sound (tempo, groove, instruments, production, mood), not by artist, genre, or franchise, and returns the picks with a short reason and a one-line "how I'm hearing it".
The page then looks each pick up in Apple's free iTunes search from the person's own device to get a 30-second preview. Picks that cannot be matched with confidence still show, marked "no preview".
It uses the same `ANTHROPIC_API_KEY` secret as photo matching. Optional variables: `MUSIC_PER_DAY` (default 60 requests per person per day) and `MUSIC_MODEL` (a different Claude model just for suggestions, for example a stronger one for better taste matching; falls back to `MODEL`).
Like the anime sync, this needs the updated `tools/sonny/worker.js` pasted into the Worker.

## Anime recommendations

The anime page's "What next?" button calls `/anime/recommend`, which uses the same `ANTHROPIC_API_KEY` secret. Optional settings: `ANIME_REC_PER_DAY` (default 30) and `ANIME_MODEL` (falls back to `MODEL`). Paste the newest `worker.js` for this and for syncing lists and streak days.

## Watch together

The anime page's Together tab links two accounts (invite by username, the other person accepts) and shares one watch list. Each person has their own rating, and the server only lets you change yours. It adds three tables (`together_links`, `together_items`) that the Worker creates by itself. Paste the newest `worker.js` to turn it on. Unlinking keeps the shared shows saved in case you link again.

## Together: recommendations, notes, taste match

The Together tab also uses `/together/send` and `/together/inbox` (show suggestions to your partner), `/together/note` and `/together/notes` (per-episode notes, which the other person only receives after watching that episode, enforced by the server), and `/together/match` (compares the shows you have both rated in your own lists). New tables `together_notes` and `together_recs` are created automatically. Progress in a shared show is now per person. Paste the newest `worker.js` to turn it all on.

## New address

The site now lives at https://ourlittlecorner.top (the old madeleine18.online expires). In the Worker's Settings → Variables, set `ORIGINS` to `https://ourlittlecorner.top`. Add the old address too, comma separated, only if it still needs to work.

## Ambient and Recipe Box (saving to your account)

The Ambient picker (`/ambient/`) and Recipe Box (`/recipes/`) work on their own on each device. To keep your phone and computer in sync, they use `/store/sync` with three lists (`amb`, `rec`, `shop`) kept in one new table, `store_items`, that the Worker creates by itself. Paste the newest `worker.js` to turn it on; until then the apps say saving to the account isn't switched on and everything stays on the device. They use the same login as the other apps.

## Her (private wishlist, favorites, dates, gift history)

The Her app (`/her/`) keeps everything in your own account through `/store/sync` (a list called `her`), so none of it is in the public code. Its "Fill in" button reads a shop page's name, price, and picture through the Worker (`/her/preview` and `/her/image`). The Worker only visits normal public https pages, never internal addresses, and some big shops block that; the app then lets you type the details or add your own photo. No new settings or secrets are needed. Paste the newest `worker.js` to turn it on.

## Us (shared plans and lists)

The Us app (`/us/`) shares a trip itinerary and lists between you and the person you link with. It uses the same link as Watch Together in the Anime Log (one linked person at a time), so linking in either place links both. Shared items are kept in the same `store_items` table under a key made from the two accounts, through `/us/sync`; only the two linked people can read or change them, and unlinking stops access for both. Paste the newest `worker.js` to turn it on.

## Our Pet (/pet/)

The shared pet game needs the newest `worker.js`: open `tools/sonny/worker.js`, copy all of it, paste it over the code in the Cloudflare Worker, and Deploy. It makes its own table. No new secrets.
The pet belongs to the linked pair (the same link the Us and Anime apps use). A pet adopted before linking moves in with the pair.
Game rules live in `pet/engine.js`. After changing them, run `python3 tools/sonny/embed-pet.py` and paste the Worker again.

### Phone notifications

Voucher and partner alerts work as soon as the newest `worker.js` is deployed. The signing key makes itself and lives in the database.
Care, sickness, and streak reminders need an hourly timer: Workers & Pages, the sonny Worker, Settings, Triggers, Cron Triggers, add `0 * * * *`. It can take up to 15 minutes to start.
On iPhone, notifications only work from a Home Screen app (iOS 16.4 or later).

## Madeleine's Desk (/desk/) and public wishlists (/wish/)

Madeleine signs in at `/desk/` with the same account as the other apps. Her wishes and vision board are saved to her own account through `/store/sync` (a list called `desk`).
Each wishlist can have a public link (`/wish/#code`). Friends need no account: they can open the shop page and mark a gift as claimed. Claims live in their own table (`wish_claims`) and are never sent to her desk or to her signed-in devices, so gifts stay a surprise. Turning a link off ends it for good; turning it on again makes a new one.
Paste the newest `worker.js` to turn it on. No new settings or secrets are needed.
The Planner keeps events and to-dos in the same `desk` list. Two linked accounts (the same link as Us, Anime, and Pet) see only the events each one marks as shared, through `/desk/partner`. It needs the newest `worker.js`; until then the Planner shows a notice and pauses adding.

Money (and later Wellness) is locked with her own passphrase. Entries are encrypted in her browser (AES-256-GCM, key wrapped with PBKDF2), saved in a list called `deskx`, and the server only stores the scrambled text. The passphrase is never sent and cannot be reset.

Wellness uses the same lock and the same `deskx` list as Money. Apple Health numbers come in by a Shortcut that copies text, which she pastes into the page, so they are scrambled before they are saved.

Social keeps posts and follower numbers in the `desk` list. It needs the newest `worker.js`; until then it shows a notice and pauses adding.
