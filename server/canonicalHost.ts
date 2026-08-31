import type { Request, Response, NextFunction } from "express";

/**
 * Redirect every public hostname to CANONICAL_HOST (e.g. www.zhiyuquan.net)
 * once DNS for that domain points at this service.
 *
 * Leave CANONICAL_HOST unset until the custom domain is live — otherwise
 * visitors hitting *.up.railway.app would be sent to the old Vultr site.
 */
export function shouldSkipCanonicalRedirect(host: string, canonical: string): boolean {
  if (!host || host === canonical) return true;
  if (host === "localhost" || host === "127.0.0.1") return true;
  // Railway health checks and private networking use these hosts.
  if (host.endsWith(".railway.internal") || host.endsWith(".local")) return true;
  return false;
}

export function canonicalHostRedirect(req: Request, res: Response, next: NextFunction) {
  const canonical = process.env.CANONICAL_HOST?.trim().toLowerCase();
  if (!canonical) return next();

  const host = (req.hostname || "").toLowerCase();
  if (shouldSkipCanonicalRedirect(host, canonical)) return next();

  const url = `https://${canonical}${req.originalUrl}`;
  if (req.method === "GET" || req.method === "HEAD") {
    return res.redirect(301, url);
  }
  return res.redirect(308, url);
}
