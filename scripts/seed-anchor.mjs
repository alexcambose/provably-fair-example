#!/usr/bin/env node
/**
 * Optional, zero-dependency offline Seed Anchor helper for provably fair games.
 * Binds an operator's server seed commitment to any external 32-byte public
 * entropy (for example a future drand quicknet round or Bitcoin block hash).
 *
 * Protocol (MIT):
 *   1. commitment = 0x + sha256(utf8(serverSeed))
 *   2. Publish/anchor commitment before the external entropy round exists.
 *   3. gameSeed   = HMAC-SHA256(key = utf8(serverSeed), message = lowercase 0x externalEntropy)
 *
 * Pure offline math only: no keys, no wallets, no network calls, no funds moved.
 *
 * Usage:
 *   node scripts/seed-anchor.mjs --commit <serverSeed>
 *   node scripts/seed-anchor.mjs --verify <serverSeed> <0xExternalEntropy> <0xExpectedCommitment> [expectedGameSeed]
 */
import crypto from "node:crypto";

const HEX32 = /^0x[0-9a-fA-F]{64}$/;

export function commitServerSeed(serverSeed) {
  if (typeof serverSeed !== "string" || !serverSeed.length) {
    throw new TypeError("serverSeed must be a non-empty string");
  }
  return "0x" + crypto.createHash("sha256").update(serverSeed, "utf8").digest("hex");
}

export function deriveAnchoredSeed(serverSeed, externalEntropy) {
  if (typeof serverSeed !== "string" || !serverSeed.length) {
    throw new TypeError("serverSeed must be a non-empty string");
  }
  if (typeof externalEntropy !== "string" || !HEX32.test(externalEntropy)) {
    throw new TypeError("externalEntropy must be a 0x-prefixed 32-byte hex string");
  }
  return crypto
    .createHmac("sha256", Buffer.from(serverSeed, "utf8"))
    .update(externalEntropy.toLowerCase(), "utf8")
    .digest("hex");
}

export function verifyAnchoredSeed({
  serverSeed,
  externalEntropy,
  expectedCommitment,
  expectedGameSeed,
}) {
  const commitment = commitServerSeed(serverSeed);
  const gameSeed = deriveAnchoredSeed(serverSeed, externalEntropy);
  const commitmentMatch =
    expectedCommitment === undefined
      ? null
      : typeof expectedCommitment === "string" &&
        HEX32.test(expectedCommitment) &&
        commitment === expectedCommitment.toLowerCase();
  const gameSeedMatch =
    expectedGameSeed === undefined
      ? null
      : typeof expectedGameSeed === "string" &&
        gameSeed === expectedGameSeed.toLowerCase().replace(/^0x/, "");
  const hasCheck = commitmentMatch !== null || gameSeedMatch !== null;
  return {
    verified: hasCheck && (commitmentMatch ?? true) && (gameSeedMatch ?? true),
    commitment,
    gameSeed,
    commitmentMatch,
    gameSeedMatch,
  };
}

async function main(argv) {
  const [cmd, a, b, c, d] = argv;
  if (cmd === "--commit" && a) {
    console.log(JSON.stringify({ commitment: commitServerSeed(a) }, null, 2));
    return;
  }
  if (cmd === "--verify" && a && b && c) {
    const out = verifyAnchoredSeed({
      serverSeed: a,
      externalEntropy: b,
      expectedCommitment: c,
      expectedGameSeed: d,
    });
    console.log(JSON.stringify(out, null, 2));
    process.exit(out.verified ? 0 : 1);
  }
  console.error(
    "Usage: --commit <serverSeed> | --verify <serverSeed> <0xExternalEntropy> <0xExpectedCommitment> [expectedGameSeed]"
  );
  process.exit(2);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
