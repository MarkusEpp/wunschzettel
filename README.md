# Wunschzettel

Markus' Weihnachtswunschzettel 2026 als Präsentation zum Durchtippen, gedacht fürs Handy:
https://markusepp.github.io/wunschzettel/

Eine einzige Seite (`index.html`) ohne Framework und ohne Build. Grafik, Animationen und Ton entstehen im Browser; es werden keine fremden Dienste geladen.

- Veröffentlichen: GitHub Pages liefert den Branch `gh-pages` aus, also immer beide pushen: `git push origin main main:gh-pages`
- Test: `npm install`, dann `npm test` (tippt alle Szenen in einem emulierten Handy durch, Screenshots landen in `shots/`)
- Vorschaubild neu erzeugen: `node tests/make-og.mjs`
- Schriften: Cinzel, Cinzel Decorative, Cormorant Garamond, UnifrakturMaguntia (alle SIL Open Font License)
