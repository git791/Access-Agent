import assert from "node:assert/strict";
import test from "node:test";
import { assertAuditableUrl, privateAddress } from "../../lib/url-security";

test("URL policy rejects embedded credentials before any request is made", async () => {
  await assert.rejects(() => assertAuditableUrl("https://user:secret@example.com"), /embedded credentials/);
});

test("URL policy rejects localhost outside development", async () => {
  await assert.rejects(() => assertAuditableUrl("http://localhost:3000"), /Local preview URLs/);
});

test("URL policy rejects trailing-dot localhost and IPv6 loopback outside development", async () => {
  await assert.rejects(() => assertAuditableUrl("http://localhost.:3000"), /Local preview URLs/);
  await assert.rejects(() => assertAuditableUrl("http://LOCALHOST..:3000"), /Local preview URLs/);
  await assert.rejects(() => assertAuditableUrl("http://[::1]:3000"), /Local preview URLs/);
});

test("URL policy rejects 0.0.0.0 and IPv6-mapped IPv4 loopback/private URLs", async () => {
  await assert.rejects(() => assertAuditableUrl("http://0.0.0.0:3000"), /Private-network targets/);
  await assert.rejects(() => assertAuditableUrl("http://[::ffff:127.0.0.1]:3000"), /Private-network targets/);
  await assert.rejects(() => assertAuditableUrl("http://[::ffff:10.0.0.1]"), /Private-network targets/);
  await assert.rejects(() => assertAuditableUrl("http://[::ffff:192.168.1.1]"), /Private-network targets/);
});

test("privateAddress blocks IPv6-mapped IPv4 private addresses and allows public ones", () => {
  assert.equal(privateAddress("::ffff:127.0.0.1"), true);
  assert.equal(privateAddress("::ffff:7f00:1"), true);
  assert.equal(privateAddress("::ffff:10.0.0.1"), true);
  assert.equal(privateAddress("::ffff:172.16.0.1"), true);
  assert.equal(privateAddress("::ffff:192.168.1.1"), true);
  assert.equal(privateAddress("::ffff:169.254.169.254"), true);
  assert.equal(privateAddress("::ffff:0.0.0.0"), true);
  assert.equal(privateAddress("::"), true);
  assert.equal(privateAddress("::ffff:93.184.216.34"), false);
  assert.equal(privateAddress("93.184.216.34"), false);
});
