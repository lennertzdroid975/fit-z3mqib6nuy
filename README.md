# FIT
Privé dashboard. Inhoud is versleuteld.

## League-tegel (niet verwijderen bij rebuild)
`league.html` en `league.json` worden bijgehouden door Len's League-project; de sport-build moet ze laten staan en niet overschrijven.
In `index.html` staat in de wrapper (na `document.close()`) een blok `LEAGUE-KNOP` dat een knop naar `league.html` toevoegt. Neem dat blok mee in de index-template, en houd `league.html` en `league.json` in de `KERN`-lijst van `sw.js`.
