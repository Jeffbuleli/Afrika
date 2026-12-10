# Africa Insight

Média d’analyse africaine bilingue (**FR / EN**).  
*L’Afrique expliquée - pas seulement racontée.*

**Prod :** [https://www.africa-insight.org](https://www.africa-insight.org)

Stack : **Next.js**, **Drizzle**, **SQLite**, images locales (R2 plus tard).

Repo : [github.com/Jeffbuleli/Afrika](https://github.com/Jeffbuleli/Afrika)

## Démarrage local

```bash
cd ~/Documents/Afrika
cp .env.example .env   # si besoin
npm install
npm run db:push
npm run db:seed
npm run dev
```

Ouvre [http://localhost:3001](http://localhost:3001)

- Site FR : `/fr` · EN : `/en` · Admin : `/admin`

### Identifiants admin (seed local)

- Email : `editor@africainsight.local`
- Mot de passe : `africa-insight-dev`

Modifie-les dans `.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `AUTH_SECRET`) puis relance `npm run db:seed`.

## Contenu

~1700 articles issus des briefings **SHINTA Upwork** (janvier-juillet 2026) :

- Pays : DRC, Mali, Djibouti, Rwanda, Sudan, Uganda
- Rubriques : Politique, Sécurité, Économie, Société, Justice, Culture, Afrique, Opinion

### Rédaction SHINTA (guide client)

Avant chaque rapport pays (1–15 / 16–31), suivre le canevas investisseur + polish OpenAI obligatoire :

- **Guide :** [`docs/shinta-report-guide.md`](docs/shinta-report-guide.md)
- **Prompt système OpenAI :** [`docs/shinta-openai-system-prompt.txt`](docs/shinta-openai-system-prompt.txt)

## Production (VPS)

VPS dédié **153.75.235.176**, domaine **www.africa-insight.org**, port local `3002`.
Le sous-domaine `africa.mcbuleli.org` est **délié** (ne doit plus pointer vers McBuleli).

```bash
# Sur le VPS (bootstrap une fois)
git clone https://github.com/Jeffbuleli/Afrika.git /opt/africa-insight
cd /opt/africa-insight/ops/vps
cp .env.example .env   # secrets forts + NEXT_PUBLIC_APP_URL=https://www.africa-insight.org
# nginx + certbot (voir ops/vps/nginx-africa.conf + issue-cert.sh)
bash /opt/africa-insight/ops/vps/deploy.sh
```

Déploiements suivants : push sur `main` → GitHub Action **Deploy VPS**, ou `bash /opt/africa-insight/ops/vps/deploy.sh`.

DNS (Cloudflare) : **A** `@` et `www` → `153.75.235.176` (proxy orange OK).
SEO : `https://www.africa-insight.org/sitemap.xml` + Search Console.

## Structure utile

| Chemin | Rôle |
|--------|------|
| `src/app/[locale]` | Pages publiques FR/EN |
| `src/app/admin` | CMS rédaction |
| `src/db` | Schéma Drizzle + SQLite |
| `ops/vps` | Docker, nginx, deploy |
| `content/seed-all.json` | Seed bilingue |
| `scripts/seed.ts` | Charge le seed |
| `docs/shinta-report-guide.md` | Canevas rapports SHINTA (client / investisseurs) |
| `docs/shinta-openai-system-prompt.txt` | Prompt style journalistique OpenAI |

## Scripts

```bash
npm run dev        # http://localhost:3001
npm run db:push    # applique le schéma SQLite
npm run db:seed    # catégories, articles, admin
npm run build
npm start
```
