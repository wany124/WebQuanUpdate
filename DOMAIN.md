# Point www.zhiyuquan.net at the Railway site

The new site is already live at
`https://webquanupdate-production.up.railway.app/`.
`https://www.zhiyuquan.net/` still serves the **old** site on a Vultr VPS
(`45.76.30.41`). Changing the domain is a DNS change, not a code deploy.
You do this in two dashboards: **Railway** (tell it the domain) and your
**DNS host** (point `www` away from Vultr).

Keep the Vultr VPS running until you have verified HTTPS on the new domain.
If something is wrong, you can revert the DNS record back to `45.76.30.41`.

---

## Current records (as of the last check)

| Name | Type | Value | Meaning |
|---|---|---|---|
| `www.zhiyuquan.net` | A | `45.76.30.41` | Old site (Vultr + nginx) |
| `zhiyuquan.net` (apex / root) | *(none)* | — | Nobody typing the root domain currently hits a site |
| Nameservers | NS | `ns-cloud-b1` … `ns-cloud-b4.googledomains.com` | DNS is Google Cloud DNS (Google Domains → Squarespace) |

TTL on `www` is already short (~5 minutes), so a cutover should show up quickly.

---

## 1. Add the custom domain in Railway

1. Open [Railway](https://railway.com) → project **noble-delight** → service **WebQuanUpdate**.
2. **Settings → Networking → Custom Domain**.
3. Add **`www.zhiyuquan.net`** (exactly this, including `www`).
4. Railway shows two records. Copy both — you need **both**:
   - a **CNAME** whose target looks like `xxxxxxxx.up.railway.app`
   - a **TXT** named `_railway-verify.www` (or `_railway-verify` relative to `www`) whose value looks like `railway-verify=…`

   If the dashboard writes the CNAME name as `@`, that means “the hostname you just added.” In your DNS editor that name is **`www`**, not the zone apex.

Do **not** change live DNS yet. First write down the two Railway values.

---

## 2. Update DNS (this is the actual cutover)

DNS for this domain is served by Google Cloud DNS (`ns-cloud-b*.googledomains.com`). Edit records in whichever of these you actually log into:

- **Squarespace Domains** (Google Domains was sold to Squarespace): [domains.squarespace.com](https://domains.squarespace.com) → `zhiyuquan.net` → DNS
- **Google Cloud Console**, if you ever moved the zone there: Cloud DNS → zone `zhiyuquan.net`

Then:

1. **Delete** the existing **A** record for `www` (`45.76.30.41`). A name cannot be both an A record and a CNAME.
2. Add the Railway **CNAME**:
   - Host / name: `www`
   - Target / value: the `*.up.railway.app` hostname Railway showed you
3. Add the Railway **TXT**:
   - Host / name: `_railway-verify.www` (use exactly what Railway printed)
   - Value: `railway-verify=…`
4. Save. Do not change nameservers. Do not turn the Vultr machine off.

Optional, later: if you also want `https://zhiyuquan.net/` (no `www`) to work, add that hostname as a **second** custom domain in Railway and create the records it shows for the apex. Google Cloud DNS does not allow a CNAME at the zone apex; you would need an ALIAS/ANAME provider or a Cloudflare proxy. You can skip this — the live site today is `www` only.

---

## 3. Wait for Railway TLS, then verify

1. Back in Railway → Custom Domain, wait until `www.zhiyuquan.net` shows as **verified** with a certificate (often a few minutes, sometimes up to an hour).
2. If it stays unverified, the usual cause is a missing TXT record, or the TXT sitting on `_railway-verify` instead of `_railway-verify.www`.
3. Open `https://www.zhiyuquan.net/` in a private window. You should see the **new** site (same content as the Railway URL), not the old “ZhiyuQuan.Net” Create React App page.
4. Check login at `https://www.zhiyuquan.net/auth`, a public page, and an editor save.
5. Confirm the certificate is valid (padlock, issued for `www.zhiyuquan.net`).

Until this is green, leave Vultr alone.

---

## 4. After the new domain is confirmed working

In Railway → WebQuanUpdate → **Variables**, add:

```
CANONICAL_HOST=www.zhiyuquan.net
```

Redeploy. That makes `https://webquanupdate-production.up.railway.app/…` 301-redirect to `https://www.zhiyuquan.net/…` so bookmarks and Google stop using the Railway hostname.

**Do not set this variable before step 3.** If you set it while `www` still points at Vultr, the Railway URL would send people to the old site.

---

## 5. Retire the Vultr VPS (days later, not immediately)

Only after you have used the new domain for a few days:

1. Take a last look on the Vultr box for anything that never made it into this app (old static files, extra pages).
2. Power off / destroy the VPS in the Vultr dashboard.
3. Cancel the Vultr subscription if that was the only thing on it.

DNS itself stays pointed at Railway; “retiring Vultr” just turns off the old server.

---

## Rollback

If `https://www.zhiyuquan.net/` is wrong after the change:

1. In DNS, delete the `www` CNAME.
2. Recreate the **A** record: `www` → `45.76.30.41`.
3. Remove `CANONICAL_HOST` if you already set it.
4. Traffic returns to the old Vultr site within a few minutes.
