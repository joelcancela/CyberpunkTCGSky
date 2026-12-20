# CyberpunkTCGSky

A read-only collection showcase built with Angular 22 and the Neuromancer CSS theme.

## Run locally

```powershell
npm install
npm start
```

Open the local address printed by Angular CLI.

## Card database

The read-only site loads its local card data from `public/card-database/cards.json` and one primary card image per record from `public/card-database/images/`. The captured dataset contains 160 unique cards; alternate printings and alternate-art images are omitted. The `owned` flag is based on whether any printing image for a unique card was found in the project owner's existing downloads; alternate images are used only for this ownership match.

The data and images were collected from [cyberpunktcg.com/cards](https://cyberpunktcg.com/cards) and its card data API. The project does not claim ownership of the card names, rules text, game symbols, trademarks, or artwork; those remain the property of their respective rights holders. This is an unofficial fan-made project.

To refresh the local copy, run:

```powershell
.\scripts\download-card-database.ps1
```

## Theme

The [Neuromancer CSS](https://github.com/joelcancela/Neuromancer.css) library is loaded from jsDelivr using the link documented in its README. The layout takes broad collection-management cues from the developer's PokeTCGSky and Yu-Gi-Oh_Sky.js projects without reusing their card assets.
