// Any website you visit can send requests to 127.0.0.1. These checks keep other sites out.
import type { MiddlewareHandler } from "hono";

export function onlyThisApp(port: number): MiddlewareHandler {
  const hosts = [`127.0.0.1:${port}`, `localhost:${port}`];
  const origins = hosts.map((host) => `http://${host}`);

  return async (context, next) => {
    // A site can point its own domain at 127.0.0.1 to read the answers. The Host header
    // still carries that domain.
    if (!hosts.includes(context.req.header("host") ?? "")) return context.text("wrong host", 403);

    // A site can also post to 127.0.0.1 directly. Then the Host is right and the Origin is
    // the other site's. Requiring JSON makes the browser ask first, and we never say yes.
    if (!["GET", "HEAD"].includes(context.req.method)) {
      const origin = context.req.header("origin");
      if (origin !== undefined && !origins.includes(origin)) {
        return context.text("wrong origin", 403);
      }
      if (context.req.header("content-type")?.split(";")[0] !== "application/json") {
        return context.text("send JSON", 415);
      }
    }
    return next();
  };
}
