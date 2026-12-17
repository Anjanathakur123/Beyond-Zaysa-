import assert from "node:assert/strict";
import { test } from "node:test";
import { statesPreviewAllowed } from "./states-preview.ts";

test("allows local and vercel preview hosts", () => {
  for (const h of ["localhost:3000", "127.0.0.1:3960", "localhost", "beyond-zasya-git-x.vercel.app"]) {
    assert.equal(statesPreviewAllowed(h, undefined), true, h);
  }
});

test("blocks the production domain and look-alikes", () => {
  for (const h of ["beyondzasya.com", "www.beyondzasya.com", "evil-vercel.app.example.com", "localhost.evil.com", "", null]) {
    assert.equal(statesPreviewAllowed(h, undefined), false, String(h));
  }
});

test("STATES_PREVIEW=1 opens it on any host", () => {
  assert.equal(statesPreviewAllowed("beyondzasya.com", "1"), true);
  assert.equal(statesPreviewAllowed("beyondzasya.com", "0"), false);
});
