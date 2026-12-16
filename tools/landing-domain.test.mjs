import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import worker from "./landing-domain.mjs";

const config = JSON.parse(
  readFileSync(new URL("./wrangler.json", import.meta.url)),
);
const host = config.routes[0].pattern;
const alias = `https://${host}`;
const source = `https://${readFileSync(new URL("../CNAME", import.meta.url), "utf8").trim()}`;

test("only the exact product domain serves public reads", async (t) => {
  const upstream = t.mock.method(
    globalThis,
    "fetch",
    () => new Response("site"),
  );
  for (const name of [
    "aidenahn.com",
    "www.aidenahn.com",
    "auth.fishcut.aidenahn.com",
  ]) {
    assert.equal(
      (await worker.fetch(new Request(`https://${name}/`))).status,
      404,
    );
  }
  assert.equal(
    (await worker.fetch(new Request(alias, { method: "POST" }))).status,
    405,
  );
  const upgrade = await worker.fetch(new Request(`http://${host}/en/`));
  assert.equal(upgrade.status, 308);
  assert.equal(upgrade.headers.get("location"), `${alias}/en/`);
  assert.equal(upstream.mock.callCount(), 0);
});

test("the origin is fixed and receives no request credentials or query string", async (t) => {
  t.mock.method(globalThis, "fetch", (url, options) => {
    assert.equal(url.origin, source);
    assert.equal(url.search, "");
    assert.equal(options.method, "HEAD");
    assert.equal(options.redirect, "manual");
    assert.deepEqual([...options.headers.keys()], ["if-none-match"]);
    return new Response(null, { status: 304 });
  });
  for (const path of ["/en/terms/", "//other.example/"]) {
    const response = await worker.fetch(
      new Request(`${alias}${path}?ref=private`, {
        method: "HEAD",
        headers: {
          "If-None-Match": '"v1"',
          Cookie: "test=1",
          Authorization: "test",
        },
      }),
    );
    assert.equal(response.status, 304);
  }
});

test("relative and absolute directory redirects stay on the product domain", async (t) => {
  let destination = `${source}/en/privacy/`;
  t.mock.method(
    globalThis,
    "fetch",
    () =>
      new Response(null, {
        status: 301,
        headers: { Location: destination },
      }),
  );
  const request = new Request(`${alias}/en/privacy?ref=one`);
  for (const path of [destination, "/en/privacy/"]) {
    destination = path;
    const response = await worker.fetch(request);
    assert.equal(
      response.headers.get("location"),
      `${alias}/en/privacy/?ref=one`,
    );
  }
  destination = "https://other.example/";
  assert.equal((await worker.fetch(request)).status, 502);
});

test("HTML keeps the published contact address and the origin cache duration", async (t) => {
  const html = '<a href="mailto:contact@example.com">contact@example.com</a>';
  t.mock.method(
    globalThis,
    "fetch",
    () =>
      new Response(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "max-age=600",
        },
      }),
  );
  const page = await worker.fetch(new Request(alias));
  assert.equal(page.headers.get("cache-control"), "max-age=600, no-transform");
  assert.equal(await page.text(), html);
});

test("video seeking preserves byte ranges and streams the upstream response", async (t) => {
  const partial = new Response("part", {
    status: 206,
    headers: { "Content-Range": "bytes 0-3/80" },
  });
  t.mock.method(globalThis, "fetch", (url, options) => {
    assert.equal(url.href, `${source}/assets/shots/demo-edit.mp4`);
    assert.equal(options.headers.get("range"), "bytes=0-3");
    return partial;
  });
  const request = new Request(`${alias}/assets/shots/demo-edit.mp4`, {
    headers: { Range: "bytes=0-3" },
  });
  assert.equal(await worker.fetch(request), partial);
});
