import { createPublicClient, createWalletClient, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const BLOG_ABI = parseAbi([
  "function nextTokenId() view returns (uint256)",
  "function createPost(uint256 tokenId, string uri, bytes32 id, bytes32 pubkey, uint256 created_at, uint32 kind, string content, string tags, string sig)",
]);

export type PublishOptions = {
  rpcUrl: string;
  contractAddress: `0x${string}`;
  privateKeyHex: string;
  content: string;
  tags: string;
  uri: string;
  kind?: number;
};

/**
 * Publish a post to the blog contract: read nextTokenId, build signed post, send createPost tx.
 */
export async function publish(options: PublishOptions): Promise<{ hash: `0x${string}`; tokenId: bigint }> {
  const {
    rpcUrl,
    contractAddress,
    privateKeyHex,
    content,
    tags: tagsJson,
    uri,
    kind = 1,
  } = options;

  const transport = http(rpcUrl);
  const publicClient = createPublicClient({ transport });
  const chainId = await publicClient.getChainId();
  const chain = { id: chainId, name: "Chain", nativeCurrency: { decimals: 18, name: "ETH", symbol: "ETH" }, rpcUrls: { default: { http: [rpcUrl] } } } as const;

  const hex = privateKeyHex.replace(/^0x/i, "");
  if (hex.length !== 64) throw new Error("Private key must be 32 bytes (64 hex chars)");
  const account = privateKeyToAccount(`0x${hex}` as `0x${string}`);
  const walletClient = createWalletClient({ account, chain, transport });

  const code = await publicClient.getBytecode({ address: contractAddress });
  if (!code || code === "0x") {
    throw new Error(
      `${contractAddress} has no contract code. ` +
        "Did you use the deployer wallet address by mistake? " +
        "Use the contract address from: forge script script/BlogERC7847.s.sol --rpc-url ... --broadcast (see printed 'BlogERC7847 deployed at: 0x...')",
    );
  }

  const nextId = await publicClient.readContract({
    address: contractAddress,
    abi: BLOG_ABI,
    functionName: "nextTokenId",
  });
  const tokenId = nextId;

  const { signEvent, buildPost } = await import("./buildPost.js");
  const tags = parseTags(tagsJson);
  const created_at = Math.floor(Date.now() / 1000);
  const event = signEvent({ kind, created_at, tags, content }, privateKeyHex);
  const { createPostArgs } = buildPost(event, tokenId, uri);

  const hash = await walletClient.writeContract({
    address: contractAddress,
    abi: BLOG_ABI,
    functionName: "createPost",
    args: [
      createPostArgs.tokenId,
      createPostArgs.uri,
      createPostArgs.id as `0x${string}`,
      createPostArgs.pubkey as `0x${string}`,
      BigInt(createPostArgs.created_at),
      createPostArgs.kind,
      createPostArgs.content,
      createPostArgs.tags,
      createPostArgs.sig,
    ],
    account,
  });

  return { hash, tokenId };
}

function parseTags(tagsJson: string): string[][] {
  if (!tagsJson || tagsJson === "[]") return [];
  try {
    const t = JSON.parse(tagsJson) as unknown;
    return Array.isArray(t) && t.every((x) => Array.isArray(x)) ? (t as string[][]) : [];
  } catch {
    return [];
  }
}
