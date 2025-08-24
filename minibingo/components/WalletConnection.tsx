'use client'

import { useEffect, useState } from 'react'
import { useAccount, useConnect, useDisconnect, useEnsName } from 'wagmi'
import { farcasterMiniApp as miniAppConnector } from '@farcaster/miniapp-wagmi-connector'
// import { injected } from 'wagmi/connectors'
import { useFrame } from '@/components/farcaster-provider'
import { Button } from '@/app/components/DemoComponents'

export function WalletConnection() {
  const { isEthProviderAvailable } = useFrame()
  const { address, isConnected } = useAccount()
  const { connect } = useConnect()
  const { disconnect } = useDisconnect()
  const { data: ensName } = useEnsName({ address })
  
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Prevent hydration mismatch by not rendering until mounted
  if (!mounted) {
    return (
      <div className="text-sm text-[var(--app-foreground-muted)]">
        Loading...
      </div>
    )
  }

  if (isConnected) {
    return (
      <div className="flex items-center space-x-3 bg-white/10 backdrop-blur-md rounded-full px-4 py-2 border border-white/20">
        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
        <div className="text-sm font-medium text-white">
          {ensName || `${address?.slice(0, 6)}...${address?.slice(-4)}`}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => disconnect()}
          className="text-red-400 hover:text-red-300 text-xs px-2 py-1"
        >
          Disconnect
        </Button>
      </div>
    )
  }

  if (isEthProviderAvailable) {
    return (
      <Button
        variant="primary"
        size="sm"
        onClick={() => connect({ connector: miniAppConnector() })}
        className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-medium px-6 py-2 rounded-full shadow-lg"
      >
        🔗 Connect Wallet
      </Button>
    )
  }

  return (
    <div className="text-sm text-[var(--app-foreground-muted)]">
      Wallet available in Warpcast only
    </div>
  )
}