import { lookup } from "node:dns/promises";
import net from "node:net";

function normalizeHostname(hostname: string) {
  const lower = hostname.toLowerCase();
  const unwrapped = lower.startsWith("[") && lower.endsWith("]") ? lower.slice(1, -1) : lower;
  return unwrapped.replace(/\.+$/, "");
}

function extractMappedIpv4(address: string) {
  const lower = address.toLowerCase();
  if (!lower.startsWith("::ffff:")) return null;
  const rest = lower.slice(7);
  if (net.isIPv4(rest)) return rest;
  const hexMatch = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(rest);
  if (!hexMatch) return null;
  const hi = parseInt(hexMatch[1], 16);
  const lo = parseInt(hexMatch[2], 16);
  return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
}

export function privateAddress(address: string) {
  const lower = address.toLowerCase();
  if (net.isIPv4(lower)) return /^(10\.|127\.|0\.|169\.254\.|172\.(1[6-9]|2\d|3[0-1])\.|192\.168\.)/.test(lower);
  const mapped = extractMappedIpv4(lower);
  if (mapped) return privateAddress(mapped);
  return lower === "::" || lower === "::1" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80:");
}

/** Blocks SSRF targets, while allowing local preview URLs during development only. */
export async function assertAuditableUrl(value: string) {
  const url = new URL(value);
  if (!/^https?:$/.test(url.protocol) || url.username || url.password) throw new Error("Use a plain http(s) URL without embedded credentials.");
  const host = normalizeHostname(url.hostname);
  const local = ["localhost", "127.0.0.1", "::1"].includes(host);
  if (local && process.env.NODE_ENV !== "development") throw new Error("Local preview URLs are permitted only in development.");
  if (!local) {
    if (net.isIP(host) && privateAddress(host)) throw new Error("Private-network targets cannot be audited.");
    const addresses = await lookup(host, { all: true });
    if (addresses.some((item) => privateAddress(item.address))) throw new Error("Private-network targets cannot be audited.");
  }
  return url;
}
