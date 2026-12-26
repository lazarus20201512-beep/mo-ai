/**
 * MO.AI — static app plus a thin proxy.
 * The model keys live on this Worker only; the browser never sees one.
 */
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  BACKEND: { fetch(request: Request): Promise<Response> };
  APP_KEY: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    // The policy lives on the bot Worker; serve it here too so both domains answer.
    if (url.pathname === "/privacy") {
      return env.BACKEND.fetch(new Request("https://backend/privacy", { method: "GET" }));
    }
    if (url.pathname.startsWith("/api/")) {
      const headers = new Headers(request.headers);
      headers.set("x-app-key", env.APP_KEY);
      headers.delete("host");
      // A service binding avoids the same-zone fetch restriction on workers.dev.
      const response = await env.BACKEND.fetch(
        new Request(url.toString(), {
          method: request.method,
          headers,
          body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
        }),
      );
      return new Response(response.body, { status: response.status, headers: response.headers });
    }
    return env.ASSETS.fetch(request);
  },
};
