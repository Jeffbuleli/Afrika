# Admin & rédaction — sécurité

Africa Insight est un média public : scans automatiques sur `/admin` et `/api/admin/login` sont **normaux**. L’objectif est de **ralentir les bots**, **ne pas aider la corrélation** (e-mail sur domaine `mcbuleli.org`), et **détecter** une vraie compromission.

## Déjà en place

- E-mail rédaction sur domaine **non affiché** sur le site (`editor@africa.mcbuleli.org`).
- CSRF court sur la page `/admin/login`.
- Limites nginx + verrouillage applicatif (IP / e-mail).
- Journaux **Connexions éditeur** (succès / échec, pays, IP).
- Cookies session `httpOnly`, `Secure`, `SameSite=Strict` en prod.
- Rejet des domaines externes en prod via `ADMIN_LOGIN_EMAIL_DOMAIN`.
- Probes (SQLi, honeypot, User-Agent bot) → pénalité renforcée + libellé log `[tentative automatisée]`.

## Variables VPS (`ops/vps/.env`)

| Variable | Rôle |
|----------|------|
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Compte SQLite ; MDP long et unique |
| `AUTH_SECRET` | JWT session — régénérer invalide les sessions |
| `ADMIN_LOGIN_EMAIL_DOMAIN` | Ex. `africa.mcbuleli.org` — seuls ces e-mails déclenchent une vérif. bcrypt |

Reset MDP : `bash ops/vps/reset-admin-password.sh` sur le VPS.

## Cloudflare (recommandé)

Le site mentionne déjà CDN/WAF Cloudflare. À configurer sur le tableau de bord (voir **`ops/vps/cloudflare-admin-waf.md`**) :

- **Managed Challenge** ou **JS Challenge** sur `/admin*` et `/api/admin/login`.
- Règle rate limiting login (ex. 10 req / 5 min / IP).
- Bloquer pays non nécessaires **uniquement** si l’équipe n’édite jamais depuis ces pays (sinon garder challenge).

## Que surveiller dans l’admin

| Signal | Action |
|--------|--------|
| `[tentative automatisée]` / `[domaine non autorisé]` | Bruit — rien à faire |
| `Connexion OK` avec e-mail ou IP **inconnus** | MDP + `AUTH_SECRET` + audit immédiat |
| Beaucoup d’échecs **votre** e-mail depuis **CD** | Vérifier la saisie (`@africa.mcbuleli.org`) |

## Déploiement des changements nginx

Après modification de `ops/vps/nginx-africa.conf` :

```bash
sudo cp /opt/africa-insight/ops/vps/nginx-africa.conf /etc/nginx/sites-available/africa-insight.org
sudo nginx -t && sudo systemctl reload nginx
```

(Le dépôt est déployé via GitHub Actions ; la copie vers `sites-available` reste une étape manuelle sur le VPS si le symlink pointe vers ce fichier.)