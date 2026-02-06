# Blog UI

Plain dark-mode React UI for the ERC-7847 blog. Reads posts from the contract and displays metadata (name, description) from each token’s URI.

## Test locally (Anvil)

1. **Start Anvil**
   ```bash
   anvil
   ```
   Leave it running (default RPC: http://127.0.0.1:8545).

2. **Deploy the contract** (from repo root)
   ```bash
   forge script script/BlogERC7847.s.sol:DeployBlogERC7847 --rpc-url http://127.0.0.1:8545 --broadcast
   ```
   Copy the deployed contract address from the output.

3. **Create at least one post** (use `publish` so the tx is sent; the old `post` command only prints data and does *not* call the contract)
   From `erc7847-utils`:
   ```bash
   cd erc7847-utils
   export PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
   export RPC_URL=http://127.0.0.1:8545
   export CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3   # your deployed address
   npx tsx src/cli.ts publish --content "First post" --uri "https://example.com/meta/0"
   ```
   You should see `Published post #0` and a tx hash. Refresh the blog UI to see the post.

4. **Configure the UI**
   ```bash
   cd blog-ui
   cp .env.example .env
   # Edit .env and set VITE_BLOG_CONTRACT to the deployed address.
   ```

5. **Install and run**
   ```bash
   npm install
   npm run dev
   ```
   Open http://localhost:5173. Connect your wallet (use an Anvil account). You should see the post list.

## Build

```bash
npm run build
npm run preview   # serve production build
```

## Env

| Variable | Description |
|----------|-------------|
| `VITE_BLOG_CONTRACT` | BlogERC7847 contract address (required). |
