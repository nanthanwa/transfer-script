# Arbitrum Token Transfer Script

Node.js script for transferring native ETH and ERC-20 tokens on the Arbitrum network using ethers.js.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
```bash
cp .env.example .env
```

3. Edit `.env` file with your:
   - Private key (without 0x prefix)
   - Recipient address
   - RPC URL (default uses public Arbitrum RPC)
   - Token contract address (for ERC-20 transfers)
   - Transfer amounts

## Usage

### Check balances:
```bash
npm run balance
```

### Transfer native ETH:
```bash
npm run transfer:native
```

### Transfer ERC-20 tokens:
```bash
npm run transfer:token
```

## Security

⚠️ **NEVER** share or commit your private key
- Keep your `.env` file secure
- Add `.env` to `.gitignore`
- Use hardware wallets or secure key management in production

## Common Token Addresses on Arbitrum

- **USDC**: 0xaf88d065e77c8cC2239327C5EDb3A432268e5831
- **USDT**: 0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9
- **ARB**: 0x912CE59144191C1204E64559FE8253a0e49E6548

## Network Information

- **Arbitrum One Mainnet RPC**: https://arb1.arbitrum.io/rpc
- **Arbitrum Sepolia Testnet RPC**: https://sepolia-rollup.arbitrum.io/rpc
- **Block Explorer**: https://arbiscan.io