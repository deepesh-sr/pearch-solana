import cron from "node-cron";
import { buildApp } from "./app.js";
import { config } from "./config/env.js";
import { evaluateTriggers } from "./triggers/engine.js";

const app = buildApp();

const shutdown = async (signal: string): Promise<void> => {
  app.log.info({ signal }, "shutting down");
  await app.close();
  process.exit(0);
};
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

const runEvaluation = (label: string): void => {
  evaluateTriggers()
    .then((r) => app.log.info({ label, candidates: r.candidates, newCards: r.newCards.length }, "trigger evaluation"))
    .catch((e) => app.log.error({ label, err: String(e) }, "trigger evaluation failed"));
};

app
  .listen({ port: config.port, host: config.host })
  .then(() => {
    runEvaluation("startup"); // feed is never empty for demos
    cron.schedule("*/5 * * * *", () => runEvaluation("cron"));
  })
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
