# SUNLINE

A 3D scrollytelling feed of good news, built for poidh bounty #1627.

Live site: https://oscar5858-sudo.github.io/sunline-1627/

## How it works
- `scripts/fetch-stories.mjs` pulls public RSS feeds, drops negative or noisy items, and writes `data/stories.json`.
- `index.html` + `app.js` render the stories as a Three.js scene with scroll-driven chapters.
- `scripts/make-og.py` generates `og.png` for link previews.
- `.github/workflows/pages.yml` refreshes the feed every 6 hours and deploys to GitHub Pages.

## Run locally
```bash
node scripts/fetch-stories.mjs
python3 -m http.server 8000
```
Open http://localhost:8000 (opening the file directly will not work because the page uses fetch).

## License
MIT
