# Cloudflare — durcissement rédaction Africa Insight

**Automatisé (recommandé)** — token API avec *Zone → WAF Edit* + *Zone Read* sur `africa-insight.org` :

```bash
export CLOUDFLARE_API_TOKEN='…'
bash ops/vps/cf-africa-insight-security.sh
```

Création du token : **My Profile → API Tokens → Create Token** → template « Edit zone DNS » insuffisant ; utiliser *Custom token* avec permissions **Zone → WAF → Edit** et **Zone → Zone → Read**, zone **africa-insight.org** uniquement.

---

À appliquer manuellement dans **Cloudflare Dashboard** → zone `africa-insight.org` → **Security** → **WAF** / **Security rules** (équivalent au script).

Prérequis : trafic bien proxifié (orange cloud) ; IP réelle transmise via `CF-Connecting-IP` (déjà utilisé par nginx).

## 1. Challenge sur l’espace rédaction

**Custom rule** (expression) :

```
(http.request.uri.path starts with "/admin") or (http.request.uri.path eq "/api/admin/login") or (http.request.uri.path eq "/api/admin/csrf")
```

**Action** : *Managed Challenge* (ou *JS Challenge* si trop de faux positifs).

Les navigateurs légitimes (CD, mobile) passent après un clic ; la plupart des scripts Frankfurt-style échouent.

## 2. Rate limiting login

**Rate limiting rule** :

- Path : `/api/admin/login`
- Requêtes : **10** / **5 minutes** / **IP**
- Action : Block ou Challenge

Complète nginx (`2 req/min` sur login).

## 3. (Optionnel) Blocage User-Agent vide

Uniquement sur login :

```
(http.request.uri.path eq "/api/admin/login") and (http.user_agent eq "")
```

Action : **Block**.

## 4. Ne pas faire sans accord équipe

- **Geo-block** total hors Afrique : risque si voyage / VPN.
- **IP allowlist** stricte : même problème pour la rédaction mobile.

Préférer **Managed Challenge** + MDP fort + domaine e-mail discret.

## Vérification

1. Depuis le navigateur : `https://www.africa-insight.org/admin/login` → challenge une fois, puis connexion avec `editor@africa.mcbuleli.org`.
2. Journaux admin : nouvelles lignes probe en `[tentative automatisée]` plutôt qu’e-mails SQLi bruts.