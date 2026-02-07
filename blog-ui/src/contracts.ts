export const BLOG_ABI = [
  {
    inputs: [],
    name: "nextTokenId",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ name: "tokenId", type: "uint256" }],
    name: "tokenURI",
    outputs: [{ name: "", type: "string" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ name: "account", type: "address" }],
    name: "isWriter",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { name: "tokenId", type: "uint256" },
      { name: "uri", type: "string" },
      { name: "id", type: "bytes32" },
      { name: "pubkey", type: "bytes32" },
      { name: "created_at", type: "uint256" },
      { name: "kind", type: "uint32" },
      { name: "content", type: "string" },
      { name: "tags", type: "string" },
      { name: "sig", type: "string" },
    ],
    name: "createPost",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ name: "tokenId", type: "uint256" }],
    name: "deletePost",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ name: "tokenId", type: "uint256" }],
    name: "ownerOf",
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

export const BLOG_ADDRESS =
  (import.meta.env?.VITE_BLOG_CONTRACT as `0x${string}` | undefined) ??
  undefined;
