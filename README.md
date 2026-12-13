# Topo Toekan 🦜

Een Nederlandstalige oefen-app voor topografie, voor kinderen in groep 6/7. Timo de Toekan helpt met kaarten, flitskaarten, typoefeningen en een proeftoets die lijkt op de echte toets. De eerste module is **Topo Noord-Europa** (toets januari 2027).

Alles draait in de browser: een statische site zonder accounts. Voortgang blijft in `localStorage` van deze browser. Er wordt niets verstuurd.

## Functies

- **Overzicht** met grote kaart en een Antwoordenblad (code → naam + weetje), kaart en tabel zijn gekoppeld. Met "Namen op de kaart tonen" en "Verberg antwoorden" (zelf testen).
- **Plus TOPO** aan/uit per module (geldt voor alle oefenvormen).
- **Oefenvormen:** Ontdekken, Flitskaarten (Leitner-doosjes), Wat is de naam? (typen, met vergevingsgezinde spellingcheck), Kies de naam, Waar ligt…?, Trek lijnen, Ja of nee?, Kaart lezen, Waar ligt het? Leg uit, Toekan-race (60 seconden).
- **Proeftoets** in de stijl van het toetsblad, met nakijken, cijfer (1–10), geschiedenis en printversie.
- **Voortgang:** sterren per onderdeel, moeilijke namen, cijfers, alles wissen.
- Toekan-veren, confetti, optionele geluidjes (standaard uit), `prefers-reduced-motion` wordt gerespecteerd. Werkt op iPad, laptop en telefoon.

## Structuur

```
site/                  de website (puur statisch, geen build)
  index.html, css/app.css, js/ (ES-modules, hash-router), img/ (Toekan-tekeningen)
  modules/index.json   lijst met modules
  modules/<id>/        content.json (inhoud) + map.json (gegenereerde kaart)
tools/                 dev-tools (Node): build-map, validate-module, preview, smoke, flow
  maps/<id>.json       kaartconfig per module
bronnen/<id>/          foto's van het werkboek (alleen eigen referentie, nooit geserveerd)
docs/module-schema.md  schema van een module
.github/skills/topo-module/SKILL.md   stappenplan voor een nieuwe module
Dockerfile, nginx.conf, docker-compose*.yml, deploy.sh   deployment
```

## Lokaal draaien

```sh
python3 -m http.server -d site 8000   # open http://localhost:8000
# of met Docker:
docker compose up -d --build          # open http://localhost:8251
```

## Deployen op Ubuntu

1. Installeer Docker met de compose-plugin en clone deze repo op de server.
2. Optioneel: `cp .env.example .env` en pas poort/bind aan (standaard `8251`).
3. `./deploy.sh up` bouwt en start de container en controleert daarna `/healthz`.

Subcommando's: `up [--pull]`, `down`, `restart`, `logs`, `status`, `update` (git pull + herbouwen).

Achter een reverse proxy: zet `TOPOTOEKAN_BIND=127.0.0.1` en verwijs de proxy naar `http://127.0.0.1:8251`. Staat je proxy (bijv. Nginx Proxy Manager) in een extern Docker-netwerk? Zet dan `TOPOTOEKAN_PROXY_NETWORK=<netwerknaam>` in `.env`; `deploy.sh` laadt dan `docker-compose.proxy-network.yml` en de proxy gebruikt `http://topotoekan:8080`.

De container draait als niet-root, met read-only bestandssysteem, `cap_drop: ALL` en `no-new-privileges`.

## Een nieuwe module toevoegen

Zie `.github/skills/topo-module/SKILL.md` (stappenplan voor een Copilot-agent) en `docs/module-schema.md`. Kort: foto's in `bronnen/<id>/`, `content.json` schrijven, kaartconfig in `tools/maps/<id>.json`, kaart bouwen, registreren in `site/modules/index.json`, valideren en visueel controleren. Er is geen JavaScript-wijziging nodig.

| Module | Toets | Map |
| --- | --- | --- |
| Topo Noord-Europa | januari 2027 | `site/modules/noord-europa-2027/` |

## Kaart opnieuw genereren

```sh
cd tools
npm install
node build-map.mjs noord-europa-2027    # schrijft site/modules/noord-europa-2027/map.json
node preview.mjs                        # snelle voorvertoning (tools/.cache/preview.png)
node validate-module.mjs noord-europa-2027
node smoke.mjs && node flow.mjs         # Playwright (eerst: npx playwright install chromium)
```

Natural Earth-data wordt gedownload naar `tools/.cache/` (genegeerd door git).

## Privacy

Geen accounts, geen tracking, geen externe verzoeken. Voortgang staat alleen in `localStorage` (sleutel `topotoekan.v1`) en kan op de Voortgang-pagina gewist worden.

## Auteursrecht

De foto's in `bronnen/` zijn pagina's uit het werkboek (© Noordhoff). Ze staan alleen in git voor eigen referentie en worden niet door de website geserveerd of in de Docker-image gezet (zie `.dockerignore`). De kaart is zelf getekend met [Natural Earth](https://www.naturalearthdata.com/)-data (publiek domein).
