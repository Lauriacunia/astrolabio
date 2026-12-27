# Astrolabe data

Retrieved on 2026-12-25. Both JSON files are UTF-8 without a byte order mark. They live in
[src/app/astrolabe/data/](../../src/app/astrolabe/data/), with their TypeScript types in `types.ts`.

## Sources and licences

| Data | Source | Licence |
| --- | --- | --- |
| Municipality names, codes, districts and islands | DGT, Carta Administrativa Oficial de Portugal (CAOP): [mainland 2025](https://infogeo.dgterritorio.gov.pt/arcgis/rest/services/Hosted/caop2025_municipios/FeatureServer), [Azores 2022](https://infogeo.dgterritorio.gov.pt/arcgis/rest/services/Hosted/Concelhos_RAA/FeatureServer), [Madeira 2022](https://infogeo.dgterritorio.gov.pt/arcgis/rest/services/Hosted/Concelhos_Arquip%C3%A9lago_da_Madeira/FeatureServer) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 299 seat coordinates | [GeoNames, PT.zip](https://download.geonames.org/export/dump/PT.zip) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 9 seat coordinates | [Wikidata](https://www.wikidata.org/) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Star positions and proper motions | van Leeuwen (2007), *Hipparcos, the New Reduction*, [A&A 474, 653](https://ui.adsabs.harvard.edu/abs/2007A&A...474..653V), VizieR I/311 | See the note below |
| V magnitudes | ESA (1997), *The Hipparcos and Tycho Catalogues*, VizieR I/239 | See the note below |
| Bayer and Flamsteed designations | Hoffleit and Warren (1991), *Bright Star Catalogue*, 5th ed., VizieR V/50 | See the note below |
| Star names, and the designation of α Com | [IAU Catalog of Star Names](https://www.pas.rochester.edu/~emamajek/WGSN/IAU-CSN.txt), version of 2022-04-04 | Creative Commons Attribution, according to the file header |
| Constellation lines | A simple set made for this project, not copied from another sky map | Same as this repository |

**The app must show this credit** (write the wording in European Portuguese, keep the names and links):

> Fonte: Direção-Geral do Território (DGT), CAOP, CC BY 4.0, adapted. Seat coordinates: GeoNames, CC BY 4.0, adapted, and Wikidata. Star names: IAU Working Group on Star Names, CC BY. Star data: Hipparcos (ESA 1997; van Leeuwen 2007) and Bright Star Catalogue, via VizieR, CDS, Strasbourg.

No source used here has a share-alike condition. OpenStreetMap (ODbL) was used only to check coordinates and to choose between GeoNames and Wikidata. None of its coordinates are in these files.

**VizieR note:** the catalogues came from the [CfA mirror](https://vizier.cfa.harvard.edu/viz-bin/VizieR), because CDS was offline. The CDS licence page was offline too. VizieR's rules are reported as free for scientific use with citation, with commercial use depending on the catalogue. Read them before any commercial use.

## [municipalities.json](../../src/app/astrolabe/data/municipalities.json)

An array of 308 objects, sorted by code.

| Field | Meaning |
| --- | --- |
| `slug` | Unique ASCII identifier for URLs |
| `name` | Name in CAOP |
| `code` | Four-digit municipality code (DICO), as a string: the first four digits of DICOFRE |
| `region` | `mainland`, `madeira` or `azores` |
| `districtOrIsland` | District on the mainland, island elsewhere |
| `latitude`, `longitude` | Municipal seat in WGS 84 decimal degrees, north and east positive |
| `timeZone` | IANA time zone |
| `coordinateSource` | `geonames:<id>` or `wikidata:<id>` |

GeoNames is the default source for coordinates. Wikidata replaces it in three cases:

- The GeoNames point is outside the municipality: Sintra, which was 36 km off.
- It is over 1 km from the OpenStreetMap seat, and Wikidata is within 1 km: Castelo de Paiva, Vizela, Lisboa, Ourém, Funchal.
- It is rounded to a whole arcminute, and Wikidata is finer and closer to OpenStreetMap: Penela, Nordeste, Povoação.

GeoNames marks 248 seats as such. The others were matched by name and municipality code. Three needed a manual match: Sousel (listed as "Souzel"), Lajes do Pico ("Lajes") and Corvo ("Vila do Corvo").

## [stars.json](../../src/app/astrolabe/data/stars.json)

- `epoch`, `equinox`, `frame`, `units`, `source`: metadata for the whole file.
- `stars`: sorted by right ascension.
- `constellationLines`: per constellation, `segments` holds pairs of star ids. For the film rete only. Some segments end on a star of a neighbouring constellation.

| Star field | Meaning |
| --- | --- |
| `id` | Hipparcos (HIP) number |
| `name` | IAU name, or `null` |
| `designation` | Bayer designation, or Flamsteed if there is none |
| `constellation` | IAU three-letter abbreviation |
| `magnitude` | Johnson V. Close double stars may have one combined value |
| `rightAscension`, `declination` | Degrees, mean equator and equinox of J2030.0, epoch J2030.0 |
| `rete` | `["film"]` or `["film", "paper"]`. `paper` means the star appears on the paper rete: as a pointer, as the Pollux notch or, for Regulus (HIP 49669), only as a printed dot |

**Method:** Hipparcos positions (ICRS, epoch 1991.25) were moved to 2030.0 with their proper motions, then precessed with the IAU 2006 model, including frame bias. These are mean places: no nutation, aberration, parallax or refraction.

**Selection:** V 3.5 or brighter, plus fainter stars needed for the figures, all north of declination −23.436°. That gives 330 stars, 25 of them also for paper: 23 pointers, the Pollux notch and the Regulus dot. See [parts-spec.md](../parts-spec.md), section 4, for the choice of Denebola and Mirach over Hamal.

## Checks

| Check | Result |
| --- | --- |
| Municipalities | 278 mainland, 11 Madeira, 19 Azores. Slugs and codes unique, no empty fields |
| Seat inside its official DGT boundary | 308 of 308 |
| Distance to the OpenStreetMap seat, all 308 | Median 0.19 km, largest 1.15 km (São Roque do Pico) |
| Distance to the Wikidata seat, 297 GeoNames entries | Median 0.12 km, largest 4.22 km (Góis, where OpenStreetMap is 0.30 km away) |
| 37 stars against US Naval Observatory apparent places, 2030-01-01 | Largest separation 0.011° |
| 329 stars against the Bright Star Catalogue, precessed with IAU 1976 | Largest separation 3.8 arcseconds |
| Paper stars above 15° in Porto, at any sidereal time | At least 9 |

## Fonts

The PDF embeds [Archivo](https://github.com/Omnibus-Type/Archivo), Regular and SemiBold, from
[public/fonts/archivo/](../../public/fonts/archivo/). The web pages use the
`@fontsource-variable/archivo` package instead.

- Licence: SIL Open Font License 1.1, in [OFL.txt](../../public/fonts/archivo/OFL.txt). Copyright 2020 The Archivo Project Authors.
- Origin: the TrueType files of commit `211127690e8ff106c36c935f7e5e697114cff103`, unchanged.

| File | SHA-256 |
| --- | --- |
| `Archivo-Regular.ttf` | `59fbfd8a9bb41301bfe950e7b097fd42d52af224a07761e2c1b2c959a4c9cf9a` |
| `Archivo-SemiBold.ttf` | `6598b6ed816158767a7633bdfb01d78daf54cab4cd4d9d3cc0cfd995f4723083` |

## Known limits

- A seat is a town, not a point. Sources differ by a few hundred metres, and 1 km changes the latitude by only 0.009°.
- Wikidata is not fully independent of GeoNames: 108 of the 297 compared points are practically identical.
- Abrantes, Entroncamento, Carregal do Sal, Santana and Praia da Vitória are rounded to a whole arcminute. All are within 0.6 km of OpenStreetMap.
- The Azores and Madeira layers are from CAOP 2022, not 2025. Their codes match the current GeoNames list.
- CAOP says "Calheta de São Jorge", while INE prints "Calheta (R.A.A.)". The file follows CAOP.
- Antares and Fomalhaut are visible from Portugal but lie south of the plate's edge. Canis Major, Scorpius, Sagittarius and Corvus are cut for the same reason.
- Mira (ο Cet) is left out because its brightness varies widely.
- α Com was not in the Bright Star Catalogue extract, so it is the one star without that second check.
