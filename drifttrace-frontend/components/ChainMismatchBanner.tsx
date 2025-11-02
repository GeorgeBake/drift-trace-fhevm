"use client";

import { useWallet } from "@/hooks/wallet/useWallet";
import { ethers } from "ethers";

interface ChainMismatchBannerProps {
  expectedChainId: number;
}

export function ChainMismatchBanner({ expectedChainId }: ChainMismatchBannerProps) {
  const { provider, chainId } = useWallet();

  const handleSwitchChain = async () => {
    if (!provider) return;

    try {
      await provider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: `0x${expectedChainId.toString(16)}` }],
      });
    } catch (switchError: any) {
      if (switchError.code === 4902) {
        // Chain not added, try to add it
        console.log("Chain not found, attempting to add chain");
        // For now, just show error
        alert(`Please add chain ${expectedChainId} to your wallet`);
      } else {
        console.error("Failed to switch chain:", switchError);
      }
    }
  };

  const getChainName = (chainId?: number) => {
    switch (chainId) {
      case 11155111:
        return "Sepolia";
      case 31337:
        return "Hardhat (Local)";
      default:
        return chainId ? `Chain ${chainId}` : "Unknown";
    }
  };

  if (!chainId || chainId === expectedChainId) {
    return null;
  }

  return (
    <div className="bg-yellow-500/10 border border-yellow-500 text-yellow-700 dark:text-yellow-300 p-4 rounded-md mb-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-semibold">Wrong Network Detected</p>
          <p className="text-sm">
            Current: {getChainName(chainId)} | Expected: {getChainName(expectedChainId)}
          </p>
        </div>
        <button
          onClick={handleSwitchChain}
          className="px-4 py-2 bg-yellow-500 text-white rounded-md hover:opacity-90 transition"
        >
          Switch Network
        </button>
      </div>
    </div>
  );
}




