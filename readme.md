# 🌌 AstroHub — L'Ancre & La Voile (`ia-local/Astro`)

Application web modulaire d'astronomie de précision, de cartographie zodiacale (sidérale & tropicale) et d'horoscopes quotidiens propulsée par **astronomy-engine** et orchestrée par l'agent **`@astrogem`**.

> **Déploiement** : GitHub Pages depuis le dossier `docs/` — **100 % statique, sans bundler**.

---

## ✨ Fonctionnalités principales

* **Observatoire Spatial (`observatoire-spatiale.html`)** :
  * Éphémérides temps réel des **10 astres** (Soleil, Lune, Mercure → Pluton) avec hauteur, azimut, distance et statut direct/rétrograde.
  * Double référentiel **Sidéral** (ayanamsa Lahiri + Centre Galactique) et **Tropical** (saisons & photopériode).
  * Indicateurs **Gravité & Marées** (`/120`), apogée/périgée, lune montante/descendante et **Matrice des 4 Règnes** (Humain, Animal, Végétal, Minéral).
  * Module de croisement **Duo** avec le ciel de l'instant T.
* **Cartographie Mobile-First (`cartographie.html`)** :
  * Roue SVG interactive des **5 Échelles Cosmiques** avec filtres tactiles par élément (`Feu`, `Terre`, `Air`, `Eau`, `GC`) et par échelle (`1` à `5`).
  * **Horizon Solaire & Lunaire** et **Timeline des Cycles** intégrés.
  * Contrôles rapides du temps (`-1j`, `Maintenant`, `+1j`) et du référentiel (`Double`, `Sidéral`, `Tropical`).
* **Base de Connaissances & Statistiques** :
  * `kb.html` : fiches physiques & symboliques des planètes et lexique (`data/kb/`).
  * `stats.html` : radar des éléments, dynamique Ancre/Voile et rétrogradations.
* **Horoscopes quotidiens & Zodiacaux** :
  * Profils **Mickael (L'Ancre)**, **Sandra (La Voile)**, **Le Duo** et les **12 signes** (`horoscope-zodiac.html`).

---

## 🗂️ Architecture du dépôt

```text
Astro/
├── SKILL.txt                      # Configuration & règles de l'agent @astrogem
├── README.md
└── docs/                          # Racine GitHub Pages
    ├── index.html                 # Hub principal
    ├── observatoire-spatiale.html # Observatoire complet (4 onglets)
    ├── cartographie.html          # Cercle zodiacal mobile-first
    ├── horoscope-zodiac.html      # Horoscopes des 12 signes
    ├── kb.html                    # Base de connaissances
    ├── stats.html                 # Statistiques du Duo
    ├── style.css
    ├── manifest.json
    ├── css/
    │   └── themes.css
    ├── js/
    │   ├── astro-engine.js        # Moteur ES6 (éphémérides, ayanamsa, marées, Duo)
    │   ├── loader.js              # Chargeur JSON avec cache mémoire
    │   ├── zodiac-map-svg.js      # Rendus SVG (Roue, Horizon solaire, Timeline)
    │   ├── stats.js               # Logique des statistiques
    │   └── kb.js                  # Logique de la Base de connaissances
    ├── data/                      # JSON quotidiens Duo, zodiac & KB
    │   └── kb/
    │       ├── planets.json
    │       └── glossary.json
    ├── data-mickael/              # Historique JSON Mickael (L'Ancre)
    ├── data-sandra/               # Historique JSON Sandra (La Voile)
    └── images/                    # Illustrations célestes (.png obligatoire)
