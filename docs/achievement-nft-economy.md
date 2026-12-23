# DOMA ARCADE — Achievement NFTs

## Product principle

Play should remain free. Blockchain minting is an optional way to turn a verified achievement into a collectible owned by the player.

## Player journey

1. Play any arcade game.
2. Submit the completed run.
3. Server validates the run and stores the score.
4. A personal-best or milestone unlocks an achievement.
5. Player previews its artwork, rarity, score proof and estimated Doma gas fee.
6. Player chooses **Mint achievement** and confirms in their wallet.
7. App waits for a successful Doma Mainnet receipt before showing the NFT as minted.

## ETH on Doma

Doma Mainnet uses ETH as its native gas currency (chain ID 97477). ETH is required to pay transaction fees. It is not an arcade score, XP or a DOMA-issued game token. Show the player's Doma ETH balance and an estimate before the transaction. Never claim a fixed mint price: gas varies.

## What should be minted

Do not mint every incremental high-score improvement. That creates unnecessary fees and wallet spam.

Recommended tiers:
- **Personal Best** — first verified personal record in a game.
- **Record Breaker** — a later, materially higher record or defined score milestone.
- **Season Champion** — verified seasonal top placement.
- **Legendary Record** — rare, independently verified all-time or tournament record.

Each achievement type has a claim key. A player can claim each key only once. A later tier uses a different key. The exact score thresholds and ranking rules are game-specific and published before a season starts.

## Anti-cheat requirements

Browser-side score values are untrusted. A server-authoritative game session should issue a nonce/session token, track version and timing, validate plausible inputs and score progression, and store the verified result. Competitive games should use deterministic replay or server simulation where feasible. Mint authorization must be generated only after validation. The contract must reject reused claim IDs. Keep any signer secret in a managed secret store, never in the browser or D1.

## Contract direction

Evaluate ERC-721 for unique commemorative trophies and ERC-1155 for shared badge editions. Choose after gas-cost and marketplace compatibility tests on Doma Testnet. Deploy and audit before Mainnet. Contract should expose claim IDs, achievement type, game ID, season, verified score digest and metadata URI. Avoid putting personal information on-chain.

## Storage and metadata

Use durable content-addressed metadata/artwork (for example IPFS with pinning or another verified decentralized storage service). Do not rely only on a Cloudflare R2 URL for permanent NFT metadata. Store only non-sensitive public achievement data.

## Wallet requirements

Start with connecting an existing EVM wallet. Evaluate embedded self-custody wallet creation as a separate milestone. Never collect seed phrases. Never store private keys in Cloudflare D1. Every mint requires an explicit user confirmation. Show chain ID 97477 before signing and verify the receipt on Doma Mainnet.

## Release gates

- [ ] Verify current Doma Mainnet network configuration from official Doma documentation.
- [ ] Implement and test score validation.
- [ ] Deploy achievement contract to Doma Testnet.
- [ ] Test duplicate-claim prevention and metadata permanence.
- [ ] Review contract and signer security.
- [ ] Verify wallet UX and fee estimates.
- [ ] Only then consider Mainnet deployment.
