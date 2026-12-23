import fs from "node:fs";
import { airport } from "../worker.ts";
try {
  const observation = await airport();
  fs.writeFileSync(".dados/sbpf.json", JSON.stringify(observation));
  console.log("SBPF", observation);
} catch (e) {
  console.warn("Sem nova observação SBPF", e.message);
}
