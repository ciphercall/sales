import { defineConfig, loadEnv } from "vite";
import reactRefresh from "@vitejs/plugin-react-refresh";
import react from "@vitejs/plugin-react";
import path from "path";
import fs from "fs";
import rollupReplace from "@rollup/plugin-replace";

function formatBuiltAtStamp(value) {
  if (!value) return "dev";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "dev";
  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}.${pad(date.getHours())}${pad(date.getMinutes())}`;
}

function readAppVersionMeta() {
  const raw = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, "version.json"), "utf8"),
  );
  return {
    version: `${raw.major}.${raw.medium}.${raw.minor}`,
    build: String(Number(raw.build) || 0),
    builtAt: formatBuiltAtStamp(raw.builtAt),
  };
}

const appVersionMeta = readAppVersionMeta();

function restartOnLegacySourceChanges() {
  return {
    name: "restart-on-legacy-source-changes",
    apply: "serve",
    configureServer(server) {
      const legacyRoot = path.resolve(server.config.root, "src/old");
      const { watcher, httpServer } = server;
      let restartTimer;

      const scheduleRestart = (file) => {
        const relative = path.relative(legacyRoot, file);
        if (
          relative === ".." ||
          relative.startsWith(`..${path.sep}`) ||
          path.isAbsolute(relative) ||
          !/\.(?:[cm]?[jt]s|[jt]sx)$/i.test(relative)
        ) {
          return;
        }

        clearTimeout(restartTimer);
        restartTimer = setTimeout(() => {
          server.restart().catch((error) => {
            server.config.logger.error(
              `Failed to restart Vite after a legacy source file changed: ${error.message}`,
            );
          });
        }, 300);
      };

      // File additions and removals can leave stale resolutions in Vite's module graph.
      watcher.on("add", scheduleRestart).on("unlink", scheduleRestart);
      httpServer?.once("close", () => {
        clearTimeout(restartTimer);
        watcher.off("add", scheduleRestart).off("unlink", scheduleRestart);
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ["VEHICLE_GEOCODING_"]);
  // A private or commercially hosted Nominatim-compatible service; no public
  // OSM endpoint default (its public service is not for fleet tracking).
  const geocodingRoutes = env.VEHICLE_GEOCODING_URL
    ? {
        "^/vehicle-geocoding/reverse(?:\\?.*)?$": {
          target: env.VEHICLE_GEOCODING_URL,
          changeOrigin: true,
          rewrite: (url) => url.replace(/^\/vehicle-geocoding/, ""),
          configure(proxy) {
            proxy.on("proxyReq", (request) => {
              request.removeHeader("cookie");
              request.removeHeader("authorization");
              if (env.VEHICLE_GEOCODING_TOKEN)
                request.setHeader(
                  "Authorization",
                  `Bearer ${env.VEHICLE_GEOCODING_TOKEN}`,
                );
            });
          },
        },
      }
    : {};
  return {
    define: {
      "import.meta.env.VITE_VEHICLE_GEOCODING_ENABLED": JSON.stringify(
        Boolean(env.VEHICLE_GEOCODING_URL),
      ),
      "import.meta.env.VITE_APP_VERSION": JSON.stringify(
        appVersionMeta.version,
      ),
      "import.meta.env.VITE_APP_BUILD": JSON.stringify(appVersionMeta.build),
      "import.meta.env.VITE_APP_BUILT_AT": JSON.stringify(
        appVersionMeta.builtAt,
      ),
    },
    resolve: {
      alias: [
        {
          // "@": path.resolve(__dirname, "./src"),
          find: "@",
          replacement: path.resolve(__dirname, "./src"),
        },
      ],
    },

    plugins: [
      rollupReplace({
        preventAssignment: true,
        values: {
          __DEV__: JSON.stringify(true),
          "process.env.NODE_ENV": JSON.stringify("development"),
        },
      }),
      {
        name: "app-version-manifest",
        generateBundle() {
          this.emitFile({
            type: "asset",
            fileName: "app-version.json",
            source: JSON.stringify(appVersionMeta),
          });
        },
        configureServer(server) {
          server.middlewares.use("/app-version.json", (_req, res) => {
            res.setHeader("Content-Type", "application/json");
            res.setHeader("Cache-Control", "no-store");
            res.end(JSON.stringify(appVersionMeta));
          });
        },
      },
      react(),
      restartOnLegacySourceChanges(),
    ],
    preview: { proxy: { ...geocodingRoutes } },
    server: {
      proxy: {
        ...geocodingRoutes,
        "/api": "http://localhost:5000/", // the address that u serve in the backend
      },
    },
  };
});
