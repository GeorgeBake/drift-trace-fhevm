"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Eip1193Provider, ethers } from "ethers";
import { useEip6963 } from "./useEip6963";
import {
  getWalletStorage,
  setWalletStorage,
  clearWalletStorage,
} from "./walletStorage";

interface ProviderConnectInfo {
  readonly chainId: string;
}

interface ProviderRpcError extends Error {
  message: string;
  code: number;
  data?: unknown;
}

type ConnectListenerFn = (connectInfo: ProviderConnectInfo) => void;
type DisconnectListenerFn = (error: ProviderRpcError) => void;
type ChainChangedListenerFn = (chainId: string) => void;
type AccountsChangedListenerFn = (accounts: string[]) => void;

type Eip1193EventMap = {
  connect: ConnectListenerFn;
  chainChanged: ChainChangedListenerFn;
  accountsChanged: AccountsChangedListenerFn;
  disconnect: DisconnectListenerFn;
};

type Eip1193EventFn = <E extends keyof Eip1193EventMap>(
  event: E,
  fn: Eip1193EventMap[E]
) => void;

interface Eip1193ProviderWithEvent extends ethers.Eip1193Provider {
  on?: Eip1193EventFn;
  off?: Eip1193EventFn;
  addListener?: Eip1193EventFn;
  removeListener?: Eip1193EventFn;
}

export interface UseWalletState {
  provider: Eip1193Provider | undefined;
  chainId: number | undefined;
  accounts: string[] | undefined;
  isConnected: boolean;
  error: Error | undefined;
  connect: () => void;
  disconnect: () => void;
}

function useWalletInternal(): UseWalletState {
  const { error: eip6963Error, providers } = useEip6963();
  const [_currentProvider, _setCurrentProvider] = useState<
    Eip1193ProviderWithEvent | undefined
  >(undefined);
  const [chainId, _setChainId] = useState<number | undefined>(undefined);
  const [accounts, _setAccounts] = useState<string[] | undefined>(undefined);

  const connectListenerRef = useRef<ConnectListenerFn | undefined>(undefined);
  const disconnectListenerRef = useRef<DisconnectListenerFn | undefined>(
    undefined
  );
  const chainChangedListenerRef = useRef<ChainChangedListenerFn | undefined>(
    undefined
  );
  const accountsChangedListenerRef = useRef<
    AccountsChangedListenerFn | undefined
  >(undefined);

  const walletProviderRef = useRef<Eip1193ProviderWithEvent | undefined>(
    undefined
  );

  const hasProvider = Boolean(_currentProvider);
  const hasAccounts = (accounts?.length ?? 0) > 0;
  const hasChain = typeof chainId === "number";

  const isConnected = hasProvider && hasAccounts && hasChain;

  // Silent reconnect using eth_accounts
  useEffect(() => {
    const stored = getWalletStorage();
    if (!stored.connected || !stored.lastConnectorId || !stored.lastAccounts.length) {
      return;
    }

    // Find provider by lastConnectorId
    const providerDetail = providers.find(
      (p) => p.info.rdns === stored.lastConnectorId
    );

    if (!providerDetail) {
      return;
    }

    const provider = providerDetail.provider as Eip1193ProviderWithEvent;

    // Silent reconnect - use eth_accounts, not eth_requestAccounts
    provider
      .request({ method: "eth_accounts" })
      .then((accountsArray) => {
        if (
          Array.isArray(accountsArray) &&
          accountsArray.length > 0 &&
          accountsArray.every((acc) => stored.lastAccounts.includes(acc))
        ) {
          // Accounts match, restore state
          _setCurrentProvider(provider);
          walletProviderRef.current = provider;

          // Get chainId
          provider
            .request({ method: "eth_chainId" })
            .then((chainIdHex) => {
              const chainId = Number.parseInt(chainIdHex as string, 16);
              _setChainId(chainId);
              _setAccounts(accountsArray);
            })
            .catch(() => {
              // Failed to get chainId, still restore accounts
              _setAccounts(accountsArray);
            });
        }
      })
      .catch(() => {
        // Silent reconnect failed, clear storage
        clearWalletStorage();
      });
  }, [providers]);

  const connect = useCallback(() => {
    if (!_currentProvider) {
      return;
    }

    if (accounts && accounts.length > 0) {
      return;
    }

    // Prompt connection
    _currentProvider.request({ method: "eth_requestAccounts" });
  }, [_currentProvider, accounts]);

  const disconnect = useCallback(() => {
    clearWalletStorage();
    _setCurrentProvider(undefined);
    _setChainId(undefined);
    _setAccounts(undefined);
    walletProviderRef.current = undefined;
  }, []);

  useEffect(() => {
    // Find provider from EIP-6963 providers
    // Try to use stored lastConnectorId, otherwise use first available
    const stored = getWalletStorage();
    let next: Eip1193ProviderWithEvent | undefined = undefined;

    if (stored.lastConnectorId) {
      const providerDetail = providers.find(
        (p) => p.info.rdns === stored.lastConnectorId
      );
      if (providerDetail) {
        next = providerDetail.provider as Eip1193ProviderWithEvent;
      }
    }

    if (!next && providers.length > 0) {
      next = providers[0].provider as Eip1193ProviderWithEvent;
    }

    const prev = walletProviderRef.current;
    if (prev === next) {
      return;
    }

    // Cleanup previous listeners
    if (prev) {
      if (connectListenerRef.current) {
        prev.off?.("connect", connectListenerRef.current);
        prev.removeListener?.("connect", connectListenerRef.current);
        connectListenerRef.current = undefined;
      }

      if (disconnectListenerRef.current) {
        prev.off?.("disconnect", disconnectListenerRef.current);
        prev.removeListener?.("disconnect", disconnectListenerRef.current);
        disconnectListenerRef.current = undefined;
      }

      if (chainChangedListenerRef.current) {
        prev.off?.("chainChanged", chainChangedListenerRef.current);
        prev.removeListener?.("chainChanged", chainChangedListenerRef.current);
        chainChangedListenerRef.current = undefined;
      }

      if (accountsChangedListenerRef.current) {
        prev.off?.("accountsChanged", accountsChangedListenerRef.current);
        prev.removeListener?.(
          "accountsChanged",
          accountsChangedListenerRef.current
        );
        accountsChangedListenerRef.current = undefined;
      }
    }

    _setCurrentProvider(undefined);
    _setChainId(undefined);
    _setAccounts(undefined);

    walletProviderRef.current = next;

    let nextConnectListener: ConnectListenerFn | undefined = undefined;
    let nextDisconnectListener: DisconnectListenerFn | undefined = undefined;
    let nextChainChangedListener: ChainChangedListenerFn | undefined =
      undefined;
    let nextAccountsChangedListener: AccountsChangedListenerFn | undefined =
      undefined;

    connectListenerRef.current = undefined;
    disconnectListenerRef.current = undefined;
    chainChangedListenerRef.current = undefined;
    accountsChangedListenerRef.current = undefined;

    if (next) {
      // Connect listener
      nextConnectListener = (connectInfo: ProviderConnectInfo) => {
        if (next !== walletProviderRef.current) {
          return;
        }
        console.log(
          `[useWallet] on('connect') chainId=${connectInfo.chainId}`
        );
        _setCurrentProvider(next);
        _setChainId(Number.parseInt(connectInfo.chainId, 16));
      };
      connectListenerRef.current = nextConnectListener;

      // Disconnect listener
      nextDisconnectListener = (error: ProviderRpcError) => {
        if (next !== walletProviderRef.current) {
          return;
        }
        console.log(`[useWallet] on('disconnect') error code=${error.code}`);
        clearWalletStorage();
        disconnect();
      };
      disconnectListenerRef.current = nextDisconnectListener;

      // ChainChanged listener
      nextChainChangedListener = (chainId: string) => {
        if (next !== walletProviderRef.current) {
          return;
        }
        console.log(`[useWallet] on('chainChanged') chainId=${chainId}`);
        const chainIdNum = Number.parseInt(chainId, 16);
        _setCurrentProvider(next);
        _setChainId(chainIdNum);
        setWalletStorage({ lastChainId: chainIdNum });
      };
      chainChangedListenerRef.current = nextChainChangedListener;

      // AccountsChanged listener
      nextAccountsChangedListener = (accounts: string[]) => {
        if (next !== walletProviderRef.current) {
          return;
        }
        console.log(
          `[useWallet] on('accountsChanged') accounts.length=${accounts.length}`
        );
        if (accounts.length === 0) {
          disconnect();
        } else {
          _setCurrentProvider(next);
          _setAccounts(accounts);
          // Find provider info for storage
          const providerDetail = providers.find(
            (p) => p.provider === next
          );
          if (providerDetail) {
            setWalletStorage({
              connected: true,
              lastConnectorId: providerDetail.info.rdns,
              lastAccounts: accounts,
              lastChainId: chainId || undefined,
            });
          }
        }
      };
      accountsChangedListenerRef.current = nextAccountsChangedListener;

      // Attach listeners
      if (next.on) {
        next.on("connect", nextConnectListener);
        next.on("disconnect", nextDisconnectListener);
        next.on("chainChanged", nextChainChangedListener);
        next.on?.("accountsChanged", nextAccountsChangedListener);
      } else {
        next.addListener?.("connect", nextConnectListener);
        next.addListener?.("disconnect", nextDisconnectListener);
        next.addListener?.("chainChanged", nextChainChangedListener);
        next.addListener?.("accountsChanged", nextAccountsChangedListener);
      }

      // Initialize state
      const updateState = async () => {
        if (next !== walletProviderRef.current) {
          return;
        }

        try {
          const [chainIdHex, accountsArray] = await Promise.all([
            next.request({ method: "eth_chainId" }),
            next.request({ method: "eth_accounts" }),
          ]);

          console.log(
            `[useWallet] connected to chainId=${chainIdHex} accounts.length=${accountsArray.length}`
          );

          _setCurrentProvider(next);
          _setChainId(Number.parseInt(chainIdHex as string, 16));
          _setAccounts(accountsArray);

          if (Array.isArray(accountsArray) && accountsArray.length > 0) {
            const providerDetail = providers.find(
              (p) => p.provider === next
            );
            if (providerDetail) {
              setWalletStorage({
                connected: true,
                lastConnectorId: providerDetail.info.rdns,
                lastAccounts: accountsArray,
                lastChainId: Number.parseInt(chainIdHex as string, 16),
              });
            }
          }
        } catch {
          console.log(`[useWallet] not connected!`);
          _setCurrentProvider(next);
          _setChainId(undefined);
          _setAccounts(undefined);
        }
      };

      updateState();
    }
  }, [providers, disconnect]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      const current = walletProviderRef.current;

      if (current) {
        const chainChangedListener = chainChangedListenerRef.current;
        const accountsChangedListener = accountsChangedListenerRef.current;
        const connectListener = connectListenerRef.current;
        const disconnectListener = disconnectListenerRef.current;

        if (connectListener) {
          current.off?.("connect", connectListener);
          current.removeListener?.("connect", connectListener);
        }
        if (disconnectListener) {
          current.off?.("disconnect", disconnectListener);
          current.removeListener?.("disconnect", disconnectListener);
        }
        if (chainChangedListener) {
          current.off?.("chainChanged", chainChangedListener);
          current.removeListener?.("chainChanged", chainChangedListener);
        }
        if (accountsChangedListener) {
          current.off?.("accountsChanged", accountsChangedListener);
          current.removeListener?.("accountsChanged", accountsChangedListener);
        }
      }

      chainChangedListenerRef.current = undefined;
      walletProviderRef.current = undefined;
    };
  }, []);

  return {
    provider: _currentProvider,
    chainId,
    accounts,
    isConnected,
    error: eip6963Error,
    connect,
    disconnect,
  };
}

interface WalletProviderProps {
  children: ReactNode;
}

const WalletContext = createContext<UseWalletState | undefined>(undefined);

export const WalletProvider: React.FC<WalletProviderProps> = ({
  children,
}) => {
  const walletState = useWalletInternal();
  return (
    <WalletContext.Provider value={walletState}>
      {children}
    </WalletContext.Provider>
  );
};

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error("useWallet must be used within a WalletProvider");
  }
  return context;
}




