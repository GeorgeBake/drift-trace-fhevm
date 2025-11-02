"use client";

import { useEffect } from "react";
import { useWallet } from "./useWallet";
import {
  getWalletStorage,
  setWalletStorage,
  clearWalletStorage,
} from "./walletStorage";

/**
 * Hook for wallet persistence and silent reconnect
 * Handles localStorage persistence and silent reconnection on page load
 */
export function useWalletPersistence() {
  const { provider, chainId, accounts, isConnected, connect } = useWallet();

  // Persist wallet state to localStorage
  useEffect(() => {
    if (isConnected && provider && accounts && accounts.length > 0) {
      // Get provider info (rdns) - this should come from EIP-6963
      // For now, we'll try to get it from the provider if available
      const stored = getWalletStorage();
      
      setWalletStorage({
        connected: true,
        lastConnectorId: stored.lastConnectorId || "io.metamask", // fallback
        lastAccounts: accounts,
        lastChainId: chainId || null,
      });
    } else if (!isConnected && accounts?.length === 0) {
      // Disconnected, but don't clear storage immediately
      // Let the disconnect handler do it
    }
  }, [isConnected, provider, accounts, chainId]);

  // Silent reconnect on mount
  useEffect(() => {
    const stored = getWalletStorage();
    
    if (stored.connected && stored.lastConnectorId && stored.lastAccounts.length > 0) {
      // Silent reconnect logic is handled in useWallet hook
      // This effect just ensures we don't immediately try to reconnect
      // if we're already disconnected
      console.log("[useWalletPersistence] Attempting silent reconnect...");
    }
  }, []);

  return {
    isConnected,
    accounts,
    chainId,
    connect,
  };
}

/**
 * Clear all wallet persistence data
 */
export function useClearWalletPersistence() {
  return () => {
    clearWalletStorage();
  };
}




