import type { ERC7847Metadata, SignedEvent } from "./types.js";

/**
 * Build ERC-7847 token metadata JSON (name, description, image, attributes).
 * Attributes include required: id, pubkey, created_at, kind, sig, content;
 * optional tag-derived: imeta, e, r, p, etc.
 */
export function buildMetadata(
  event: SignedEvent,
  options?: { image?: string; animation_url?: string; external_url?: string; name?: string },
): ERC7847Metadata {
  const attrs: Array<{ trait_type: string; value: string | number }> = [
    { trait_type: "id", value: event.id },
    { trait_type: "pubkey", value: event.pubkey },
    { trait_type: "created_at", value: event.created_at },
    { trait_type: "kind", value: event.kind },
    { trait_type: "sig", value: event.sig },
    { trait_type: "content", value: event.content },
  ];

  // Add tag-based attributes (e, p, r, imeta, etc.)
  for (const tag of event.tags) {
    if (tag.length >= 1) {
      const traitType = tag[0];
      const value = tag.length === 2 ? tag[1] : JSON.stringify(tag.slice(1));
      attrs.push({ trait_type: traitType, value });
    }
  }

  const defaultName = (event.content.slice(0, 50) + (event.content.length > 50 ? "…" : "")) || `Post #${event.kind}`;
  const name = options?.name ?? defaultName;

  const meta: ERC7847Metadata = {
    name,
    description: event.content,
    attributes: attrs,
  };

  if (options?.image) meta.image = options.image;
  if (options?.animation_url) meta.animation_url = options.animation_url;
  if (options?.external_url) meta.external_url = options?.external_url;

  return meta;
}
