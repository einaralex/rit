/**
 * ERC-7847 / Nostr-style event template (before id/sig are set).
 */
export type EventTemplate = {
  kind: number;
  created_at: number;
  tags: string[][];
  content: string;
};

/**
 * Full signed event (e.g. from nostr-tools finalizeEvent).
 * id and sig are 32- and 64-byte hex (64 and 128 chars).
 */
export type SignedEvent = EventTemplate & {
  id: string;
  pubkey: string;
  sig: string;
};

/**
 * Arguments for BlogERC7847.createPost(tokenId, uri, id, pubkey, created_at, kind, content, tags, sig).
 */
export type CreatePostArgs = {
  tokenId: bigint;
  uri: string;
  id: string;       // 32-byte hex, 0x-prefixed for contract
  pubkey: string;   // 32-byte hex, 0x-prefixed
  created_at: number;
  kind: number;
  content: string;
  tags: string;     // JSON string of string[][]
  sig: string;      // 64-byte hex (128 chars), no 0x
};

/**
 * ERC-7847 metadata JSON for token URI (name, description, image, attributes).
 */
export type ERC7847Metadata = {
  name: string;
  description: string;
  image?: string;
  animation_url?: string;
  external_url?: string;
  attributes: Array<{ trait_type: string; value: string | number }>;
};
