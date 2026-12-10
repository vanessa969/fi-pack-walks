# Fi Pack Walks · Saturday, January 9

Sign-up page for the Fi Ambassador Pack Walks in 12 cities.

## How it works
- `docs/` is the live site on GitHub Pages. Don't edit it by hand: it's built.
- `Index.html` (page), `hero.jpg` (hero image) and `Code.gs` (walk data, `WALKS`) are the sources.
- The form posts to the Google Apps Script web app (`Code.gs`), which adds the sign-up to the
  "Fi Pack Walks — Sign-ups" Google Sheet and sends the confirmation email.

## Make a change
1. Edit `Index.html`, or the walk cards in `Code.gs`.
2. Run `node build-pages.js`.
3. Commit and push. Pages updates in about a minute.

If you change `Code.gs` logic (not just walk data), also paste it into the Apps Script project and
deploy a new version of the existing web app deployment, so the URL stays the same.

## Before launch (Dec 19)
Remove the `noindex` line in `build-pages.js`, rebuild and push so search engines can find the page.

## Other files
- `cloudflare/`: the earlier Cloudflare Worker + D1 version (Fi login only). `node build-cloudflare.js` builds it.
- `preview.html`, `Hero.html`, `build-preview.js`: local preview helpers.
