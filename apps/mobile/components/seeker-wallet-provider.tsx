import { MobileWalletProvider, useMobileWallet, type SolanaCluster } from '@wallet-ui/react-native-kit'
import type { PropsWithChildren } from 'react'

export type SeekerWalletAccount = NonNullable<ReturnType<typeof useMobileWallet>['account']>

export interface AppIdentity {
  name: string
  uri: string
}

/**
 * Generic Mobile Wallet Adapter provider (works with Solflare, Phantom, Seed Vault, etc.).
 * Seeker Connect can be layered on later; MWA satisfies the hackathon signing requirement.
 */
export function SeekerWalletProvider({
  children,
  cluster,
  identity,
}: PropsWithChildren<{ cluster: SolanaCluster; identity: AppIdentity }>) {
  return (
    <MobileWalletProvider cluster={cluster} identity={{ name: identity.name, uri: identity.uri }}>
      {children}
    </MobileWalletProvider>
  )
}

export function useSeekerWallet() {
  return useMobileWallet()
}
