"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";
import { FHECommuteTrackerAddresses } from "@/abi/FHECommuteTrackerAddresses";
import { FHECommuteTrackerABI } from "@/abi/FHECommuteTrackerABI";

type ClearValueType = {
  handle: string;
  clear?: string | bigint | boolean | number;
};

type FHECommuteTrackerInfoType = {
  abi: ethers.InterfaceAbi;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

function getFHECommuteTrackerByChainId(
  chainId: number | undefined
): FHECommuteTrackerInfoType {
  if (!chainId) {
    return { abi: FHECommuteTrackerABI.abi };
  }

  const entry =
    FHECommuteTrackerAddresses[chainId.toString() as keyof typeof FHECommuteTrackerAddresses];

  if (!entry || entry.address === ethers.ZeroAddress) {
    return { abi: FHECommuteTrackerABI.abi, chainId };
  }

  return {
    address: entry.address as `0x${string}` | undefined,
    chainId: entry.chainId ?? chainId,
    chainName: entry.chainName,
    abi: FHECommuteTrackerABI.abi,
  };
}

export interface UseCommuteState {
  contractAddress: `0x${string}` | undefined;
  totalCommutes: bigint | undefined;
  averageDuration: ClearValueType | undefined;
  modeDistribution: ClearValueType[] | undefined;
  peakHoursDistribution: ClearValueType[] | undefined;
  delayStatistics: ClearValueType | undefined;
  isSubmitting: boolean;
  isRefreshing: boolean;
  isDecrypting: boolean;
  message: string;
  canSubmit: boolean;
  canRefresh: boolean;
  submitCommute: (mode: number, duration: number, timeSlot: number, delay: number) => Promise<void>;
  refreshStats: () => void;
  decryptStats: () => Promise<void>;
  isDeployed: boolean | undefined;
}

export const useCommute = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  ethersBrowserProvider?: ethers.BrowserProvider | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<
    (ethersSigner: ethers.JsonRpcSigner | undefined) => boolean
  >;
  autoRefresh?: boolean;
}): UseCommuteState => {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    ethersBrowserProvider,
    sameChain,
    sameSigner,
    autoRefresh = true,
  } = parameters;

  const [totalCommutes, setTotalCommutes] = useState<bigint | undefined>(undefined);
  const [averageDuration, setAverageDuration] = useState<ClearValueType | undefined>(undefined);
  const [modeDistribution, setModeDistribution] = useState<ClearValueType[] | undefined>(undefined);
  const [peakHoursDistribution, setPeakHoursDistribution] = useState<ClearValueType[] | undefined>(undefined);
  const [delayStatistics, setDelayStatistics] = useState<ClearValueType | undefined>(undefined);
  
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");

  const averageDurationHandleRef = useRef<string | undefined>(undefined);
  const modeDistributionHandlesRef = useRef<string[] | undefined>(undefined);
  const peakHoursDistributionHandlesRef = useRef<string[] | undefined>(undefined);
  const delayStatisticsHandleRef = useRef<string | undefined>(undefined);
  
  const isRefreshingRef = useRef<boolean>(false);
  const isSubmittingRef = useRef<boolean>(false);
  const isDecryptingRef = useRef<boolean>(false);

  const commuteTrackerRef = useRef<FHECommuteTrackerInfoType | undefined>(undefined);

  const commuteTracker = useMemo(() => {
    const c = getFHECommuteTrackerByChainId(chainId);
    commuteTrackerRef.current = c;

    if (!c.address && chainId !== undefined) {
      setMessage(`FHECommuteTracker deployment not found for chainId=${chainId}.`);
    } else if (chainId === undefined) {
      setMessage(`Please connect your wallet to view statistics.`);
    } else {
      // Clear message if we have a valid address
      setMessage("");
    }

    return c;
  }, [chainId]);

  const isDeployed = useMemo(() => {
    if (!commuteTracker) {
      return undefined;
    }
    return Boolean(commuteTracker.address && commuteTracker.address !== ethers.ZeroAddress);
  }, [commuteTracker]);

  const canSubmit = useMemo(() => {
    return Boolean(
      commuteTracker.address &&
      instance &&
      ethersSigner &&
      !isRefreshing &&
      !isSubmitting
    );
  }, [commuteTracker.address, instance, ethersSigner, isRefreshing, isSubmitting]);

  const canRefresh = useMemo(() => {
    // Any runner (signer, BrowserProvider, or readonlyProvider) can be used for refresh
    const hasRunner = ethersSigner || ethersBrowserProvider || ethersReadonlyProvider;
    return Boolean(commuteTracker.address && hasRunner && !isRefreshing);
  }, [commuteTracker.address, ethersSigner, ethersBrowserProvider, ethersReadonlyProvider, isRefreshing]);

  const refreshStats = useCallback(() => {
    if (isRefreshingRef.current) {
      return;
    }

    if (
      !commuteTrackerRef.current ||
      !commuteTrackerRef.current?.chainId ||
      !commuteTrackerRef.current?.address
    ) {
      setTotalCommutes(undefined);
      return;
    }

    isRefreshingRef.current = true;
    setIsRefreshing(true);

    const thisChainId = commuteTrackerRef.current.chainId;
    const thisContractAddress = commuteTrackerRef.current.address;

    // Use readonlyProvider for read operations to avoid transaction requests
    // Prefer readonlyProvider as it's specifically for read operations
    if (!ethersReadonlyProvider) {
      setTotalCommutes(undefined);
      isRefreshingRef.current = false;
      setIsRefreshing(false);
      return;
    }

    const contract = new ethers.Contract(
      thisContractAddress,
      commuteTrackerRef.current.abi,
      ethersReadonlyProvider
    );

    // First, get totalCommutes to check if there's any data
    contract
      .getTotalCommutes()
      .then(async (total: bigint) => {
        if (
          !sameChain.current(thisChainId) ||
          thisContractAddress !== commuteTrackerRef.current?.address
        ) {
          return;
        }

        setTotalCommutes(total);

        // If no commutes, set defaults and return early
        if (total === BigInt(0)) {
          setModeDistribution(undefined);
          setPeakHoursDistribution(undefined);
          setAverageDuration(undefined);
          setDelayStatistics(undefined);
          setMessage("");
          isRefreshingRef.current = false;
          setIsRefreshing(false);
          return;
        }

        // Now fetch the other statistics since we have data
        // Use staticCall for read-only operations (no authorization required)
        return Promise.all([
          contract.getFunction("getAverageCommuteDuration").staticCall().catch(() => {
            // Silently handle errors - may revert if no data yet
            return ethers.ZeroHash;
          }),
          contract.getFunction("getModeDistribution").staticCall().catch(() => {
            // Silently handle errors - may revert if no data yet
            return Array(8).fill(ethers.ZeroHash);
          }),
          contract.getFunction("getPeakHoursDistribution").staticCall().catch(() => {
            // Silently handle errors - may revert if no data yet
            return Array(24).fill(ethers.ZeroHash);
          }),
          contract.getFunction("getDelayStatistics").staticCall().catch(() => {
            // Silently handle errors - may revert if no data yet
            return ethers.ZeroHash;
          }),
        ])
          .then(([avgDuration, modeDist, peakHours, delay]) => {
            if (
              sameChain.current(thisChainId) &&
              thisContractAddress === commuteTrackerRef.current?.address
            ) {
              // Store handles in refs for decryption
              averageDurationHandleRef.current = avgDuration;
              modeDistributionHandlesRef.current = modeDist;
              peakHoursDistributionHandlesRef.current = peakHours;
              delayStatisticsHandleRef.current = delay;
              
              // Convert handles to state arrays (with encrypted handles, not yet decrypted)
              // This allows UI to show that data exists even before decryption
              // Keep all elements including zeros to maintain array length
              if (Array.isArray(modeDist) && modeDist.length === 8) {
                setModeDistribution(
                  modeDist.map((handle: string) => ({
                    handle: handle || ethers.ZeroHash,
                    // clear will be set after decryption
                  }))
                );
              } else {
                setModeDistribution(undefined);
              }
              
              if (Array.isArray(peakHours) && peakHours.length === 24) {
                setPeakHoursDistribution(
                  peakHours.map((handle: string) => ({
                    handle: handle || ethers.ZeroHash,
                    // clear will be set after decryption
                  }))
                );
              } else {
                setPeakHoursDistribution(undefined);
              }
              
              // Clear previous decrypted values since we got new handles
              setAverageDuration(undefined);
              setDelayStatistics(undefined);
            }

            isRefreshingRef.current = false;
            setIsRefreshing(false);
            setMessage(""); // Clear any previous error messages on success
          })
          .catch((e) => {
            // If fetching stats fails, we still have totalCommutes, so just log and continue
            if (sameChain.current(thisChainId) && thisContractAddress === commuteTrackerRef.current?.address) {
              setMessage(""); // Clear error messages for now
            }
            isRefreshingRef.current = false;
            setIsRefreshing(false);
          });
      })
      .catch((e) => {
        console.error("[refreshStats] Failed to get totalCommutes:", e);
        const errorMessage = e instanceof Error ? e.message : String(e);
        setMessage("Failed to fetch stats: " + errorMessage);
        isRefreshingRef.current = false;
        setIsRefreshing(false);
      });
  }, [ethersReadonlyProvider, sameChain]);

  useEffect(() => {
    if (autoRefresh && ethersReadonlyProvider && commuteTrackerRef.current?.address) {
      refreshStats();
    }
  }, [autoRefresh, ethersReadonlyProvider, refreshStats]);

  const submitCommute = useCallback(
    async (mode: number, duration: number, timeSlot: number, delay: number) => {
      if (isRefreshingRef.current || isSubmittingRef.current) {
        return;
      }

      if (!commuteTracker.address || !instance || !ethersSigner) {
        setMessage("Cannot submit: missing contract, instance, or signer");
        return;
      }

      const thisChainId = chainId;
      const thisContractAddress = commuteTracker.address;
      const thisEthersSigner = ethersSigner;
      const contract = new ethers.Contract(
        thisContractAddress,
        commuteTracker.abi,
        thisEthersSigner
      );

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      setMessage("Encrypting commute data...");

      const run = async () => {
        const isStale = () =>
          thisContractAddress !== commuteTrackerRef.current?.address ||
          !sameChain.current(thisChainId) ||
          !sameSigner.current(thisEthersSigner);

        try {
          await new Promise((resolve) => setTimeout(resolve, 100));

          const input = instance.createEncryptedInput(
            thisContractAddress,
            thisEthersSigner.address
          );
          input.add8(mode);
          input.add16(duration);
          input.add8(timeSlot);
          input.add8(delay);

          const enc = await input.encrypt();

          if (isStale()) {
            setMessage("Submission cancelled: state changed");
            return;
          }

          setMessage("Submitting transaction...");

          const tx = await contract.submitCommute(
            enc.handles[0],
            enc.handles[1],
            enc.handles[2],
            enc.handles[3],
            enc.inputProof
          );

          setMessage(`Waiting for transaction: ${tx.hash}...`);

          const receipt = await tx.wait();

          setMessage(`Transaction confirmed! Status: ${receipt?.status}`);

          if (isStale()) {
            setMessage("Submission ignored: state changed");
            return;
          }

          refreshStats();
        } catch (e) {
          setMessage(`Submission failed: ${e instanceof Error ? e.message : String(e)}`);
        } finally {
          isSubmittingRef.current = false;
          setIsSubmitting(false);
        }
      };

      run();
    },
    [
      ethersSigner,
      commuteTracker.address,
      commuteTracker.abi,
      instance,
      chainId,
      refreshStats,
      sameChain,
      sameSigner,
    ]
  );

  const decryptStats = useCallback(async () => {
    if (isRefreshingRef.current || isDecryptingRef.current) {
      return;
    }

    if (!commuteTracker.address || !instance || !ethersSigner) {
      return;
    }

    const thisChainId = chainId;
    const thisContractAddress = commuteTracker.address;
    const thisEthersSigner = ethersSigner;

    isDecryptingRef.current = true;
    setIsDecrypting(true);
    setMessage("Creating new decryption signature (requires signature)...");

    const run = async () => {
      const isStale = () =>
        thisContractAddress !== commuteTrackerRef.current?.address ||
        !sameChain.current(thisChainId) ||
        !sameSigner.current(thisEthersSigner);

      try {
        // Check if we have handles from refreshStats
        if (
          !averageDurationHandleRef.current &&
          !modeDistributionHandlesRef.current &&
          !peakHoursDistributionHandlesRef.current &&
          !delayStatisticsHandleRef.current
        ) {
          setMessage("No encrypted data available. Please refresh stats first.");
          return;
        }

        // Always create a new signature for each decryption (don't use cache)
        setMessage("Creating decryption signature (requires signature)...");
        const { publicKey, privateKey } = instance.generateKeypair();
        const sig = await FhevmDecryptionSignature.new(
          instance,
          [commuteTracker.address as `0x${string}`],
          publicKey,
          privateKey,
          ethersSigner
        );

        if (!sig) {
          setMessage("Unable to build FHEVM decryption signature");
          return;
        }

        if (isStale()) {
          setMessage("Ignore decryption: state changed");
          return;
        }

        setMessage("Decrypting statistics...");

        // Build handles array, ensuring all handles are strings
        const handles: { handle: string; contractAddress: `0x${string}` }[] = [];
        
        // Helper function to ensure handle is a string
        const ensureStringHandle = (handle: any): string | null => {
          if (!handle) return null;
          // Convert to string if needed
          let handleStr: string;
          if (typeof handle === "string") {
            handleStr = handle;
          } else if (typeof handle === "bigint") {
            handleStr = "0x" + handle.toString(16).padStart(64, "0");
          } else if (handle instanceof Uint8Array) {
            handleStr = ethers.hexlify(handle);
          } else {
            handleStr = String(handle);
          }
          // Ensure it's a valid hex string
          if (!ethers.isHexString(handleStr)) {
            console.warn("Invalid handle format:", handle, typeof handle);
            return null;
          }
          if (handleStr === ethers.ZeroHash) return null;
          return handleStr;
        };

        const avgDurationHandle = ensureStringHandle(averageDurationHandleRef.current);
        if (avgDurationHandle) {
          handles.push({
            handle: avgDurationHandle,
            contractAddress: thisContractAddress,
          });
        }

        if (modeDistributionHandlesRef.current && Array.isArray(modeDistributionHandlesRef.current)) {
          modeDistributionHandlesRef.current.forEach((handle) => {
            const handleStr = ensureStringHandle(handle);
            if (handleStr) {
              handles.push({
                handle: handleStr,
                contractAddress: thisContractAddress,
              });
            }
          });
        }

        if (peakHoursDistributionHandlesRef.current && Array.isArray(peakHoursDistributionHandlesRef.current)) {
          peakHoursDistributionHandlesRef.current.forEach((handle) => {
            const handleStr = ensureStringHandle(handle);
            if (handleStr) {
              handles.push({
                handle: handleStr,
                contractAddress: thisContractAddress,
              });
            }
          });
        }

        const delayHandle = ensureStringHandle(delayStatisticsHandleRef.current);
        if (delayHandle) {
          handles.push({
            handle: delayHandle,
            contractAddress: thisContractAddress,
          });
        }

        if (handles.length === 0) {
          setMessage("No encrypted data to decrypt");
          return;
        }

        console.log("[decryptStats] Attempting to decrypt", handles.length, "handles:", handles.map(h => h.handle));
        
        // Try to decrypt - if authorization fails, we'll catch the error
        let decryptedResults: Record<string, string | bigint | boolean | number>;
        try {
          decryptedResults = await instance.userDecrypt(
            handles,
            sig.privateKey,
            sig.publicKey,
            sig.signature,
            sig.contractAddresses,
            sig.userAddress,
            sig.startTimestamp,
            sig.durationDays
          );
          console.log("[decryptStats] Decryption completed, results:", decryptedResults);
        } catch (decryptError: any) {
          // Check if it's an authorization error
          const errorMsg = decryptError instanceof Error ? decryptError.message : String(decryptError);
          if (errorMsg.includes("not authorized") || errorMsg.includes("authorized")) {
            // Authorization failed - need to trigger authorization first
            setMessage("Authorization required. Authorizing handles (requires signatures)...");
            
            // Trigger authorization by calling the get functions
            const authContract = new ethers.Contract(
              thisContractAddress,
              commuteTrackerRef.current!.abi,
              thisEthersSigner
            );

            // Call these functions to trigger authorization
            await Promise.all([
              authContract.getAverageCommuteDuration(),
              authContract.getModeDistribution(),
              authContract.getPeakHoursDistribution(),
              authContract.getDelayStatistics(),
            ]);

            // Wait a moment for authorization to be processed
            await new Promise((resolve) => setTimeout(resolve, 1000));

            // Retry decryption
            setMessage("Retrying decryption...");
            decryptedResults = await instance.userDecrypt(
              handles,
              sig.privateKey,
              sig.publicKey,
              sig.signature,
              sig.contractAddresses,
              sig.userAddress,
              sig.startTimestamp,
              sig.durationDays
            );
            console.log("[decryptStats] Decryption completed after authorization, results:", decryptedResults);
          } else {
            // Other error, rethrow
            throw decryptError;
          }
        }

        if (isStale()) {
          setMessage("Ignore decryption: state changed");
          return;
        }

        // Update state with decrypted values
        // decryptedResults is a map where keys are handle strings
        if (avgDurationHandle) {
          const decrypted = decryptedResults[avgDurationHandle];
          if (decrypted !== undefined) {
            setAverageDuration({
              handle: avgDurationHandle,
              clear: decrypted,
            });
          }
        }

        if (modeDistributionHandlesRef.current && Array.isArray(modeDistributionHandlesRef.current)) {
          const decrypted: ClearValueType[] = modeDistributionHandlesRef.current
            .map((handle) => {
              const handleStr = ensureStringHandle(handle);
              if (!handleStr) return null;
              const clearValue = decryptedResults[handleStr];
              return clearValue !== undefined ? {
                handle: handleStr,
                clear: clearValue,
              } : null;
            })
            .filter((item) => item !== null) as ClearValueType[];
          if (decrypted.length > 0) {
            setModeDistribution(decrypted);
          }
        }

        if (peakHoursDistributionHandlesRef.current && Array.isArray(peakHoursDistributionHandlesRef.current)) {
          const decrypted: ClearValueType[] = peakHoursDistributionHandlesRef.current
            .map((handle) => {
              const handleStr = ensureStringHandle(handle);
              if (!handleStr) return null;
              const clearValue = decryptedResults[handleStr];
              return clearValue !== undefined ? {
                handle: handleStr,
                clear: clearValue,
              } : null;
            })
            .filter((item) => item !== null) as ClearValueType[];
          if (decrypted.length > 0) {
            setPeakHoursDistribution(decrypted);
          }
        }

        if (delayHandle) {
          const decrypted = decryptedResults[delayHandle];
          if (decrypted !== undefined) {
            setDelayStatistics({
              handle: delayHandle,
              clear: decrypted,
            });
          }
        }

        setMessage("Decryption completed!");
      } catch (e) {
        setMessage(`Decryption failed: ${e instanceof Error ? e.message : String(e)}`);
      } finally {
        isDecryptingRef.current = false;
        setIsDecrypting(false);
      }
    };

    run();
  }, [
    fhevmDecryptionSignatureStorage,
    ethersSigner,
    commuteTracker.address,
    instance,
    chainId,
    sameChain,
    sameSigner,
  ]);

  return {
    contractAddress: commuteTracker.address,
    totalCommutes,
    averageDuration,
    modeDistribution,
    peakHoursDistribution,
    delayStatistics,
    isSubmitting,
    isRefreshing,
    isDecrypting,
    message,
    canSubmit,
    canRefresh,
    submitCommute,
    refreshStats,
    decryptStats,
    isDeployed,
  };
};

