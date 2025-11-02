"use client";

import { useWalletEthersSigner } from "@/hooks/wallet/useWalletEthersSigner";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useCommute } from "@/hooks/useCommute";
import { useState } from "react";
import { ChainMismatchBanner } from "@/components/ChainMismatchBanner";
import Link from "next/link";

const EXPECTED_CHAIN_ID = 31337; // For dev:mock mode, use 11155111 for Sepolia

export default function Submit() {
  const { storage: fhevmDecryptionSignatureStorage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    accounts,
    isConnected,
    connect,
    ethersSigner,
    ethersReadonlyProvider,
    ethersBrowserProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useWalletEthersSigner();

  const {
    instance: fhevmInstance,
    status: fhevmStatus,
    error: fhevmError,
  } = useFhevm({
    provider,
    chainId,
    initialMockChains,
    enabled: isConnected,
  });

  const commute = useCommute({
    instance: fhevmInstance,
    fhevmDecryptionSignatureStorage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    ethersBrowserProvider,
    sameChain,
    sameSigner,
    autoRefresh: false, // Disable auto-refresh on submit page
  });

  if (!isConnected) {
    return (
      <main className="min-h-screen container mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-8">Submit Your Commute</h1>
        <div className="max-w-2xl mx-auto bg-card p-8 rounded-lg border border-border text-center">
          <p className="text-muted-foreground mb-6">
            Please connect your wallet to submit encrypted commute data.
          </p>
          <button
            onClick={connect}
            className="px-6 py-3 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition"
          >
            Connect Wallet
          </button>
        </div>
      </main>
    );
  }

  if (commute.isDeployed === false) {
    return (
      <main className="min-h-screen container mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold mb-8">Submit Your Commute</h1>
        <div className="max-w-2xl mx-auto bg-card p-8 rounded-lg border border-border">
          <p className="text-muted-foreground mb-4">
            FHECommuteTracker contract is not deployed on this network.
          </p>
          <p className="text-sm text-muted-foreground">
            Please deploy the contract first or switch to a network where it is deployed.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen container mx-auto px-4 py-12">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">Submit Your Commute</h1>
        
        <ChainMismatchBanner expectedChainId={EXPECTED_CHAIN_ID} />

        {fhevmStatus === "loading" && (
          <div className="bg-blue-500/10 border border-blue-500 text-blue-700 dark:text-blue-300 p-4 rounded-md mb-4">
            Initializing FHEVM...
          </div>
        )}

        {fhevmError && (
          <div className="bg-destructive/10 border border-destructive text-destructive p-4 rounded-md mb-4">
            FHEVM Error: {fhevmError.message}
          </div>
        )}

        <div className="bg-card p-6 rounded-lg border border-border">
          {fhevmInstance && fhevmStatus === "ready" ? (
            <CommuteFormWrapper
              instance={fhevmInstance}
              storage={fhevmDecryptionSignatureStorage}
              provider={provider}
              chainId={chainId}
              ethersSigner={ethersSigner}
              ethersReadonlyProvider={ethersReadonlyProvider}
              ethersBrowserProvider={ethersBrowserProvider}
              sameChain={sameChain}
              sameSigner={sameSigner}
            />
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                {fhevmStatus === "loading" ? "Initializing FHEVM..." : "FHEVM not ready"}
              </p>
            </div>
          )}
        </div>

        <div className="mt-6">
          <Link
            href="/dashboard"
            className="text-primary hover:underline"
          >
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}

function CommuteFormWrapper({
  instance,
  storage,
  provider,
  chainId,
  ethersSigner,
  ethersReadonlyProvider,
  ethersBrowserProvider,
  sameChain,
  sameSigner,
}: {
  instance: any;
  storage: any;
  provider: any;
  chainId: number | undefined;
  ethersSigner: any;
  ethersReadonlyProvider: any;
  ethersBrowserProvider: any;
  sameChain: any;
  sameSigner: any;
}) {
  const commute = useCommute({
    instance,
    fhevmDecryptionSignatureStorage: storage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    ethersBrowserProvider,
    sameChain,
    sameSigner,
    autoRefresh: false, // Disable auto-refresh on submit page
  });

  return <CommuteFormWithHook commute={commute} />;
}

function CommuteFormWithHook({ commute }: { commute: ReturnType<typeof useCommute> }) {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split("T")[0],
    mode: 0,
    duration: 30,
    timeSlot: 8,
    hasDelay: false,
    delayDuration: 0,
  });

  const TRANSPORTATION_MODES = [
    "Metro/Subway",
    "Bus",
    "Bicycle",
    "Walking",
    "Driving (solo)",
    "Carpool",
    "Motorcycle",
    "Other",
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const selectedDate = new Date(formData.date);
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    if (selectedDate > today) {
      alert("Cannot select a future date");
      return;
    }

    await commute.submitCommute(
      formData.mode,
      formData.duration,
      formData.timeSlot,
      formData.hasDelay ? formData.delayDuration : 0
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-medium mb-2">Commute Date</label>
        <input
          type="date"
          value={formData.date}
          max={new Date().toISOString().split("T")[0]}
          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
          className="w-full px-4 py-2 border border-border rounded-md bg-background"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Transportation Mode</label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {TRANSPORTATION_MODES.map((mode, index) => (
            <label
              key={index}
              className={`flex items-center p-3 border rounded-md cursor-pointer transition ${
                formData.mode === index
                  ? "border-primary bg-primary/10"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <input
                type="radio"
                name="mode"
                value={index}
                checked={formData.mode === index}
                onChange={() => setFormData({ ...formData, mode: index })}
                className="mr-2"
              />
              <span className="text-sm">{mode}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Duration (minutes)</label>
        <input
          type="number"
          min="1"
          max="300"
          value={formData.duration}
          onChange={(e) =>
            setFormData({ ...formData, duration: parseInt(e.target.value) || 0 })
          }
          className="w-full px-4 py-2 border border-border rounded-md bg-background"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Departure Time (Hour)</label>
        <select
          value={formData.timeSlot}
          onChange={(e) =>
            setFormData({ ...formData, timeSlot: parseInt(e.target.value) })
          }
          className="w-full px-4 py-2 border border-border rounded-md bg-background"
          required
        >
          {Array.from({ length: 24 }, (_, i) => (
            <option key={i} value={i}>
              {String(i).padStart(2, "0")}:00
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={formData.hasDelay}
            onChange={(e) =>
              setFormData({ ...formData, hasDelay: e.target.checked })
            }
          />
          <span className="text-sm font-medium">Was your commute delayed?</span>
        </label>
        {formData.hasDelay && (
          <div className="mt-2">
            <label className="block text-sm font-medium mb-2">
              Delay Duration (minutes)
            </label>
            <input
              type="number"
              min="1"
              max="120"
              value={formData.delayDuration}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  delayDuration: parseInt(e.target.value) || 0,
                })
              }
              className="w-full px-4 py-2 border border-border rounded-md bg-background"
            />
          </div>
        )}
      </div>

      {commute.message && (
        <div
          className={`p-3 rounded-md text-sm ${
            commute.message.includes("failed") || commute.message.includes("error")
              ? "bg-destructive/10 text-destructive"
              : "bg-primary/10 text-primary"
          }`}
        >
          {commute.message}
        </div>
      )}

      <button
        type="submit"
        disabled={commute.isSubmitting || !commute.canSubmit}
        className="w-full px-6 py-3 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition disabled:opacity-50"
      >
        {commute.isSubmitting ? "Encrypting & Submitting..." : "Encrypt & Submit"}
      </button>
    </form>
  );
}
