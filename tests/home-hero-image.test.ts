import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { BufferTarget, EncodedPacket, EncodedVideoPacketSource, Mp4OutputFormat, Output, WebMOutputFormat } from "mediabunny";
import { prepareHomeHeroImage, validateHomeHeroVideo } from "../lib/home-hero-image";
import { maxHomeHeroVideoBytes, parseByteRange } from "../lib/home-hero-media";
import { ApiRequestError, readJsonBody, readLimitedBody } from "../lib/http-security";

async function makeVideo(format: "mp4" | "webm") {
  const isMp4 = format === "mp4";
  const target = new BufferTarget();
  const output = new Output({ format: isMp4 ? new Mp4OutputFormat() : new WebMOutputFormat(), target });
  const source = new EncodedVideoPacketSource(isMp4 ? "avc" : "vp8");
  output.addVideoTrack(source);
  await output.start();
  const frame = Buffer.from(isMp4
    ? "AAAAFmW4AAQJ///4IooAAgf+OAAIX0cAAng="
    : "sAIAnQEqEAAQAAAHCIWFiJmEiAEkEBOtUB/AEGfv2P7/gOWf/3Oh/udD/c6H/7nQ/+Uq8Fjc3wA=", "base64");
  await source.add(new EncodedPacket(frame, "key", 0, 0.2), {
    decoderConfig: {
      codec: isMp4 ? "avc1.42C00A" : "vp8",
      codedWidth: 16,
      codedHeight: 16,
      ...(isMp4 ? { description: Buffer.from("AULACv/hAA9nQsAKjGnJqAgICDwiEagBAARozjyA", "base64") } : {}),
    },
  });
  source.close();
  await output.finalize();
  assert.ok(target.buffer);
  return new Uint8Array(target.buffer);
}

test("valid photos are decoded, resized and saved as WebP", async () => {
  const input = await sharp({ create: { width: 3000, height: 100, channels: 3, background: "red" } }).png().toBuffer();
  const output = await prepareHomeHeroImage(input, "image/png");
  const metadata = await sharp(output).metadata();
  assert.equal(metadata.format, "webp");
  assert.equal(metadata.width, 2560);
  assert.equal(metadata.height, 85);
});

test("rejects unsupported, mismatched and corrupt images", async () => {
  const png = await sharp({ create: { width: 2, height: 2, channels: 3, background: "red" } }).png().toBuffer();
  const invalidImages: Array<[Uint8Array, string | null]> = [
    [Buffer.from("GIF89a"), "image/gif"],
    [png, "image/jpeg"],
    [png.subarray(0, 8), "image/png"],
    [Buffer.from("not an image"), null],
  ];
  for (const [image, contentType] of invalidImages) {
    await assert.rejects(prepareHomeHeroImage(image, contentType), (error: unknown) =>
      error instanceof ApiRequestError && error.status === 400,
    );
  }
});

test("limits the actual streamed body even with an absent or false length", async () => {
  for (const contentLength of [null, "1"]) {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(Uint8Array.of(1, 2));
        controller.enqueue(Uint8Array.of(3, 4));
        controller.close();
      },
    });
    const headers = new Headers();
    if (contentLength) headers.set("content-length", contentLength);
    const init = { method: "POST", headers, body: stream, duplex: "half" };
    const request = new Request("http://localhost/upload", init);
    await assert.rejects(readLimitedBody(request, 3), (error: unknown) =>
      error instanceof ApiRequestError && error.status === 413,
    );
  }

  const request = new Request("http://localhost/upload", { method: "POST", body: Uint8Array.of(1, 2, 3) });
  assert.deepEqual(await readLimitedBody(request, 3), Uint8Array.of(1, 2, 3));
});

test("the shared body reader preserves JSON request validation", async () => {
  const request = new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json", "content-length": "20" },
  });
  await assert.rejects(readJsonBody(request, 3), (error: unknown) =>
    error instanceof ApiRequestError && error.status === 413,
  );
});

test("accepts valid MP4 and WebM video tracks and rejects corrupt or mismatched files", async () => {
  for (const format of ["mp4", "webm"] as const) {
    const video = await makeVideo(format);
    assert.equal(await validateHomeHeroVideo(video, `video/${format}`), `video/${format}`);
    await assert.rejects(validateHomeHeroVideo(video, "image/png"), (error: unknown) =>
      error instanceof ApiRequestError && error.status === 400,
    );
    await assert.rejects(validateHomeHeroVideo(video.subarray(0, 24), `video/${format}`), (error: unknown) =>
      error instanceof ApiRequestError && error.status === 400,
    );
  }
});

test("serves valid single byte ranges and rejects unsatisfiable ranges", () => {
  assert.deepEqual(parseByteRange("bytes=3-5", 10), { start: 3, end: 5 });
  assert.deepEqual(parseByteRange("bytes=8-", 10), { start: 8, end: 9 });
  assert.deepEqual(parseByteRange("bytes=-3", 10), { start: 7, end: 9 });
  assert.deepEqual(parseByteRange("bytes=0-999", 10), { start: 0, end: 9 });
  assert.equal(parseByteRange("bytes=10-", 10), "unsatisfiable");
  assert.equal(parseByteRange("bytes=-0", 10), "unsatisfiable");
  assert.equal(parseByteRange("bytes=0-1,4-5", 10), null);
});

test("allows a 50 MiB streamed video body but rejects an extra byte", async () => {
  const chunk = new Uint8Array(1024 * 1024);
  function request(extraByte: boolean) {
    let index = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (index < 50) controller.enqueue(chunk);
        else if (index === 50 && extraByte) controller.enqueue(Uint8Array.of(1));
        else controller.close();
        index++;
      },
    });
    const init = { method: "POST", body: stream, duplex: "half" };
    return new Request("http://localhost/upload", init);
  }
  assert.equal((await readLimitedBody(request(false), maxHomeHeroVideoBytes)).byteLength, maxHomeHeroVideoBytes);
  await assert.rejects(readLimitedBody(request(true), maxHomeHeroVideoBytes), (error: unknown) =>
    error instanceof ApiRequestError && error.status === 413,
  );
});
