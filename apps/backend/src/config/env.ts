import "dotenv/config";

export interface AppConfig {
  port: number;
  host: string;
  coingeckoApiKey: string;
  solanaRpcUrl: string;
  jupiterApiKey: string;
  firebaseServiceAccountJson: string;
  llmProvider: string;
  llmApiKey: string;
}

export const config: AppConfig = {
  port: Number(process.env.PORT ?? 8080),
  host: process.env.HOST ?? "0.0.0.0",
  coingeckoApiKey: process.env.COINGECKO_API_KEY ?? "",
  solanaRpcUrl: process.env.SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com",
  jupiterApiKey: process.env.JUPITER_API_KEY ?? "",
  firebaseServiceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? "",
  llmProvider: process.env.LLM_PROVIDER ?? "",
  llmApiKey: process.env.LLM_API_KEY ?? "",
};
