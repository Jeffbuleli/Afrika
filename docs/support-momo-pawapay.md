# Support — Mobile Money (PawaPay)

## Prod checklist (VPS `ops/vps/.env`)

1. `PAWAPAY_API_TOKEN` — Bearer token (production).
2. `PAWAPAY_ENV=production` (or omit; do not use `sandbox` on prod).
3. **Callback URL** in [PawaPay dashboard](https://dashboard.pawapay.io):  
   `https://www.africa-insight.org/api/webhooks/pawapay`  
   (Separate from McBuleli — each site needs its own URL if using the same merchant.)
4. Optional: `PAWAPAY_CALLBACK_SECRET` aligned with dashboard headers.

## Flow

1. `POST /api/support/momo/deposit` — creates row in `support_momo_deposits`, calls PawaPay `POST /v2/deposits`.
2. User confirms USSD on phone when status is `ACCEPTED`.
3. Status via `GET /api/support/momo/status/[depositId]` (poll) and/or PawaPay callback.

## Operator / MSISDN

PawaPay rejects deposits when the **provider id does not match the phone prefix**. The API uses MSISDN detection (same prefix map as McBuleli). If the UI operator disagrees with `243…`, the form returns `operator_mismatch`.

## Amounts / currency

- Presets: **CDF** 10 000 / 20 000 / 40 000 (default 20 000) ; **USD** 5 / 10 / 20 (default 5).
- Mixing currency and amount (e.g. USD + 20 000) returns `invalid_amount` — the form resets presets when switching currency.
- If USD is rejected by PawaPay for your merchant, try **CDF** (common on DRC wallets).

## Production DB

- Live SQLite is on the Docker volume `africa_data`. New tables (e.g. `support_momo_deposits`) are created at container start via `ops/vps/ensure-db-schema.js` (also baked into the image).
- If deploy Docker build failed (TypeScript), the site keeps the old image — MoMo routes may 500 until a green deploy lands.

## Debug

- Init refused: response `message` carries PawaPay `failureReason` when present.
- No USSD popup: init not `ACCEPTED` — check token, env URL, amount/currency, operator.
- Popup but page shows failure: confirm callback URL + poll; check container logs for `[support-momo]`.