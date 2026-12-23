# DOMA ARCADE

A retro-inspired browser gaming platform for the Doma ecosystem.

## Stack
- React + TypeScript + Vite
- Custom responsive CSS
- Lucide icons
- HTML Canvas for the first playable game

## Development
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Current status
- Responsive landing page and navigation
- Game library with clearly marked upcoming titles
- DOMA RUNNER playable browser prototype
- Local personal-best storage for DOMA RUNNER
- Leaderboard and wallet sections clearly marked as not yet connected
- No real wallet connection or blockchain transactions are implemented yet

## Next milestones
1. Add automated build checks and accessibility refinements.
2. Connect Cloudflare D1 for accounts and verified scores.
3. Integrate a vetted embedded wallet provider and external EVM wallets.
4. Verify Doma Mainnet RPC and explorer configuration against official docs before enabling transactions.


## Product direction: on-chain achievements

DOMA ARCADE uses Doma Mainnet as the home for optional, user-owned achievement collectibles.

### Core loop
1. A player completes a game and submits a run.
2. The server validates the run and updates the player's off-chain personal best.
3. When a verified milestone is reached, the player sees an achievement card.
4. The player can choose to mint the achievement NFT to their connected wallet.
5. The app confirms the mint on Doma Mainnet and adds the collectible to the player's trophy cabinet.

### ETH and minting
Doma Mainnet uses ETH as its native gas token. Players need ETH on Doma to pay transaction fees when they mint. Display an estimated fee and require explicit wallet confirmation before every transaction. Do not promise free minting unless a funded relayer or sponsored-transaction mechanism has actually been implemented and verified.

### Achievement policy
- Keep ordinary scores, leaderboards and personal-best tracking off-chain for speed.
- Mint only meaningful milestones, not every tiny score increment.
- A personal-best achievement can be minted once per game and achievement tier; a later higher record can unlock a higher-tier collectible.
- A rare, season-ending or all-time record can unlock a special commemorative NFT.
- Never mint automatically without the player's explicit action.
- Do not charge a fee or submit a transaction merely for playing.

### Anti-cheat and proof
- Never trust a score submitted directly by the browser.
- Validate game runs server-side using run IDs, timing constraints, game version, signed session challenges and replay/anomaly checks.
- Store the verified result and an audit record before enabling mint.
- The mint authorization must be issued by a trusted backend signer or a verifiable proof mechanism. Keep signer keys in a secrets manager, never in frontend code or D1.
- Prevent duplicate claims with an on-chain claim identifier or contract-level consumed-claim mapping.

### NFT design
- Use a unique ERC-721 token for one-of-one record trophies, or ERC-1155 for repeatable badge editions if that better fits the final collection design.
- Store durable metadata and artwork using an appropriate decentralized storage strategy; do not rely solely on temporary URLs.
- Clearly label rarity, game, season, verified score, achievement date and record category.
- Decide separately whether collectibles are transferable or non-transferable; do not assume soulbound behavior.

### Wallet experience
- Support an external EVM wallet first, with a secure embedded-wallet option evaluated separately.
- Show Doma Mainnet chain ID 97477 and native ETH balance.
- Explain that ETH is needed for gas, not an in-app points balance.
- Provide receive address, transaction history and a safe link to the Doma explorer.
- Never store seed phrases or private keys in application databases.

### Not implemented yet
The current wallet screen is only an explanatory placeholder. No wallet connection, NFT contract, minting, ETH balance, score verification backend or on-chain rewards are implemented yet.


## Hosting

Cloudflare Pages project: `doma-arcade`
Production URL: https://doma-arcade.pages.dev
GitHub source: `ogeth777/DOMA-ARCADE`
Production branch: `main`
Build command: `npm run build`
Build output: `dist`

The Cloudflare Pages project is connected to the GitHub repository. The first deployment is pending; verify its status in Cloudflare before treating the URL as live.
