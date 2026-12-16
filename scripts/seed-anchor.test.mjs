import test from "node:test";
import assert from "node:assert/strict";
import { commitServerSeed, deriveAnchoredSeed, verifyAnchoredSeed } from "./seed-anchor.mjs";

test("valid commitment and external entropy verify cleanly", () => {
  const serverSeed = "example-server-seed-01";
  const externalEntropy = "0x" + "ab".repeat(32);
  const commitment = commitServerSeed(serverSeed);
  const gameSeed = deriveAnchoredSeed(serverSeed, externalEntropy);

  const ok = verifyAnchoredSeed({
    serverSeed,
    externalEntropy,
    expectedCommitment: commitment,
    expectedGameSeed: gameSeed,
  });
  assert.equal(ok.verified, true);
  assert.equal(ok.commitmentMatch, true);
  assert.equal(ok.gameSeedMatch, true);
});

test("tampered serverSeed, tampered externalEntropy, or missing expected values fail", () => {
  const serverSeed = "example-server-seed-01";
  const externalEntropy = "0x" + "ab".repeat(32);
  const commitment = commitServerSeed(serverSeed);
  const gameSeed = deriveAnchoredSeed(serverSeed, externalEntropy);

  assert.equal(
    verifyAnchoredSeed({
      serverSeed: "swapped-server-seed",
      externalEntropy,
      expectedCommitment: commitment,
      expectedGameSeed: gameSeed,
    }).verified,
    false
  );
  assert.equal(
    verifyAnchoredSeed({
      serverSeed,
      externalEntropy: "0x" + "cd".repeat(32),
      expectedCommitment: commitment,
      expectedGameSeed: gameSeed,
    }).verified,
    false
  );
  assert.equal(
    verifyAnchoredSeed({ serverSeed, externalEntropy }).verified,
    false
  );
});
