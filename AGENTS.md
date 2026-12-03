# AGENTS.md

A local web app for finding förskola (preschool) jobs in Stockholm stad. It lets you browse two things:

- **Open jobs:** current förskola ads from Arbetsförmedlingen's Platsbanken.
- **Places to contact:** every förskola in Stockholm stad, whether or not it's hiring.

Each ad is linked to its förskola where possible. The app shows everything on a map, with distances from the user's home. It's a personal tool: it runs only on the user's Mac, with no backend and no deployment.

## Run it

```sh
npm install
npm run fetch:jobs     # refresh job ads   -> data/jobs.json
npm run fetch:places   # refresh förskolor -> data/places.json
npm run dev            # http://localhost:5173
npm run build          # compile check
```

Stack: React 19 + Vite, plain JS/JSX (no TypeScript), Leaflet via react-leaflet, Node 24. The fetch scripts are plain Node ESM with no framework.

## How it fits together

- `scripts/fetch-jobs.mjs` queries the JobTech JobSearch API (`jobsearch.api.jobtechdev.se`, free, no key) for "förskola", "förskollärare" and "barnskötare" in Stockholm stad (municipality concept id `AvNB_uwa_6n6`). It removes duplicates, keeps only förskola jobs and slims each ad down.
- `scripts/fetch-places.mjs` downloads SCB's open förskolor GeoPackage. It reads the file with the built-in `node:sqlite`, keeps municipality code `0180`, and converts the coordinates from SWEREF99 TM to WGS84 with `proj4`.
- `src/matchJobs.js` links ads to förskolor (rules below). Matching runs in the browser at load time, so the two data files stay independent.
- `src/data.js` combines both data sets and shows ALL-CAPS register names in normal case.
- `src/App.jsx` holds all filter, selection and home state. `JobsTab` and `PlacesTab` render cards, and `MapView` draws the map.
- `src/useHome.js` keeps the home location in `localStorage`. A link like `?home=<lat>,<lon>` sets it once and is then removed from the address bar.

All coordinates are `[lon, lat]` (GeoJSON order). Leaflet needs `[lat, lon]`, so use `toLatLng` in `MapView`.

## Decisions already made (don't revisit without asking)

- **Area:** Stockholm stad (the municipality) only, not the whole county.
- **Which ads are kept:** roles Barnskötare, Förskollärare and Förskolerektor, plus any ad whose headline mentions "förskol". Nanny and babysitter ads are dropped, even when labelled barnskötare.
- **Substitute agencies** (fixed list in `fetch-jobs.mjs`: People Productions/Pamoja, Tellusgruppen) appear in a separate "Bemanningsföretag" list and are never matched to a förskola.
- **Ranking:** places that are hiring come first. Role and kommunal/fristående (municipal/private) are filters. "Närmast hem först" (nearest home first) sorts by straight-line distance, not travel time.
- **Map:** OpenStreetMap tiles, no API key. List and map sit side by side, and the map stacks above the list under 800 px.
- **Design:** calm and clean, with a light background, a green accent (`--accent`), white rounded cards and orange for the selected item. Colours are CSS variables in `styles.css`.
- **No status tracking** (saved/contacted/applied) for now. The user chose not to add it yet.
- **Privacy:** the user's home address and coordinates must never be committed or hard-coded. They live only in the browser's `localStorage`.

## Matching rules (`src/matchJobs.js`)

1. **Name match:** every distinctive word in a förskola's name must appear in the ad's headline or workplace. Generic words (förskola, AB, ek för…) are ignored. A district word (Södermalm, Älvsjö…) must still match, but can't be the only word that matches. If several places match, the one nearest the ad's address wins.
2. **Fallback:** if no name matches, link to a förskola within 200 m of the ad's address whose owner shares a non-district word with the employer. City ads are never matched this way, because their address is usually the district office.
3. Otherwise the ad stays unlinked. A wrong link is worse than no link.

When matching changes, check every match by hand. The last check gave 25 of 66 ads linked, all correct.

## Known limits

- SCB's file has no phone, email or website for any förskola, only the address.
- The SCB download URL in `fetch-places.mjs` contains the year (2025) and must be updated when SCB publishes a new file. Some entries use a head-office address.
- Many city ads cover a whole area ("Vanadis förskolor") or use the district office's address, so they can't be linked to one förskola, and their distance is to the office.
- The agency list and the word lists in `matchJobs.js` are hand-maintained.

## Ideas not started yet

- Contact details (phone, website) for förskolor.
- Whether `data/` should be committed to git.
- Refreshing the job list automatically.
- Travel time by public transport (needs a Trafiklab key), status tracking, or a wider area.

## Checking changes

There's no test suite or linter yet. After a change:

1. Run `npm run build`. It must compile.
2. After changing the fetch scripts or matching, run the scripts and look at the counts and a sample of the results.
3. For UI changes, take screenshots with headless Chrome at 1440×900 and 600 px wide. Headless Chrome won't go below about 500 px, so a narrow screenshot will look cut off even when the page is fine:
   `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --window-size=1440,900 --virtual-time-budget=8000 --screenshot=<path> http://localhost:5173/`
   Clicks can't be tested this way, so name the click flows the user should try by hand.
