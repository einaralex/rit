# Blog ERC-7847

Personal blog as an ERC-7847 Social Media NFT contract: owner-only posting, one note per token (ERC-721).

## Contract

- **BlogERC7847**: ERC-721 + ERC-7847 `PubEvent`. Only the owner can call `createPost(...)`; no on-chain id/signature verification (kept cheap for Anvil/Sepolia).

### Build & test

```bash
forge build
forge test
```

### Local (Anvil)

1. Start Anvil:
   ```bash
   anvil
   ```
2. Deploy (uses default Anvil key if `PRIVATE_KEY` is unset):
   ```bash
   forge script script/BlogERC7847.s.sol:DeployBlogERC7847 --rpc-url http://127.0.0.1:8545 --broadcast
   ```
   Or with explicit key:
   ```bash
   forge script script/BlogERC7847.s.sol:DeployBlogERC7847 --rpc-url http://127.0.0.1:8545 --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 --broadcast
   ```

### Ethereum Sepolia

1. Set your Sepolia private key (never commit):
   ```bash
   export PRIVATE_KEY=0x...
   ```
2. Deploy:
   ```bash
   forge script script/BlogERC7847.s.sol:DeployBlogERC7847 --rpc-url https://rpc.sepolia.org --broadcast --verify
   ```
   Add `--verify` only if you use Etherscan (and set `ETHERSCAN_API_KEY`).

## UI (blog-ui)

Plain **dark-mode React** app (Vite + wagmi) that lists posts from the contract and shows metadata from each token’s URI.

**Test locally:** see [blog-ui/README.md](blog-ui/README.md). Short version: start Anvil, deploy the contract, set `VITE_BLOG_CONTRACT` in `blog-ui/.env`, run `npm run dev` in `blog-ui`, open http://localhost:5173.

## Off-chain: building posts (erc7847-utils)

The **erc7847-utils** package builds ERC-7847 events (serialization, id, Schnorr signing via nostr-tools) and the metadata JSON for token URIs.

To **publish a post on-chain** (build + send tx in one step):

```bash
cd erc7847-utils && npm install
export PRIVATE_KEY=0x... RPC_URL=http://127.0.0.1:8545 CONTRACT_ADDRESS=0x...
npx tsx src/cli.ts publish --content "Hello" --uri "https://example.com/meta/0"
```

The older `post` command only outputs createPost args and metadata; it does *not* send a transaction. See [erc7847-utils/README.md](erc7847-utils/README.md) for all options.

## ERC-7847 notes

- **ID**: `id = sha256(serialized([0, pubkey, created_at, kind, tags, content]))` (UTF-8 JSON, no extra whitespace).
- **Metadata URI**: JSON with `name`, `description` (= content), `image`/`animation_url`/`external_url` optional, and `attributes` including `id`, `pubkey`, `created_at`, `kind`, `sig`, `content`, plus optional tag attributes (`imeta`, `e`, `r`, etc.).
- **Signing**: Off-chain (Nostr-style Schnorr on secp256k1 via nostr-tools); contract does not verify.
