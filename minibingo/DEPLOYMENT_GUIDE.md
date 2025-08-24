# 🎯 MiniBingo Deployment Guide
## Monad Testnet + Farcaster Mini App

This guide walks you through deploying your MiniBingo game to Monad Testnet and setting up the Farcaster Mini App (Frames v2).

## 🚀 Quick Deployment Checklist

### 1. Environment Setup
Copy `.env.example` to `.env` and fill in your details:

```bash
cp .env.example .env
```

**Required Variables:**
```env
# Blockchain - Get MON tokens from: https://testnet.monad.xyz/
PRIVATE_KEY=your_wallet_private_key_here
MONAD_API_KEY=your_monad_explorer_api_key_here

# OnchainKit - Get from: https://portal.cdp.coinbase.com/
NEXT_PUBLIC_ONCHAINKIT_API_KEY=your_onchainkit_api_key_here

# Redis - Get from: https://upstash.com/
REDIS_URL=your_redis_url_here
REDIS_TOKEN=your_redis_token_here

# App Configuration
NEXT_PUBLIC_APP_NAME="MiniBingo"
NEXT_PUBLIC_APP_DESCRIPTION="Multiplayer Bingo Game on Monad Testnet"
NEXT_PUBLIC_APP_URL="https://your-deployed-app.com"
NEXT_PUBLIC_APP_ICON="https://your-deployed-app.com/icon.png"
NEXT_PUBLIC_FRAME_IMAGE="https://your-deployed-app.com/screenshot.png"
NEXT_PUBLIC_SPLASH_IMAGE="https://your-deployed-app.com/splash.png"
NEXT_PUBLIC_SPLASH_BACKGROUND_COLOR="#1a1a1a"
```

### 2. Get MON Tokens
1. Visit: https://testnet.monad.xyz/
2. Connect your wallet
3. Get testnet MON tokens from the faucet
4. Ensure you have enough for deployment (~0.1 MON should be sufficient)

### 3. Smart Contract Deployment

```bash
# Compile the contract
npm run compile

# Deploy to Monad Testnet
npm run deploy:monad

# Optional: Verify contract (after deployment)
npm run verify:monad <CONTRACT_ADDRESS>
```

**Expected Output:**
```
🎯 Deploying BingoGame to Monad Testnet...
📝 Deploying with account: 0x...
💰 Account balance: 1.0 MON
✅ BingoGame deployed to: 0x123...abc
🔗 View on Monad Explorer: https://testnet.monadexplorer.com/address/0x123...abc
```

### 4. Frontend Configuration

After contract deployment, update your environment variables with the contract address:
```env
NEXT_PUBLIC_BINGO_CONTRACT_ADDRESS=0x123...abc  # From deployment output
```

### 5. Deploy Frontend

Deploy to your preferred platform (Vercel, Netlify, Railway, etc.):

**Vercel (Recommended):**
```bash
npx vercel --prod
```

**After Deployment:**
1. Update `NEXT_PUBLIC_APP_URL` in your environment variables
2. Update the manifest at `/public/.well-known/farcaster.json` with your real URL

### 6. Farcaster Mini App Setup

1. **Update Manifest**: Edit `/public/.well-known/farcaster.json` with your deployed URL
2. **Test Manifest**: Visit https://warpcast.com/~/developers/mini-apps/manifest
3. **Validate**: Enter your app URL to preview how it appears
4. **Launch**: Create a cast with your app URL on Warpcast

## 🔧 Network Configuration

**Monad Testnet Details:**
- **Chain ID**: 10143
- **RPC URL**: https://testnet-rpc.monad.xyz/
- **Currency**: MON
- **Explorer**: https://testnet.monadexplorer.com
- **Faucet**: https://testnet.monad.xyz/

## 📱 Frame Compatibility

Your app supports both:
- **Mini Apps (Frames v2)**: Primary for 2025 - full-screen experience
- **Legacy Frames**: Backward compatibility until March 2025

## 🔍 Testing Your Deployment

1. **Contract Test**: Visit the Monad Explorer and verify your contract
2. **Frontend Test**: Ensure your app loads at the deployed URL
3. **Frame Test**: Use Warpcast's manifest tool to preview
4. **Integration Test**: Create a test cast in Warpcast

## 🚨 Common Issues

**Contract Deployment Fails:**
- Check MON balance in your wallet
- Verify PRIVATE_KEY is correct (without 0x prefix)
- Ensure RPC endpoint is accessible

**Frame Not Loading:**
- Verify HTTPS deployment (HTTP won't work)
- Check manifest.json is accessible at `/.well-known/farcaster.json`
- Ensure all image URLs are publicly accessible

**MiniKit Connection Issues:**
- Verify ONCHAINKIT_API_KEY is valid
- Check network configuration in providers.tsx
- Ensure Redis connection for notifications

## 📞 Support Resources

- **Monad Docs**: https://docs.monad.xyz/
- **Farcaster Docs**: https://docs.farcaster.xyz/
- **OnchainKit Docs**: https://docs.base.org/builderkits/minikit/
- **MiniKit Examples**: https://github.com/builders-garden/base-minikit-starter

## 🎮 Game Features Ready to Deploy

✅ **Smart Contract**: ERC20 token support with Pareto distribution  
✅ **Frontend**: Next.js with MiniKit integration  
✅ **Frame v2**: Latest Farcaster Mini App standard  
✅ **Notifications**: Redis-based real-time updates  
✅ **Multi-player**: Support for up to 30 players  
✅ **Prize System**: Automatic distribution via smart contract

---

**Ready to deploy? Run `npm run deploy:monad` and follow this guide!** 🚀