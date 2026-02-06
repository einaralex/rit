#!/usr/bin/env node
/**
 * CLI: build or publish ERC-7847 posts.
 *   post    - output createPost args + metadata (you must call the contract yourself)
 *   publish - build post and send createPost tx (needs RPC_URL + CONTRACT_ADDRESS)
 *   metadata - output metadata JSON only
 * Private key: PRIVATE_KEY or NOSTR_PRIVATE_KEY (64 hex chars).
 */

import { signEvent, buildPost, buildMetadata } from "./buildPost.js";
import { publish } from "./publish.js";
import type { EventTemplate } from "./types.js";

function getPrivateKey(): string {
  const key = process.env.PRIVATE_KEY ?? process.env.NOSTR_PRIVATE_KEY;
  if (!key) {
    process.stderr.write("Set PRIVATE_KEY or NOSTR_PRIVATE_KEY (32-byte hex)\n");
    process.exit(1);
  }
  return key.replace(/^0x/i, "");
}

function parseTags(tagsJson: string | undefined): string[][] {
  if (!tagsJson || tagsJson === "[]") return [];
  try {
    const t = JSON.parse(tagsJson) as unknown;
    if (!Array.isArray(t)) return [];
    return t.every((x) => Array.isArray(x)) ? (t as string[][]) : [];
  } catch {
    return [];
  }
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  const get = (name: string): string | undefined => {
    const i = args.indexOf("--" + name);
    return i !== -1 && args[i + 1] ? args[i + 1] : undefined;
  };

  const content = get("content") ?? "";
  const tags = parseTags(get("tags"));
  const kind = Number(get("kind") ?? "1");
  const created_at = Math.floor(Date.now() / 1000);

  const template: EventTemplate = { kind, created_at, tags, content };
  const privateKey = getPrivateKey();
  const event = signEvent(template, privateKey);

  if (cmd === "metadata") {
    const opts = {
      image: get("image"),
      animation_url: get("animation-url"),
      external_url: get("external-url"),
      name: get("name"),
    };
    const metadata = buildMetadata(event, opts);
    process.stdout.write(JSON.stringify(metadata, null, 2) + "\n");
    return;
  }

  if (cmd === "post") {
    const tokenId = BigInt(get("token-id") ?? "0");
    const uri = get("uri") ?? `ipfs://post-${tokenId}`;
    const opts = {
      image: get("image"),
      animation_url: get("animation-url"),
      external_url: get("external-url"),
      name: get("name"),
    };
    const { createPostArgs, metadata } = buildPost(event, tokenId, uri, opts);
    const out = {
      createPostArgs: {
        ...createPostArgs,
        tokenId: createPostArgs.tokenId.toString(),
      },
      metadata,
    };
    process.stdout.write(JSON.stringify(out, null, 2) + "\n");
    return;
  }

  if (cmd === "publish") {
    const rpcUrl = process.env.RPC_URL ?? "http://127.0.0.1:8545";
    const contractAddress = process.env.CONTRACT_ADDRESS ?? get("contract");
    const uri = get("uri");
    if (!contractAddress || !uri) {
      process.stderr.write("publish requires CONTRACT_ADDRESS (or --contract) and --uri\n");
      process.exit(1);
    }
    const tagsJson = get("tags") ?? "[]";
    try {
      const { hash, tokenId } = await publish({
        rpcUrl,
        contractAddress: contractAddress as `0x${string}`,
        privateKeyHex: privateKey,
        content,
        tags: tagsJson,
        uri,
        kind,
      });
      process.stdout.write(`Published post #${tokenId}\nTx: ${hash}\n`);
    } catch (e) {
      process.stderr.write((e instanceof Error ? e.message : String(e)) + "\n");
      process.exit(1);
    }
    return;
  }

  process.stderr.write("Usage: post | publish | metadata\n");
  process.exit(1);
}

main().catch((e) => {
  process.stderr.write((e instanceof Error ? e.message : String(e)) + "\n");
  process.exit(1);
});
