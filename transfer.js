require('dotenv').config();
const { ethers } = require('ethers');

const ERC20_ABI = [
    "function balanceOf(address owner) view returns (uint256)",
    "function transfer(address to, uint256 amount) returns (bool)",
    "function decimals() view returns (uint8)",
    "function symbol() view returns (string)",
    "function name() view returns (string)"
];

class ArbitrumTransfer {
    constructor() {
        this.provider = new ethers.JsonRpcProvider(process.env.ARBITRUM_RPC_URL);
        this.wallet = new ethers.Wallet(process.env.PRIVATE_KEY, this.provider);
        this.recipientAddress = process.env.RECIPIENT_ADDRESS;
    }

    async getBalance(address) {
        const balance = await this.provider.getBalance(address);
        return ethers.formatEther(balance);
    }

    async getTokenBalance(tokenAddress, walletAddress) {
        const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.provider);
        const balance = await tokenContract.balanceOf(walletAddress);
        const decimals = await tokenContract.decimals();
        const symbol = await tokenContract.symbol();
        return {
            balance: ethers.formatUnits(balance, decimals),
            symbol,
            decimals
        };
    }

    async transferNativeToken(toAddress, amountInEth) {
        try {
            console.log(`\n📤 Initiating native ETH transfer...`);
            console.log(`From: ${this.wallet.address}`);
            console.log(`To: ${toAddress}`);
            console.log(`Amount: ${amountInEth} ETH`);

            const senderBalance = await this.getBalance(this.wallet.address);
            console.log(`Sender balance: ${senderBalance} ETH`);

            if (parseFloat(senderBalance) < parseFloat(amountInEth)) {
                throw new Error('Insufficient ETH balance');
            }

            const tx = {
                to: toAddress,
                value: ethers.parseEther(amountInEth.toString())
            };

            if (process.env.GAS_LIMIT) {
                tx.gasLimit = process.env.GAS_LIMIT;
            }

            if (process.env.MAX_FEE_PER_GAS && process.env.MAX_PRIORITY_FEE_PER_GAS) {
                tx.maxFeePerGas = ethers.parseUnits(process.env.MAX_FEE_PER_GAS, 'gwei');
                tx.maxPriorityFeePerGas = ethers.parseUnits(process.env.MAX_PRIORITY_FEE_PER_GAS, 'gwei');
            }

            const gasEstimate = await this.provider.estimateGas(tx);
            console.log(`Estimated gas: ${gasEstimate.toString()}`);

            console.log(`\n🔄 Sending transaction...`);
            const transaction = await this.wallet.sendTransaction(tx);

            console.log(`Transaction hash: ${transaction.hash}`);
            console.log(`Waiting for confirmation...`);

            const receipt = await transaction.wait();

            console.log(`\n✅ Transfer successful!`);
            console.log(`Block number: ${receipt.blockNumber}`);
            console.log(`Gas used: ${receipt.gasUsed.toString()}`);
            console.log(`View on Arbiscan: https://arbiscan.io/tx/${transaction.hash}`);

            return receipt;
        } catch (error) {
            console.error('❌ Native token transfer failed:', error.message);
            throw error;
        }
    }

    async transferERC20Token(tokenAddress, toAddress, amount) {
        try {
            console.log(`\n📤 Initiating ERC-20 token transfer...`);

            const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.wallet);

            const tokenInfo = await this.getTokenBalance(tokenAddress, this.wallet.address);
            const tokenName = await tokenContract.name();

            console.log(`Token: ${tokenName} (${tokenInfo.symbol})`);
            console.log(`From: ${this.wallet.address}`);
            console.log(`To: ${toAddress}`);
            console.log(`Amount: ${amount} ${tokenInfo.symbol}`);
            console.log(`Sender token balance: ${tokenInfo.balance} ${tokenInfo.symbol}`);

            if (parseFloat(tokenInfo.balance) < parseFloat(amount)) {
                throw new Error(`Insufficient ${tokenInfo.symbol} balance`);
            }

            const ethBalance = await this.getBalance(this.wallet.address);
            console.log(`ETH balance for gas: ${ethBalance} ETH`);

            const amountToTransfer = ethers.parseUnits(amount.toString(), tokenInfo.decimals);

            let txOptions = {};
            if (process.env.GAS_LIMIT) {
                txOptions.gasLimit = process.env.GAS_LIMIT;
            }
            if (process.env.MAX_FEE_PER_GAS && process.env.MAX_PRIORITY_FEE_PER_GAS) {
                txOptions.maxFeePerGas = ethers.parseUnits(process.env.MAX_FEE_PER_GAS, 'gwei');
                txOptions.maxPriorityFeePerGas = ethers.parseUnits(process.env.MAX_PRIORITY_FEE_PER_GAS, 'gwei');
            }

            const gasEstimate = await tokenContract.transfer.estimateGas(toAddress, amountToTransfer);
            console.log(`Estimated gas: ${gasEstimate.toString()}`);

            console.log(`\n🔄 Sending transaction...`);
            const transaction = await tokenContract.transfer(toAddress, amountToTransfer, txOptions);

            console.log(`Transaction hash: ${transaction.hash}`);
            console.log(`Waiting for confirmation...`);

            const receipt = await transaction.wait();

            console.log(`\n✅ Token transfer successful!`);
            console.log(`Block number: ${receipt.blockNumber}`);
            console.log(`Gas used: ${receipt.gasUsed.toString()}`);
            console.log(`View on Arbiscan: https://arbiscan.io/tx/${transaction.hash}`);

            return receipt;
        } catch (error) {
            console.error('❌ ERC-20 token transfer failed:', error.message);
            throw error;
        }
    }

    async displayAccountInfo() {
        console.log('\n=== Account Information ===');
        console.log(`Wallet Address: ${this.wallet.address}`);
        console.log(`Network: Arbitrum`);

        const ethBalance = await this.getBalance(this.wallet.address);
        console.log(`ETH Balance: ${ethBalance} ETH`);

        if (process.env.TOKEN_CONTRACT_ADDRESS && process.env.TOKEN_CONTRACT_ADDRESS !== '0x_token_contract_address_here') {
            try {
                const tokenInfo = await this.getTokenBalance(process.env.TOKEN_CONTRACT_ADDRESS, this.wallet.address);
                console.log(`Token Balance: ${tokenInfo.balance} ${tokenInfo.symbol}`);
            } catch (error) {
                console.log('Token contract not configured or invalid');
            }
        }
        console.log('===========================\n');
    }
}

async function main() {
    try {
        if (!process.env.ARBITRUM_RPC_URL || !process.env.PRIVATE_KEY || !process.env.RECIPIENT_ADDRESS) {
            console.error('❌ Missing required environment variables!');
            console.log('Please ensure you have set:');
            console.log('- ARBITRUM_RPC_URL');
            console.log('- PRIVATE_KEY');
            console.log('- RECIPIENT_ADDRESS');
            console.log('\nCopy .env.example to .env and fill in your values.');
            process.exit(1);
        }

        const transfer = new ArbitrumTransfer();

        await transfer.displayAccountInfo();

        const args = process.argv.slice(2);
        const transferType = args[0];

        if (!transferType || (transferType !== 'native' && transferType !== 'token')) {
            console.log('Usage:');
            console.log('  npm run transfer:native  - Transfer native ETH');
            console.log('  npm run transfer:token   - Transfer ERC-20 token');
            console.log('  npm run balance         - Check balances only');
            return;
        }

        if (transferType === 'native') {
            const amount = process.env.ETH_AMOUNT || '0.001';
            await transfer.transferNativeToken(process.env.RECIPIENT_ADDRESS, amount);
        } else if (transferType === 'token') {
            if (!process.env.TOKEN_CONTRACT_ADDRESS || process.env.TOKEN_CONTRACT_ADDRESS === '0x_token_contract_address_here') {
                console.error('❌ TOKEN_CONTRACT_ADDRESS not configured in .env file');
                process.exit(1);
            }
            const amount = process.env.TOKEN_AMOUNT || '1.0';
            await transfer.transferERC20Token(
                process.env.TOKEN_CONTRACT_ADDRESS,
                process.env.RECIPIENT_ADDRESS,
                amount
            );
        }

    } catch (error) {
        console.error('\n❌ Error:', error.message);
        if (error.code === 'INVALID_ARGUMENT') {
            console.log('\n⚠️  Check your environment variables format:');
            console.log('- Private key should be without 0x prefix');
            console.log('- Addresses should be valid Ethereum addresses');
        }
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = { ArbitrumTransfer };