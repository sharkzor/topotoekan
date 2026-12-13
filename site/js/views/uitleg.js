import { h } from '../util.js';

export function uitleg({ root }) {
  root.append(
    h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'eyebrow' }, 'Hulp van Toekan'), h('h1', {}, 'Uitleg'))),
    h('div', { class: 'grid2' },
      h('div', { class: 'card' }, h('h2', {}, 'Zo werkt het'),
        h('ol', { class: 'tips' },
          h('li', {}, h('b', {}, 'Kijk eerst naar de kaart. '), 'Op het overzicht zie je alle codes en namen. Tik op een naam in het antwoordenblad: dan zie je waar het ligt.'),
          h('li', {}, h('b', {}, 'Oefen met flitskaarten. '), 'Denk eerst zelf na, tik op “Laat zien” en kijk of je het wist.'),
          h('li', {}, h('b', {}, 'Typ de namen. '), 'Bij “Wat is de naam?” oefen je precies wat op de toets komt.'),
          h('li', {}, h('b', {}, 'Maak een proeftoets. '), 'Je krijgt een cijfer. Rood betekent: nog even oefenen.'))),
      h('div', { class: 'card' }, h('h2', {}, 'Tips om topo te leren'),
        h('ul', {},
          h('li', {}, 'Leer eerst de landen, dan de hoofdsteden, dan de rest.'),
          h('li', {}, 'Oefen vaak een beetje: tien minuten per dag is beter dan een uur op één dag.'),
          h('li', {}, 'Maak een ezelsbruggetje, bijvoorbeeld bij moeilijke namen.'),
          h('li', {}, 'Let op de spelling: Göteborg schrijf je met ö.'),
          h('li', {}, 'Gebruik “Verberg antwoorden” en test jezelf zonder te kijken.'),
          h('li', {}, 'Plus TOPO is extra. Je kunt het aan- en uitzetten op het overzicht.'))),
      h('div', { class: 'card' }, h('h2', {}, 'Toekan-veren'),
        h('p', {}, 'Voor elke goede ronde krijg je veren 🪶. Met drie sterren krijg je er extra bij. Het geluid kun je bovenin aanzetten.')),
      h('div', { class: 'card' }, h('h2', {}, 'Voor ouders'),
        h('p', {}, 'Er zijn geen accounts. Alles wat je oefent wordt alleen in deze browser opgeslagen (localStorage). Er wordt niets verstuurd. Wissen kan bij Voortgang.'),
        h('p', {}, 'De kaart is getekend met Natural Earth-data (publiek domein). De namen zijn gecontroleerd met de werkboekkaart.'))));
}
