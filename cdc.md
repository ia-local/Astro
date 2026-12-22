# Cahier des Charges — AstroHub v2.0 (`ia-local/Astro`)

**Dépôt** : `https://github.com/ia-local/Astro`  
**Chemin local** : `/Volumes/devOps/projets/Astro`  
**Déploiement** : GitHub Pages (`docs/`) — 100 % statique, zéro bundler  
**Agent** : `@astrogem` (`model/skill.txt`)  

---

## 1. Audit & Nettoyage de l'arborescence actuelle

Avant d'implémenter la v2.0, les éléments suivants doivent être nettoyés/déplacés :

| Chemin actuel | Anomalie | Action recommandée |
| :------------ | :------- | :----------------- |
| `docs/astro-engine` | Fichier vide ou sans extension | Supprimer |
| `docs/cosmology-engine.js` | Doublon de `docs/js/cosmology-engine.js` | Supprimer (remplacé par `docs/js/astro-engine.js`) |
| `docs/js/cosmology-engine.js` | Ancien moteur global | Fusionner dans `docs/js/astro-engine.js` puis supprimer |
| `docs/workflow.yml` | Mal placé pour GitHub Actions | Déplacer vers `.github/workflows/daily-astro.yml` |
| `docs/scripts/generate-daily.mjs` | Exposé publiquement dans `docs/` | Déplacer vers `scripts/generate-daily.mjs` |
| `docs/images/mickael-2026-11-33.png` | Date invalide (`11-33`) | Renommer ou supprimer |
| `docs/observatoire-spatiale_V1.html` | Archive obsolète | Archiver hors `docs/` ou supprimer |
| `docs/horoscope-zodiac.html` + `cartographie.html` | Deux vues redondantes | Fusionner dans `docs/horoscope-zodiac.html` |

---

## 2. Architecture cible des modules ES6 (`docs/js/`)

Tous les scripts utilisent `<script type="module">` après le chargement unique de `astronomy-engine@2.1.19` via `cdn.jsdelivr.net`.

### 2.1 `docs/js/astro-engine.js` (Moteur de calcul unique)
* Calcul des éphémérides des **10 astres** (Soleil, Lune, Mercure → Pluton) en géocentrique et héliocentrique.
* Double référentiel : **Tropical** (saisons, photopériode) et **Sidéral** (ayanamsa Lahiri + Centre Galactique `GC`).
* Calculs dérivés : hauteur/azimut (Bavent `49.23° N, -0.18° O` ou GPS), phase lunaire, illumination %, indice de marée (`0–120`), apogée/périgée, lune montante/descendante, durée du jour.
* Méthodes clés : `init()`, `computeSnapshot(date, lat, lon)`, `analyzeDuoWithSky(date1, date2, snap)`.

### 2.2 `docs/js/loader.js` (Chargeur JSON unifié + cache)
* Cache mémoire `Map` pour éviter les `fetch()` redondants.
* Fonctions exportées :
  * `loadJSON(url, fallback)`
  * `loadConfig(profile)` (`config.json`, `config-mickael.json`, `config-sandra.json`)
  * `loadDaily(profile, dateStr)` (`data/`, `data-mickael/`, `data-sandra/`, `data/zodiac/`)
  * `loadPlanetsKB()` (`data/kb/planets.json`)
  * `loadGlossaryKB()` (`data/kb/glossary.json`)
  * `loadVivantData()` (`vivant-data.json`)

### 2.3 `docs/js/timeline.js` *(Nouveau — Animation SVG temps réel)*
* Moteur de lecture temporelle basé sur `requestAnimationFrame` piloté par un **timestamp Unix** (`ms`).
* Modes de lecture :
  * **Temps réel (1x)** : avance **seconde par seconde** (`+1s/s`).
  * **Accéléré** : sélecteur de vitesse (`1x`, `60x` = 1 min/s, `3600x` = 1 h/s, `86400x` = 1 j/s).
  * **Contrôles** : Play / Pause, retour à *Maintenant*, curseur *scrubber* sur 24h ou sur le cycle lunaire (29,5 j).
* Callback `onTick(date, snap)` qui rafraîchit en continu le SVG (`zodiac-map-svg.js`) et les compteurs horaires sans recharger la page.

### 2.4 `docs/js/zodiac-map-svg.js` (Cartographie SVG des 5 Échelles)
* Rendus vectoriels propres avec attributs `data-scale="1..5"` et `data-element="feu|terre|air|eau|gc"` :
  1. `renderZodiacWheel(svgEl, snap, options)` — Double anneau Sidéral/Tropical + Centre Galactique + planètes.
  2. `renderSolarHorizon(svgEl, snap)` — Courbe de hauteur du Soleil et de la Lune au-dessus de l'horizon.
  3. `renderTimeline(svgEl, events, currentDate)` — Frise chronologique des cycles avec curseur mobile synchronisé sur `timeline.js`.

### 2.5 `docs/js/kb.js` (Base de Connaissances)
* Connecte `kb.html` à `loader.js` (`planets.json`, `glossary.json`, `vivant-data.json`).
* Recherche instantanée, filtrage par catégorie (planètes, marées, lexique) et affichage des fiches physiques + symboliques.

### 2.6 `docs/js/stats.js` (Statistiques du Duo)
* Connecte `stats.html` à `loader.js` et `astro-engine.js`.
* Calcul et affichage de la répartition des éléments (Feu, Terre, Air, Eau), du rythme **Ancre / Voile** et des périodes de rétrogradation à partir des historiques `data/*.json`, `data-mickael/*.json`, `data-sandra/*.json`.

---

## 3. Fusion des vues HTML

| Page | Rôle v2.0 |
| :--- | :--- |
| `docs/index.html` | Hub d'accueil mobile-first (résumé du jour, lecteur audio, accès rapides) |
| `docs/horoscope-zodiac.html` | **Vue fusionnée** : Cercle zodiacal SVG des 5 Échelles + Timeline seconde par seconde + Horizon solaire + Horoscopes des 12 signes (`data/zodiac/YYYY-MM-DD.json`) |
| `docs/observatoire-spatiale.html` | Tableau complet des 10 astres, gravité/marées, matrice des 4 règnes et croisement Duo |
| `docs/couple.html` | Bulletin quotidien du Duo (`data/YYYY-MM-DD.json`) |
| `docs/mickael.html` | Bulletin quotidien Mickael — L'Ancre (`data-mickael/`) |
| `docs/sandra.html` | Bulletin quotidien Sandra — La Voile (`data-sandra/`) |
| `docs/kb.html` | Base de connaissances interactive |
| `docs/stats.html` | Tableau de bord statistique du Duo |

---

## 4. Refonte Charte Graphique (`docs/css/themes.css` & `docs/style.css`)

* **Design System** : Dark-space glassmorphism haute lisibilité, mobile-first (`360px` → `1200px`), accessible (contraste WCAG AA, `prefers-reduced-motion`).
* **Palette CSS (`:root` & `[data-theme]`)** :
  * Fond profond : `--bg-space: #070b14`, `--bg-card: rgba(16, 24, 40, 0.78)`.
  * Bordures subtiles : `--border-glass: rgba(148, 163, 184, 0.16)`.
  * Éléments (cohérents SVG + badges + boutons) :
    * `--el-feu: #ff4d6d`
    * `--el-terre: #52b788`
    * `--el-air: #4ea8de`
    * `--el-eau: #7b2cbf`
    * `--el-gc: #b5179e`
    * `--accent-solar: #ffd166`
  * Thèmes dynamiques : `[data-theme="duo"]`, `[data-theme="mickael"]` (dominante Terre), `[data-theme="sandra"]` (dominante Feu/Air).
* **Règles transversales** :
  * `[role="tabpanel"][hidden] { display: none !important; }`
  * Barres de filtres défilables horizontalement au pouce sur mobile.
  * Animations fluides sur les transitions SVG et boutons tactiles (`min-height: 40px`).

---

## 5. Automatisation & `@astrogem`

* **Action programmée Gemini** : exécution quotidienne à **8h00** (`/astro-mickael`, `/astro-sandra`, `/astro-couple`, `/horoscope --all`) avec les 4 étapes obligatoires (Titre, Image `.png`, 5 sections, JSON strict).
* **GitHub Actions** : `.github/workflows/daily-astro.yml` exécutant `scripts/generate-daily.mjs` (API Groq `llama-3.1-8b-instant` + secret `GROQ_API_KEY`).
