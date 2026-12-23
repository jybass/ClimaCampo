import { defineConfig } from "vite";
import { api, refresh } from "./worker.ts";
export default defineConfig({
  plugins: [
    {
      name: "clima",
      config(_, { mode }) {
        if (mode === "cloudflare")
          return { publicDir: false, build: { outDir: "dist-cloud" } };
      },
      configureServer(server) {
        const memory = new Map<string, string>();
        const get = (key: string) => JSON.parse(memory.get(key) ?? "null");
        const env = {
          CLIMA: {
            async get(key: string | string[]) {
              return typeof key === "string"
                ? get(key)
                : new Map(key.map((k) => [k, get(k)]));
            },
            async put(key: string, value: string) {
              memory.set(key, value);
            },
          },
          INMET_TOKEN: process.env.INMET_TOKEN,
        } as unknown as Parameters<typeof refresh>[0];
        let initial = refresh(env);
        const timer = setInterval(() => {
          initial = refresh(env);
        }, 3600000);
        server.httpServer?.once("close", () => clearInterval(timer));
        server.middlewares.use(async (req, res, next) => {
          if (!req.url?.startsWith("/api/")) return next();
          res.setHeader("Content-Type", "application/json");
          try {
            if (req.url.startsWith("/api/live")) await initial;
            res.end(
              JSON.stringify(
                await api(new URL(req.url, "http://localhost"), env),
              ),
            );
          } catch {
            res.statusCode = 503;
            res.end("{}");
          }
        });
      },
    },
  ],
});
