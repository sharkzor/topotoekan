# Module-schema

Een module is een map `site/modules/<id>/` met `content.json` en `map.json`, plus een regel in `site/modules/index.json`. De app is volledig datagedreven: een nieuwe module vraagt geen JavaScript-wijzigingen zolang je de bestaande itemtypes gebruikt.

## `site/modules/index.json`

```json
{ "modules": [ { "id": "noord-europa-2027", "title": "Topo Noord-Europa", "subtitle": "Toets januari 2027", "testDate": "januari 2027", "folder": "noord-europa-2027" } ] }
```

## `content.json`

| veld | uitleg |
| --- | --- |
| `id`, `title`, `subtitle`, `testDate` | zoals in index.json (`id` moet gelijk zijn aan de mapnaam/id) |
| `source` | waar de kaart/namen vandaan komen (wordt op het overzicht getoond) |
| `verifiedNote` | korte notitie over wat gecontroleerd is (wordt getoond) |
| `groups[]` | `{ id, title, plus }`, volgorde = volgorde in het antwoordenblad. `plus: true` = Plus TOPO |
| `items[]` | zie hieronder |
| `statements[]` | ja/nee: `{ text, answer: true/false, explain, plus? }` |
| `compare[]` | kaart lezen, meerkeuze: `{ question, options[], answer, explain, plus? }`. `answer` staat in `options`; als het een itemnaam is, wordt het op de kaart gemarkeerd |
| `locate[]` | invuloefening: `{ subject: itemId, text: "Oslo ligt in het {0} van {1}.", blanks: [{ options[], answer }], explain, plus? }` |

### Item

| veld | uitleg |
| --- | --- |
| `id` | unieke slug, bijv. `kopenhagen` |
| `code` | de code op de kaart/het werkblad (`A`, `1`, `a`, `NK`...), uniek |
| `name` | juiste (Nederlandse) naam |
| `accept` | lijst extra geaccepteerde spellingen (mag leeg) |
| `group` | id van een groep |
| `type` | `country`, `city`, `water`, `area` of `point` |
| `iso` | ISO-A3/ADM0_A3 code, verplicht bij `country` |
| `lon`, `lat` | verplicht bij `city` en `point` |
| `inCountry` | item-id van het land (voor "Trek lijnen"). Weglaten bij meerdere landen (zoals Lapland) |
| `fact` | korte, kindvriendelijke uitleg |
| `plus` | optioneel; `true` als alleen Plus TOPO |

Regels: nooit gokken. Controleer elke naam, spelling, ligging en bewering. Antwoorden moeten feitelijk kloppen.

## `tools/maps/<id>.json` (kaartconfig, alleen voor de generator)

Projectie (`projection`: parallels, rotate, center, scale, translate), `width`/`height`, `colors` (ISO-A3 → kleur, alleen landen in de toets), `neutral` (buurlanden), optioneel `inset` (bijv. IJsland), `anchors` (itemid → [lon, lat] voor het label van landen/gebieden), `labelOffsets` (itemid → [dx, dy] voor stadslabels), `outlines` (gestippelde omtrekken: `points` in lon/lat) en `regions` (klikbare vlakken voor wateren en gebieden: `polygon` in lon/lat en `clip`: `sea` of een land-itemid).

## `map.json` (gegenereerd, niet met de hand bewerken)

`{ version, width, height, sea, land[], lakes, inset, outlines[], regions{}, pos{ itemId: {x,y,lx,ly,a?} } }`. Bouwen met `cd tools && node build-map.mjs <id>`.

## Controle

`cd tools && node validate-module.mjs <id>` controleert het schema, unieke codes/ids, verwijzingen, posities in map.json en alle antwoorden.
