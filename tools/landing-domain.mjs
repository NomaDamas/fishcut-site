// Keep the browser on the product domain while GitHub Pages serves the site.
const origin = "https://fishcut.nomadamas.org";
const allowedHeaders = [
  "range",
  "if-range",
  "if-none-match",
  "if-modified-since",
];

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.host !== "fishcut.aidenahn.com") {
      return new Response(null, { status: 404 });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, {
        status: 405,
        headers: { Allow: "GET, HEAD" },
      });
    }
    if (url.protocol === "http:") {
      url.protocol = "https:";
      return Response.redirect(url.href, 308);
    }

    // Forward static resources only. Do not send cookies, auth, or URL parameters.
    const target = new URL(origin);
    target.pathname = url.pathname;
    const headers = new Headers();
    for (const name of allowedHeaders) {
      if (request.headers.has(name))
        headers.set(name, request.headers.get(name));
    }
    const response = await fetch(target, {
      method: request.method,
      headers,
      redirect: "manual",
    });
    // Pages adds a trailing slash to directory URLs. Preserve the original query
    // locally so a campaign link stays intact without sending it upstream.
    const location = response.headers.get("location");
    if (location && [301, 302, 303, 307, 308].includes(response.status)) {
      const next = new URL(location, target);
      if (next.origin !== origin) return new Response(null, { status: 502 });
      url.pathname = next.pathname;
      return Response.redirect(url.href, response.status);
    }
    // Keep the published contact address readable without JavaScript.
    if (response.headers.get("content-type")?.startsWith("text/html")) {
      const page = new Response(response.body, response);
      page.headers.append("Cache-Control", "no-transform");
      return page;
    }
    return response;
  },
};
