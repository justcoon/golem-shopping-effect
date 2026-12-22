import * as fs from "node:fs";
import { Effect } from "effect";
import { HttpServerResponse } from "effect/http";
import { Http, HttpRouter } from "@golemcloud/effect-golem";

const fileResponseHeaders = {
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: https:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
};

HttpRouter.define("WebAssistant", {
  mount: Http.mount("/assistant", {
    fileResponseHeaders,
  }),
  static: [
    { route: "/", path: "/web/assistant.html" },
    { route: "/assets/*", path: "/web/assets/$1" },
  ],
}).register();

const frontendFileResponseHeaders = {
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self'; img-src 'self' data: https:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
};

HttpRouter.define("WebFrontend", {
  mount: Http.mount("/", {
    fileResponseHeaders: frontendFileResponseHeaders,
  }),
  static: [
    { route: "/", path: "/frontend/index.html" },
    { route: "/login", path: "/frontend/index.html" },
    { route: "/products", path: "/frontend/index.html" },
    { route: "/cart", path: "/frontend/index.html" },
    { route: "/checkout", path: "/frontend/index.html" },
    { route: "/orders", path: "/frontend/index.html" },
    { route: "/aiassistant", path: "/frontend/index.html" },
    { route: "/assets/*", path: "/frontend/assets/$1" },
  ],
}).implement(
  // Workaround: `static` only allows `/*` wildcards with a `/$1` target,
  // so dynamic SPA routes (`/products/:id`, `/orders/:id`) fall back to `index.html` here.
  Effect.succeed(
    Effect.gen(function* () {
      const req = yield* HttpRouter.request;
      if (
        req.method === "GET" &&
        (req.path.startsWith("/products/") || req.path.startsWith("/orders/"))
      ) {
        const html = yield* Effect.try(() => fs.readFileSync("/frontend/index.html", "utf8")).pipe(
          Effect.option,
        );
        if (html._tag === "Some") {
          return HttpServerResponse.text(html.value, {
            contentType: "text/html; charset=utf-8",
            headers: frontendFileResponseHeaders,
          });
        }
      }
      return HttpServerResponse.empty({ status: 404 });
    }),
  ),
);

HttpRouter.define("WebManager", {
  mount: Http.mount("/manager", {
    fileResponseHeaders,
  }),
  static: [
    { route: "/", path: "/web/manager.html" },
    { route: "/assets/*", path: "/web/assets/$1" },
  ],
}).register();
