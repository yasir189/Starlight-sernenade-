console.log("[BOOT] index.ts started");
import { StarlightClient } from "./core/client/StarlightClient.js";

const client = new StarlightClient();

process.on("unhandledRejection", reason => {
  console.error("❌ Unhandled promise rejection:", reason);
});

process.on("uncaughtException", error => {
  console.error("❌ Uncaught exception:", error);
});

client.on("error", error => {
  console.error("❌ Discord client error:", error);
});

client.start().catch(error => {
  console.error("❌ Starlight startup failed:", error);
});
