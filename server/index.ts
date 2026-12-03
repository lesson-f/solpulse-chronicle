import "dotenv/config";
import { createApp } from "./app.ts";
import { coinGeckoClient } from "./coingecko.ts";
import { getRedactedRpcUrl } from "./solanaRpc.ts";

const port = Number(process.env.PORT || 3001);
const app = createApp();
const cfg = coinGeckoClient.getConfig();

app.listen(port, () => {
  console.log(
    `[SolPulse Chronicle] API listening on http://localhost:${port} | CoinGecko Tier: ${cfg.tier.toUpperCase()} (${cfg.onchainBaseUrl}) | Solana RPC: ${getRedactedRpcUrl()}`
  );
});
