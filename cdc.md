## Module Zodiaque Universel : `/horoscope` & `horoscope-zodiac.html`

### Objectif
Étendre **L'Ancre & La Voile** (`ia-local/Astro`) au-delà des profils individuels (`Mickael`, `Sandra`, `Duo`) en ajoutant un générateur universel pour les 12 signes du zodiaque, déployable en 100 % statique sur GitHub Pages.

### Spécification de la commande `/horoscope`
* **Déclencheurs** :
  * `/horoscope --<signe>` : génère la fiche du jour pour un signe ciblé.
  * `/horoscope` ou `/horoscope --all` : génère l'ensemble des 12 signes pour la date du jour.
* **Format de sortie JSON (`data/zodiac/YYYY-MM-DD.json`)** :
  ```json
  {
    "date": "2026-12-20",
    "formattedDate": "Dimanche 20 Décembre 2026",
    "signs": {
      "belier": {
        "name": "Bélier",
        "element": "Feu",
        "transit": "...",
        "love": "...",
        "projects": "...",
        "activities": "...",
        "intimacy": "..."
      }
    }
  }
