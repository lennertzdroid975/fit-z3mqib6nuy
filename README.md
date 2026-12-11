# FIT
Privé dashboard van Len. Sportpagina's zijn versleuteld met een pincode.

## Voor andere projecten (bv. League)
- **League:** `league.html` staat sinds 10 dec in de app-huisstijl (met tabbalk), op verzoek van Len. Werk bij voorkeur alleen `league.json` bij; de pagina leest die zelf. Pas je `league.html` toch aan, houd dan de huisstijl en de tabbalk.
- **League-bestanden (eigenaar league):** `league.html` (onder de app-balk), `league.json`, `league-melding.json`, `.github/league-melding.mjs` en `.github/workflows/league-melding.yml`. De League-workflow gebruikt dezelfde `FIT_PUSH` en `push_subs.enc`, maar schrijft `push_subs.enc` nooit. Een melding sturen = `league-melding.json` wijzigen en pushen.
- **Eigen pagina toevoegen:** zet je eigen bestanden in de root (bv. `league.html`, `league.json`) en voeg één item toe aan `secties.json`:
  `{"id":"league","titel":"League of Legends","kort":"League","href":"league.html","icoon":"game","sub":"...","eigenaar":"league"}`
  Iconen: home, kracht, lopen, weegschaal, game, punt. Het item verschijnt dan vanzelf in de tabbalk en als tegel op de startpagina.
- De sport-build overschrijft alleen eigen bestanden (index/trainingsplan/loopdagboek/gewicht.html, sw.js, manifest, iconen) en in `secties.json` alleen items met `"eigenaar":"sport"`. Bestanden en items van andere eigenaren blijven staan.
- Huisstijl om aan te sluiten: achtergrond #f1f1f3, witte kaarten (radius 18px, rand #e2e3e6), tekst #16181c, grijs #555b63, accent #c8452c (op wit als tekst #b13a22), lettertypen Barlow Condensed (koppen) en Barlow.
- `index.html` bevat nog het blok `LEAGUE-KNOP`; dat wordt overgeslagen zodra de startpagina-tegels er zijn.
- Voeg nieuwe bestanden ook toe aan `KERN` in `sw.js` voor offline gebruik (de sport-build neemt league.html, league.json en secties.json al mee).

## App-balk (11 dec 2026)
De balk bovenin en de tabbalk onderin staan in `app-balk.html` (gegenereerd door het Sport-project, niet bewerken).
Invullen zit nu helemaal rechts in de tabbalk en opent een keuzemenu (ochtendcheck, eten, training, League-game → `league.html#sessie`).
Een pagina van een ander project (zoals league.html) die er hetzelfde uit wil zien: vervang de eigen kopie van de balk door de inhoud van `app-balk.html`
(deel onder `<!--HEAD-->` in `<head>`, deel onder `<!--BODY-->` direct na `<body>`).
