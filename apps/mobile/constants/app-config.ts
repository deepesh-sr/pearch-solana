import { createSolanaMainnet } from '@wallet-ui/react-native-kit'

export class AppConfig {
  static identity = { name: 'Pearch', uri: 'https://pearch.app' }
  /**
   * Mainnet only for now. No API key lives here — the backend proxies all data.
   * Public RPC is rate-limited but fine for connect/sign during the hackathon.
   */
  static cluster = createSolanaMainnet({ url: 'https://api.mainnet-beta.solana.com' })
}
