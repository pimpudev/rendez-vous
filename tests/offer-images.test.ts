import assert from "node:assert/strict";
import { test } from "node:test";
import { createOfferImagePreview, detectOfferImageType, maxOfferImageBytes } from "../lib/offer-images";

test("detects only supported image signatures", () => {
  assert.equal(detectOfferImageType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
  assert.equal(detectOfferImageType(Uint8Array.from([0xff, 0xd8, 0xff])), "image/jpeg");
  assert.equal(detectOfferImageType(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])), "image/webp");
  assert.equal(detectOfferImageType(Uint8Array.from(Buffer.from("GIF87a"))), "image/gif");
  assert.equal(detectOfferImageType(Uint8Array.from(Buffer.from("GIF89a"))), "image/gif");
  assert.equal(detectOfferImageType(Uint8Array.from([0x25, 0x50, 0x44, 0x46])), null);
  assert.equal(detectOfferImageType(new Uint8Array()), null);
});

test("caps uploads at five megabytes", () => {
  assert.equal(maxOfferImageBytes, 5 * 1024 * 1024);
});

test("creates a still JPEG preview from an animated GIF", async () => {
  const gif = Buffer.from("R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=", "base64");
  const preview = await createOfferImagePreview(gif, "image/gif");
  assert.ok(preview);
  assert.equal(detectOfferImageType(preview), "image/jpeg");
  assert.equal(await createOfferImagePreview(gif, "image/png"), null);
});
