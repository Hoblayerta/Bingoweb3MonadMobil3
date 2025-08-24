# MiniBingo - Monad Testnet

A multiplayer bingo game built for Monad testnet using Next.js and blockchain integration. Supports up to 250 players per session with ERC20 token-based entry fees and automated prize distribution.

Built with:
- [Next.js 15](https://nextjs.org) with App Router
- [MiniKit](https://docs.base.org/builderkits/minikit/overview) for Farcaster Frame integration
- [OnchainKit](https://www.base.org/builders/onchainkit) for wallet connectivity
- [Tailwind CSS](https://tailwindcss.com) for styling
- Smart contracts on Monad testnet

## Getting Started

1. Install dependencies:
```bash
npm install
# or
yarn install
# or
pnpm install
# or
bun install
```

2. Verify environment variables, these will be set up by the `npx create-onchain --mini` command:

You can regenerate the FARCASTER Account Association environment variables by running `npx create-onchain --manifest` in your project directory.

The environment variables enable the following features:

- Frame metadata - Sets up the Frame Embed that will be shown when you cast your frame
- Account association - Allows users to add your frame to their account, enables notifications
- Redis API keys - Enable Webhooks and background notifications for your application by storing users notification details

```bash
# Shared/OnchainKit variables
NEXT_PUBLIC_ONCHAINKIT_PROJECT_NAME=
NEXT_PUBLIC_URL=
NEXT_PUBLIC_ICON_URL=
NEXT_PUBLIC_ONCHAINKIT_API_KEY=

# Frame metadata
FARCASTER_HEADER=
FARCASTER_PAYLOAD=
FARCASTER_SIGNATURE=
NEXT_PUBLIC_APP_ICON=
NEXT_PUBLIC_APP_SUBTITLE=
NEXT_PUBLIC_APP_DESCRIPTION=
NEXT_PUBLIC_APP_SPLASH_IMAGE=
NEXT_PUBLIC_SPLASH_BACKGROUND_COLOR=
NEXT_PUBLIC_APP_PRIMARY_CATEGORY=
NEXT_PUBLIC_APP_HERO_IMAGE=
NEXT_PUBLIC_APP_TAGLINE=
NEXT_PUBLIC_APP_OG_TITLE=
NEXT_PUBLIC_APP_OG_DESCRIPTION=
NEXT_PUBLIC_APP_OG_IMAGE=

# Redis config
REDIS_URL=
REDIS_TOKEN=
```

3. Start the development server:
```bash
npm run dev
```

## Game Features

### Core Gameplay
- **3x3 Bingo Boards**: Compact, fast-paced gameplay
- **24 Numbers Total**: Numbers 1-24 for optimal game balance
- **Up to 250 Players**: Massive multiplayer sessions
- **3-Second Call Intervals**: Automatic number calling every 3 seconds
- **Real-time Updates**: Live game state synchronization

### Blockchain Integration
- **Monad Testnet**: Built for high-performance blockchain gaming
- **ERC20 Entry Fees**: Token-based game entry system
- **Smart Contract Prizes**: Automated prize pool distribution
- **Pareto Distribution**: 80% of prizes go to top 30% of winners
- **On-chain Verification**: Provably fair winner validation

### Technical Features
- **Frame Integration**: Seamless Farcaster Frame experience
- **Wallet Connectivity**: OnchainKit-powered wallet integration
- **Redis Notifications**: Real-time game events and updates
- **Responsive Design**: Mobile-optimized gameplay
- **Event-driven Architecture**: Scalable game state management

### Game Mechanics
- **Automatic Hosting**: Self-managing game sessions
- **Win Detection**: Multiple win patterns supported
- **Prize Pool Management**: Smart contract-controlled distribution
- **Session Persistence**: Redis-backed game state storage
- **Notification System**: Real-time player updates

## Architecture

### Smart Contract (`contracts/BingoGame.sol`)
- Game session management with entry fees
- Prize pool accumulation and distribution
- Winner verification and payout automation
- Pareto principle implementation (80/30 split)

### Game Engine (`lib/bingo-game.ts`)
- 3x3 board generation with unique tile sets
- Win pattern detection (rows, columns, diagonals)
- Number calling automation with 3-second intervals
- Multi-player game state coordination

### Host System (`lib/bingo-host.ts`)
- Event-driven game management
- Automatic session lifecycle handling
- Player registration and tracking
- Real-time game progression

### Notification System (`lib/notification.ts`)
- Redis-backed real-time updates
- Game event broadcasting
- Player-specific notifications
- WebSocket-like functionality via polling

## Deployment

1. **Smart Contract Deployment**:
   ```bash
   # Deploy to Monad testnet
   npx hardhat deploy --network monad-testnet
   ```

2. **Environment Configuration**:
   - Set up Monad testnet RPC endpoints
   - Configure Redis for notifications
   - Update contract addresses in environment

3. **Production Build**:
   ```bash
   npm run build
   npm run start
   ```

## Learn More

- [Monad Testnet Documentation](https://docs.monad.xyz)
- [MiniKit Documentation](https://docs.base.org/builderkits/minikit/overview)
- [OnchainKit Documentation](https://docs.base.org/builderkits/onchainkit/getting-started)
- [Next.js Documentation](https://nextjs.org/docs)
- [Farcaster Frames](https://docs.farcaster.xyz/learn/what-is-farcaster/frames)

## Contributing

MiniBingo is designed for Monad testnet gaming. When contributing:
1. Test all blockchain interactions on Monad testnet
2. Ensure game mechanics maintain fairness and performance
3. Follow the existing event-driven architecture patterns
4. Update tests for any game logic changes
