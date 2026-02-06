import { finalizeEvent } from "nostr-tools/pure";
import type { CreatePostArgs, ERC7847Metadata, EventTemplate, SignedEvent } from "./types.js";
import { buildMetadata } from "./metadata.js";

/** Hex private key (64 chars, optional 0x) to 32-byte Uint8Array. */
function hexToBytes(hex: string): Uint8Array {
  const h = hex.replace(/^0x/i, "");
  if (h.length !== 64) throw new Error("Private key must be 32 bytes (64 hex chars)");
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 32; i++) bytes[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

/**
 * Build a signed ERC-7847 event from content/tags. Uses Nostr serialization and Schnorr signing (nostr-tools).
 */
export function signEvent(template: EventTemplate, privateKeyHex: string): SignedEvent {
  const sk = hexToBytes(privateKeyHex);
  const event = finalizeEvent(
    {
      kind: template.kind,
      created_at: template.created_at,
      tags: template.tags,
      content: template.content,
    },
    sk,
  );
  return {
    kind: event.kind,
    created_at: event.created_at,
    tags: event.tags,
    content: event.content,
    id: event.id,
    pubkey: event.pubkey,
    sig: event.sig,
  };
}

/**
 * Build createPost calldata and metadata for BlogERC7847.
 * @param event - Signed event (from signEvent or nostr-tools)
 * @param tokenId - NFT token id for this post
 * @param baseUri - Base URI for this token (e.g. ipfs://Qm.../ or https://.../). Final uri = baseUri + tokenId or baseUri (if it already includes tokenId)
 * @param options - Optional image, animation_url, external_url for metadata
 */
export function buildPost(
  event: SignedEvent,
  tokenId: bigint,
  uri: string,
  options?: { image?: string; animation_url?: string; external_url?: string },
): { createPostArgs: CreatePostArgs; metadata: ERC7847Metadata } {
  const metadata = buildMetadata(event, options);
  const tagsJson = JSON.stringify(event.tags);

  const createPostArgs: CreatePostArgs = {
    tokenId,
    uri,
    id: ensure0x(event.id),
    pubkey: ensure0x(event.pubkey),
    created_at: event.created_at,
    kind: event.kind,
    content: event.content,
    tags: tagsJson,
    sig: event.sig.startsWith("0x") ? event.sig.slice(2) : event.sig,
  };

  return { createPostArgs, metadata };
}

function ensure0x(hex: string): string {
  return hex.startsWith("0x") ? hex : "0x" + hex;
}

export { buildMetadata } from "./metadata.js";
export type { CreatePostArgs, ERC7847Metadata, EventTemplate, SignedEvent } from "./types.js";
