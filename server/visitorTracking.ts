import { createHash } from "crypto";
import type { Request } from "express";

export type GeoResult = {
  latitude: number;
  longitude: number;
  city?: string;
  region?: string;
  country?: string;
};

function hashIp(ip: string): string {
  const salt = process.env.SESSION_SECRET || "visitor-map";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export function getClientIp(req: Request): string | null {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].split(",")[0].trim();
  }
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.length > 0) {
    return realIp.trim();
  }
  return req.socket.remoteAddress || null;
}

export function normalizeIp(ip: string): string {
  // Strip IPv6-mapped IPv4 prefix
  if (ip.startsWith("::ffff:")) return ip.slice(7);
  return ip;
}

export function isLocalOrPrivateIp(ip: string): boolean {
  const value = normalizeIp(ip);
  if (value === "127.0.0.1" || value === "::1" || value === "localhost") return true;
  if (value.startsWith("10.")) return true;
  if (value.startsWith("192.168.")) return true;
  if (value.startsWith("169.254.")) return true;
  const match = value.match(/^172\.(\d+)\./);
  if (match) {
    const second = Number(match[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

export function visitorIpHash(ip: string): string {
  return hashIp(normalizeIp(ip));
}

/** In-memory geo cache to stay within free API rate limits. */
const geoCache = new Map<string, { at: number; value: GeoResult | null }>();
const GEO_TTL_MS = 24 * 60 * 60 * 1000;

export async function lookupGeo(ip: string): Promise<GeoResult | null> {
  const normalized = normalizeIp(ip);
  if (isLocalOrPrivateIp(normalized)) return null;

  const cached = geoCache.get(normalized);
  if (cached && Date.now() - cached.at < GEO_TTL_MS) {
    return cached.value;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(normalized)}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      geoCache.set(normalized, { at: Date.now(), value: null });
      return null;
    }

    const data = (await res.json()) as {
      success?: boolean;
      latitude?: number;
      longitude?: number;
      city?: string;
      region?: string;
      country?: string;
    };

    if (
      !data.success ||
      typeof data.latitude !== "number" ||
      typeof data.longitude !== "number"
    ) {
      geoCache.set(normalized, { at: Date.now(), value: null });
      return null;
    }

    const value: GeoResult = {
      latitude: data.latitude,
      longitude: data.longitude,
      city: data.city || undefined,
      region: data.region || undefined,
      country: data.country || undefined,
    };
    geoCache.set(normalized, { at: Date.now(), value });
    return value;
  } catch {
    geoCache.set(normalized, { at: Date.now(), value: null });
    return null;
  }
}
