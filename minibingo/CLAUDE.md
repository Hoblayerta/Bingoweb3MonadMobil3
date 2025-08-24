# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MiniBingo is a Next.js-based multiplayer bingo game built for Base blockchain using MiniKit/OnchainKit. The application supports up to 30 players per session and uses ERC20 tokens for entry fees and prize distribution.

## Common Commands

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint

# Testing
# No test framework currently configured - check package.json for any added test scripts
```

## Core Architecture

### Frontend Structure
- **Next.js 15** with App Router (app directory structure)
- **MiniKit/OnchainKit** integration for Farcaster Frame and wallet connectivity
- **React hooks** for game state management
- **Tailwind CSS** for styling with custom theme variables

### Key Components
- `BingoGame.tsx`: Main game orchestrator component
- `BingoBoard.tsx`: Individual player's bingo board display
- `CalledNumber.tsx`: Display for currently called numbers
- `DemoComponents.tsx`: Reusable UI components (Button, Icon)

### Game Logic (lib/)
- `bingo-game.ts`: Core bingo game mechanics, board generation, win detection
- `bingo-host.ts`: Automatic game hosting system with event-driven architecture
- `notification.ts` & `notification-client.ts`: Redis-based notification system
- `tileset-config.ts` & `tileset-utils.ts`: Tile/card management
- `redis.ts`: Redis configuration for session storage

### Smart Contract
- `contracts/BingoGame.sol`: Solidity contract for game sessions, prize pools, and Pareto distribution (80% to top 30% of winners)

### Game Specifications
- **Board Size**: 3x3 grids
- **Total Numbers**: 24 possible numbers (1-24)
- **Max Players**: 30 per session
- **Call Interval**: 3 seconds between number calls
- **Prize Distribution**: Pareto principle (80% to top 30% of winners)

### Environment Configuration
The app requires extensive environment variables for:
- OnchainKit API keys and project configuration
- Farcaster Frame metadata (headers, payload, signature)
- Redis connection details for notifications
- App branding and display settings

Key variables include `NEXT_PUBLIC_ONCHAINKIT_API_KEY`, `REDIS_URL`, `REDIS_TOKEN`, and various `NEXT_PUBLIC_APP_*` variables for Frame metadata.

### State Management
- Uses React hooks and local state (no external state management)
- Game state flows through `BingoHost` class with event-driven updates
- Redis used for persistent session data and notifications

### Blockchain Integration
- Built on **Base** network
- Uses **wagmi** for wallet connections
- Smart contract handles entry fees, prize pools, and winner registration
- Automatic prize distribution using Pareto principle

## Development Notes

- Path aliases configured: `@/*` maps to project root
- TypeScript strict mode enabled
- ESLint with Prettier integration
- Custom CSS properties defined in `theme.css` for consistent theming
- Frame-compatible with proper metadata generation in `layout.tsx`