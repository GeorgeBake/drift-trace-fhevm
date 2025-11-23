# DriftTrace Frontend

Privacy-Preserving Commute Analytics Dashboard built with Next.js and FHEVM.

## Development

### Prerequisites

- Node.js 18+
- Local Hardhat node (for dev:mock mode)
- MetaMask or compatible wallet

### Setup

```bash
npm install
```

### Development Modes

#### Local Development with Mock FHEVM
```bash
npm run dev:mock
```
This will:
1. Check if Hardhat node is running (localhost:8545)
2. Generate ABI from localhost deployments
3. Start dev server with mock FHEVM utils

#### Testnet/Mainnet Development
```bash
npm run dev
```
This will:
1. Generate ABI from Sepolia deployments
2. Start dev server with Relayer SDK

### Build

```bash
npm run build
```

### Static Export Validation

```bash
npm run check:static
```

## Project Structure

- `app/` - Next.js App Router pages
- `components/` - React components
- `fhevm/` - FHEVM instance management
- `hooks/` - React hooks (wallet, storage, etc.)
- `scripts/` - Build-time scripts (ABI generation, static checks)
- `abi/` - Auto-generated contract ABIs and addresses
- `design-tokens.ts` - Deterministic design system tokens

## Key Features

- ✅ Static export support
- ✅ Wallet persistence with silent reconnect
- ✅ EIP-6963 multi-wallet support
- ✅ FHEVM encryption/decryption flows
- ✅ Privacy-preserving analytics
- ✅ Real-time commute data visualization




