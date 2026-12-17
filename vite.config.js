import ranks from "./api/osu.mjs";
import { createReadStream } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

function mountRanks(server) {
  server.middlewares.use("/api/osu", ranks);
}

export default {
  plugins: [
    {
      name: "osu-profile",
      configureServer(server) {
        mountRanks(server);
        server.middlewares.use("/local-map", (req, res) => {
          if (
            !["::1", "127.0.0.1", "::ffff:127.0.0.1"].includes(
              req.socket.remoteAddress,
            ) ||
            req.headers["x-local-map"] !== "1" ||
            req.headers["sec-fetch-site"] !== "same-origin"
          ) {
            res.writeHead(403).end();
            return;
          }
          res.setHeader("Cache-Control", "no-store");
          createReadStream(
            join(homedir(), "Downloads", "1074758 xi - FREEDOM DiVE.osz"),
          )
            .on("error", () => res.writeHead(404).end())
            .pipe(res);
        });
      },
      configurePreviewServer: mountRanks,
    },
  ],
};
