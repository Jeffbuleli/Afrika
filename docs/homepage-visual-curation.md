# Accueil — mix pays & visuels

## Répartition cible (20 slots)

| Pays | Part |
|------|------|
| RDC | 40% (8) |
| Rwanda | 30% (6) |
| Soudan | 15% (3) |
| Ouganda | 10% (2) |
| Autres | 5% (1) |

Fichier de référence éditoriale : `content/homepage-curation.json` (liste souhaitée — **ne pilote pas** l’accueil tant que l’équipe n’a pas validé un branchement dans `page.tsx`).

**Accueil actuel** : sélection via drapeaux `featured` dans le seed + logique historique dans `src/app/[locale]/page.tsx` (lead récent, rail Rwanda, `pickBalanced`). **Ne pas** régénérer l’accueil sans accord rédaction.

## Régénérer (sans toucher à l’ingest en cours)

```bash
cd ~/Documents/Afrika
python3 scripts/build-homepage-curation.py
```

Après gros ajouts seed (ex. fin desk Ouganda) : relancer puis commit `homepage-curation.json` + push `main`.

## Images cassées en prod

```bash
python3 scripts/audit-prod-covers.py   # HEAD séquentiel conseillé si rate-limit
python3 scripts/fix-broken-covers.py # si cover-audit.json liste de vrais 404
```

Beaucoup d’échecs « EOF / SSL » dans l’audit = limite Cloudflare sur requêtes parallèles, pas forcément des 404. Vérifier à la main les slugs **featured** / hero.

Les covers doivent être **dans git** (`public/covers/`) pour le deploy VPS ; le sync seed ne copie pas les fichiers manquants.