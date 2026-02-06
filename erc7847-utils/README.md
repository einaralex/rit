# erc7847-utils

Off-chain helpers for ERC-7847: build signed events (Nostr-style), metadata JSON, and `createPost` arguments for `BlogERC7847`.

Uses **nostr-tools** for event serialization and Schnorr signing (secp256k1). Private key = 32-byte hex (same as Ethereum; you can use an Ethereum key or generate one with `openssl rand -hex 32`).

## Install

```bash
cd erc7847-utils && npm install
```

## CLI

Set `PRIVATE_KEY` or `NOSTR_PRIVATE_KEY` (64 hex chars, optional `0x`).

**Publish a post** (build + send tx in one step; use this to actually create a post on-chain):

```bash
export RPC_URL=http://127.0.0.1:8545   # or your chain RPC
export CONTRACT_ADDRESS=0x...          # your BlogERC7847 address
npx tsx src/cli.ts publish --content "Hello world" --uri "https://example.com/meta/0"
```

Uses `nextTokenId()` so the correct token id is chosen automatically. Optional: `--tags '[]'`, `--kind 1`.

**Build a post** (signed event + metadata + createPost calldata; does *not* send a tx):

```bash
npx tsx src/cli.ts post --content "Hello world" [--tags '[]'] [--kind 1] [--token-id 0] [--uri "ipfs://..."]
```

Output: `createPostArgs` and `metadata`. Use this when you want to host metadata first and call the contract yourself.

**Metadata only** (no tokenId/uri):

```bash
npx tsx src/cli.ts metadata --content "Note" [--tags '[["r","https://..."]]'] [--kind 1]
```

Optional: `--name`, `--image`, `--animation-url`, `--external-url`.

**Tags examples**

- Link: `--tags '[["r","https://example.com"]]'`
- Reply/thread: `--tags '[["e","<event-id>","","reply"]]'`
- Blockchain: `--tags '[["blockchain","Ethereum","<contract>","<token_id>"]]'`

## Programmatic

```ts
import { signEvent, buildPost } from "./src/index.js";

const template = {
  kind: 1,
  created_at: Math.floor(Date.now() / 1000),
  tags: [["r", "https://example.com"]],
  content: "My note",
};
const event = signEvent(template, process.env.PRIVATE_KEY!);
const { createPostArgs, metadata } = buildPost(
  event,
  BigInt(1),
  "ipfs://Qm.../1",
  { image: "https://..." }
);
// Use createPostArgs with your contract; host metadata at the URI.
```

## Flow

1. Run `post` (or call `signEvent` + `buildPost` in code).
2. Upload `metadata` to IPFS or your server; get the final URI.
3. Call `blog.createPost(createPostArgs.tokenId, finalUri, createPostArgs.id, ...)` (owner only).
