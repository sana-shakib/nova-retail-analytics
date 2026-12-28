// The job only reads the synthetic snapshot before the static site is built.
import { getLlama, LlamaChatSession } from "node-llama-cpp";
import { readFile, writeFile, rename } from "node:fs/promises";
const [modelPath, path] = process.argv.slice(2);
const data = JSON.parse(await readFile(path, "utf8"));
const llama = await getLlama({ gpu: false, build: "never" });
const model = await llama.loadModel({ modelPath });
const choices = [
  "basket",
  "stock",
  "retention",
  "margin",
  "expiry",
  "conversion",
];
const plans = {};
for (const v of Object.values(data.views).filter((v) => v.period === 30)) {
  const context = await model.createContext({ contextSize: 1536, threads: 2 });
  try {
    const session = new LlamaChatSession({
      contextSequence: context.getSequence(),
      systemPrompt:
        "You are a retail analyst. Choose the most urgent intervention and a different secondary experiment from: basket (sell bundles), stock (transfer goods), retention (recover inactive buyers), margin (limit discounts), expiry (rotate lots), conversion (improve checkout). Use the evidence. Return JSON only.",
    });
    const pct = (x) => Math.round(x * 1000) / 10;
    const facts = {
      salesGrowthPct: pct(v.net / v.previous - 1),
      basketChangePct: pct(v.net / v.orders / (v.previous / v.priorOrders) - 1),
      grossMarginPct: pct(v.profit / v.net),
      priorMarginPct: pct(v.previousProfit / v.previous),
      discountToNetPct: pct(v.discounts / v.net),
      outOfStockRiskPct: pct(
        v.products.filter((x) => x.buy).length / v.products.length,
      ),
      expiryCostToGrossProfitPct: pct(
        v.products.reduce((s, p) => s + p.risk, 0) / v.profit,
      ),
      repeatPct: pct(v.repeat),
      atRiskBuyers: data.audience[v.store].groups[1].size,
      onlineConversionPct: pct(v.channels[1].orders / v.channels[1].visits),
    };
    const eligible = choices.filter(
      (key) =>
        (key !== "stock" || facts.outOfStockRiskPct > 0) &&
        (key !== "expiry" || facts.expiryCostToGrossProfitPct > 0) &&
        (key !== "retention" || facts.atRiskBuyers > 0),
    );
    const primary =
      facts.salesGrowthPct < -20
        ? ["retention", "conversion", "basket"]
        : eligible;
    const grammar = await llama.createGrammarForJsonSchema({
      type: "object",
      properties: {
        priority: { enum: primary },
        experiment: { enum: eligible },
      },
    });
    const reply = await session.prompt(
      "Rolling 30 day store snapshot: " + JSON.stringify(facts),
      { grammar, temperature: 0, maxTokens: 64 },
    );
    const answer = JSON.parse(reply);
    if (
      !primary.includes(answer.priority) ||
      !eligible.includes(answer.experiment)
    )
      throw Error("Invalid plan");
    plans[v.store] = [...new Set([answer.priority, answer.experiment])];
  } finally {
    await context.dispose();
  }
}
await model.dispose();
if (Object.keys(plans).length) {
  data.advisor = { model: "Qwen2.5 1.5B Instruct", plans };
  await writeFile(path + ".tmp", JSON.stringify(data));
  await rename(path + ".tmp", path);
  console.log("Generated plans:", plans);
}
