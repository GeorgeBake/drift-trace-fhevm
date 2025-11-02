"use client";

import { useWallet } from "@/hooks/wallet/useWallet";
import { ethers } from "ethers";
import { useCallback, useState } from "react";

export function WalletButton() {
  const { provider, accounts, chainId, isConnected, connect, disconnect } = useWallet();
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = useCallback(async () => {
    if (!provider) {
      return;
    }
    setIsConnecting(true);
    try {
      connect();
    } catch (error) {
      console.error("Failed to connect wallet:", error);
    } finally {
      setIsConnecting(false);
    }
  }, [provider, connect]);

  const handleDisconnect = useCallback(() => {
    disconnect();
  }, [disconnect]);

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getChainName = (chainId?: number) => {
    switch (chainId) {
      case 11155111:
        return "Sepolia";
      case 31337:
        return "Hardhat";
      default:
        return chainId ? `Chain ${chainId}` : "Unknown";
    }
  };

  if (!isConnected || !accounts || accounts.length === 0) {
    return (
      <button
        onClick={handleConnect}
        disabled={!provider || isConnecting}
        className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition disabled:opacity-50"
      >
        {isConnecting ? "Connecting..." : "Connect Wallet"}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <div className="hidden sm:flex flex-col items-end">
        <span className="text-sm font-medium">{formatAddress(accounts[0])}</span>
        <span className="text-xs text-muted-foreground">{getChainName(chainId)}</span>
      </div>
      <button
        onClick={handleDisconnect}
        className="px-4 py-2 border border-border rounded-md hover:bg-accent transition"
      >
        Disconnect
      </button>
    </div>
  );
}




