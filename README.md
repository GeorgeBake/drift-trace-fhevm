# DriftTrace - Privacy-Preserving Commute Analytics

A full-stack decentralized application (dApp) that enables privacy-preserving commute analytics using Fully Homomorphic Encryption (FHE) via the FHEVM protocol by Zama.

## 🌟 Overview

DriftTrace allows users to track and analyze their commute patterns while maintaining complete privacy. All commute data (transportation mode, duration, time slots, delays) is encrypted on-chain using FHEVM, enabling aggregate analytics without exposing individual user data.

### Key Features

- 🔒 **Privacy-First**: All commute data is encrypted using FHEVM before being stored on-chain
- 📊 **Aggregate Analytics**: Compute statistics (averages, distributions, trends) on encrypted data
- 🚇 **Multiple Transport Modes**: Track Metro, Bus, Bicycle, Walking, Driving, Carpool, Motorcycle, and Other
- ⏰ **Time-Based Analysis**: Analyze commute patterns by hour of day
- 🎯 **Delay Tracking**: Monitor and analyze commute delays while keeping individual data private
- 💼 **Wallet Integration**: Seamless wallet connection with persistence and EIP-6963 support
- 📱 **Static Export**: Fully static Next.js application, deployable anywhere

## 🏗️ Project Structure

This repository contains two main components:

```
.
├── fhevm-hardhat-template/    # Smart contracts and Hardhat configuration
│   ├── contracts/              # Solidity contracts (FHECommuteTracker, FHECounter)
│   ├── deploy/                 # Deployment scripts
│   ├── test/                   # Contract tests
│   └── tasks/                  # Hardhat custom tasks
│
└── drifttrace-frontend/        # Next.js frontend application
    ├── app/                    # Next.js App Router pages
    ├── components/             # React components
    ├── fhevm/                  # FHEVM instance management
    ├── hooks/                  # React hooks (wallet, storage, commute)
    ├── scripts/                # Build-time scripts (ABI generation, static checks)
    └── abi/                    # Auto-generated contract ABIs and addresses
```

## 🚀 Quick Start

### Prerequisites

- **Node.js**: Version 20 or higher
- **npm**: Version 7.0.0 or higher
- **MetaMask** or compatible Web3 wallet
- **Local Hardhat node** (for development with mock FHEVM)

### 1. Clone the Repository

```bash
git clone https://github.com/GeorgeBake/drift-trace-fhevm.git
cd drift-trace-fhevm
```

### 2. Install Dependencies

#### Smart Contracts

```bash
cd fhevm-hardhat-template
npm install
```

#### Frontend

```bash
cd ../drifttrace-frontend
npm install
```

### 3. Set Up Environment Variables

#### For Smart Contracts

```bash
cd fhevm-hardhat-template

# Set your mnemonic for deployment
npx hardhat vars set MNEMONIC

# Set Infura API key for network access
npx hardhat vars set INFURA_API_KEY

# Optional: Set Etherscan API key for contract verification
npx hardhat vars set ETHERSCAN_API_KEY
```

### 4. Deploy Contracts

#### Local Development

```bash
# Start a local FHEVM-ready Hardhat node
npx hardhat node

# In another terminal, deploy to localhost
npx hardhat deploy --network localhost
```

#### Sepolia Testnet

```bash
npx hardhat deploy --network sepolia
```

### 5. Run the Frontend

#### Local Development with Mock FHEVM

```bash
cd drifttrace-frontend

# This will:
# 1. Check if Hardhat node is running
# 2. Generate ABI from localhost deployments
# 3. Start dev server with mock FHEVM utils
npm run dev:mock
```

#### Testnet/Mainnet Development

```bash
# This will:
# 1. Generate ABI from Sepolia deployments
# 2. Start dev server with Relayer SDK
npm run dev
```

The application will be available at `http://localhost:3000`

## 🧪 Testing

### Smart Contracts

```bash
cd fhevm-hardhat-template

# Run all tests
npm run test

# Run tests on Sepolia (requires testnet setup)
npm run test:sepolia

# Compile contracts
npm run compile
```

### Frontend

```bash
cd drifttrace-frontend

# Validate static export compatibility
npm run check:static

# Build for production
npm run build
```

## 📖 Usage

### Submitting Commute Data

1. Connect your wallet to the application
2. Navigate to the "Submit" page
3. Fill in your commute details:
   - Transportation mode (Metro, Bus, Bicycle, etc.)
   - Duration (in minutes)
   - Departure time (hour of day)
   - Delay (if any)
4. Click "Submit" - your data will be encrypted and stored on-chain

### Viewing Analytics

1. Navigate to the "Analytics" or "Dashboard" page
2. View aggregate statistics computed on encrypted data:
   - Average commute duration
   - Mode distribution
   - Hourly patterns
   - Delay statistics

All analytics are computed on encrypted data without decrypting individual records.

## 🛠️ Technology Stack

### Smart Contracts
- **Solidity** ^0.8.24
- **FHEVM Solidity** ^0.9.2 - Fully Homomorphic Encryption for Ethereum
- **Hardhat** - Development environment
- **Ethers.js** v6 - Ethereum library
- **TypeChain** - TypeScript bindings for contracts

### Frontend
- **Next.js** 15 - React framework with App Router
- **React** 19 - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Ethers.js** v6 - Ethereum interactions
- **@zama-fhe/relayer-sdk** - FHEVM Relayer SDK for production
- **@fhevm/mock-utils** - Mock FHEVM utilities for local development

## 📁 Detailed Documentation

- [Frontend README](./drifttrace-frontend/README.md) - Frontend development guide
- [Smart Contracts README](./fhevm-hardhat-template/README.md) - Contract development guide
- [FHEVM Documentation](https://docs.zama.ai/protocol) - Official FHEVM documentation

## 🔐 Security & Privacy

- All commute data is encrypted using FHEVM before being stored on-chain
- Individual records cannot be decrypted by anyone except the data owner
- Aggregate analytics are computed on encrypted data using homomorphic operations
- Wallet connections are persisted locally and never shared
- No sensitive data is stored in plaintext

## 🌐 Supported Networks

- **Localhost** (Hardhat) - For development with mock FHEVM
- **Sepolia Testnet** - For testing with real FHEVM Relayer

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### Development Workflow

1. Create a feature branch from `main`
2. Make your changes
3. Ensure all tests pass
4. Submit a pull request

## 📝 License

This project is licensed under the BSD-3-Clause-Clear License (see [LICENSE](./fhevm-hardhat-template/LICENSE) file).

## 👥 Contributors

- **GeorgeBake** - Main contributor
- **Neil-Sally** - Collaborator

## 🔗 Links

- **Repository**: https://github.com/GeorgeBake/drift-trace-fhevm
- **FHEVM Documentation**: https://docs.zama.ai/protocol
- **Zama**: https://www.zama.ai/

## 📊 Project Status

✅ Core functionality implemented
✅ Smart contracts deployed and tested
✅ Frontend with wallet integration
✅ Privacy-preserving analytics
✅ Static export support
✅ Wallet persistence

---

Built with ❤️ using [FHEVM](https://www.zama.ai/) by Zama

