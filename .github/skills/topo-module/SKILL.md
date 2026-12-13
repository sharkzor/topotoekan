---
name: topo-module
description: Voeg een nieuwe topografie-module (toets) toe aan Topo Toekan vanuit foto's van de werkboekkaart, de namenlijst en eventueel een oude toets. Gebruik bij "voeg een nieuwe topo-module toe", "nieuwe toets/kaart", of als de gebruiker foto's van een topokaart geeft.
---

# Nieuwe Topo Toekan-module toevoegen

Doel: een correcte, datagedreven module in `site/modules/<id>/`. Er is geen JavaScript-wijziging nodig. Lees eerst `docs/module-schema.md`.
Feitelijke juistheid gaat boven alles: een kind leert hiermee voor een toets. Gok nooit; vraag de gebruiker bij twijfel.

## Stappen

1. **Kies een id** (slug + jaar, bijv. `zuid-europa-2028`) en een titel/subtitel/testdatum.
2. **Foto's opslaan** in `bronnen/<id>/` (kaart, namenwerkblad, optioneel oude toets). Deze foto's zijn auteursrechtelijk beschermd: ze blijven in git onder `bronnen/` maar mogen NOOIT in `site/` of de Docker-image komen.
3. **Kaart goed lezen.** Maak verkleinde kopieën buiten de repo-bronnen, bijv. `sips -Z 2000 in.jpeg --out tools/.cache/img/x.jpg` en uitsneden voor details (`sips -c H W --cropOffset Y X`). Noteer elke code (letters = landen, cijfers = steden/hoofdsteden, kleine letters = wateren, hoofdletters = gebieden, tweeletterige codes = Plus TOPO), kleuren per land, gestippelde omtrekken en inzetkaartjes.
4. **Namen invullen.** Lees het namenwerkblad. Zoek elke naam op (Cito 100 Topo-conventies, Nederlandse exoniemen: Kopenhagen, Sint-Petersburg, Praag...). Controleer dubbel (twee bronnen) en vraag de gebruiker om hulp bij elke onduidelijkheid, ook bij de wateren.
5. **`content.json` schrijven** volgens `docs/module-schema.md`: groepen in werkbladvolgorde, items (met `accept`-varianten, `iso` of `lon/lat`, `inCountry`, korte `fact` in kindertaal), en representatieve `statements` (ja/nee), `compare` (kaart lezen) en `locate` (invuloefening). Bekijk de oude toets om de vraagstijl te volgen. Alle beweringen moeten feitelijk geverifieerd zijn. Plus-onderdelen krijgen een Plus-groep of `plus: true`. Vul `source` en `verifiedNote` in.
6. **Kaartconfig schrijven:** `tools/maps/<id>.json` (kopieer `tools/maps/noord-europa-2027.json` als voorbeeld): projectie en schaal zodat het gebied lijkt op de werkboekkaart, kleuren per land, inzetkaartjes, ankers, labeloffsets, omtrekken en regio's voor wateren/gebieden.
7. **Kaart bouwen:** `cd tools && npm install && node build-map.mjs <id>` (downloadt Natural Earth-data naar `tools/.cache/`). Controleer snel met `node preview.mjs`. Gebruik `ADM0_A3`-codes (sommige NE-landen hebben `ISO_A3 = -99`).
8. **Registreren:** voeg de module toe aan `site/modules/index.json` (`id`, `title`, `subtitle`, `testDate`, `folder`).
9. **Valideren:** `cd tools && node validate-module.mjs <id>` moet `OK` geven. Los alle fouten op en lees de waarschuwingen.
10. **Visueel controleren:** `python3 -m http.server -d site 8000` en bekijk `#/module/<id>`; maak screenshots met Playwright (`node smoke.mjs`, `node flow.mjs`; pas de routes in `smoke.mjs` aan). Leg het overzicht naast de foto: staat elke code op de juiste plek (labels, stadspunten, gestippelde omtrekken, wateren)? Pas ankers, offsets en regio's aan en bouw de kaart opnieuw.
11. **README bijwerken:** voeg de module toe aan de modulestabel.
12. **Niet committen** tenzij de gebruiker erom vraagt. Meld wat je hebt gecontroleerd en waar je onzeker over bent.

## Let op

- Alle tekst in het Nederlands, kort en kindvriendelijk (groep 6/7).
- Wijzig bestaande modules niet, behalve op verzoek.
- Gebruik alleen bestaande itemtypes: `country`, `city`, `water`, `area`, `point`.
- Voor "Trek lijnen" heeft een item `inCountry` nodig (hoofdsteden, steden, plus-items); gebieden over meerdere landen niet.
