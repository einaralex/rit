import { useState, useEffect } from "react";
import {
  useAccount,
  useConnect,
  useDisconnect,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { useReadContract } from "wagmi";
import { BLOG_ABI, BLOG_ADDRESS } from "./contracts";

function usePostCount() {
  const { data } = useReadContract({
    abi: BLOG_ABI,
    address: BLOG_ADDRESS,
    functionName: "nextTokenId",
  });
  return data !== undefined ? Number(data) : 0;
}

function PostCard({ tokenId }: { tokenId: number }) {
  const uri = useReadContract({
    abi: BLOG_ABI,
    address: BLOG_ADDRESS,
    functionName: "tokenURI",
    args: [BigInt(tokenId)],
  });
  const [metadata, setMetadata] = useState<{
    name?: string;
    description?: string;
  } | null>(null);
  useEffect(() => {
    if (!uri.data) return;

    // Handle data URIs (embedded metadata)
    if (uri.data.startsWith("data:")) {
      try {
        const base64Data = uri.data.split(",")[1];
        const jsonString = atob(base64Data);
        const parsed = JSON.parse(jsonString);
        setMetadata(parsed);
        return;
      } catch (e) {
        setMetadata(null);
        return;
      }
    }

    // Handle IPFS and HTTP URIs
    const u = uri.data.startsWith("ipfs://")
      ? `https://ipfs.io/ipfs/${uri.data.slice(7)}`
      : uri.data;
    fetch(u)
      .then((r) => r.json())
      .then(setMetadata)
      .catch(() => setMetadata(null));
  }, [uri.data]);
  const name = metadata?.name ?? `Post #${tokenId}`;
  const content = metadata?.description ?? (uri.data ? "…" : "—");
  return (
    <li className="post-card">
      <h2>{name}</h2>
      <div className="content">{content}</div>
      <div className="meta">Token {tokenId}</div>
    </li>
  );
}

function CreatePostForm({ onSuccess }: { onSuccess: () => void }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const { address } = useAccount();
  const { data: nextTokenId } = useReadContract({
    abi: BLOG_ABI,
    address: BLOG_ADDRESS,
    functionName: "nextTokenId",
  });
  const { data: owner } = useReadContract({
    abi: BLOG_ABI,
    address: BLOG_ADDRESS,
    functionName: "owner",
  });
  const { writeContract, data: hash, isPending, isError } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const isOwner =
    address && owner && address.toLowerCase() === owner.toLowerCase();

  useEffect(() => {
    if (isSuccess) {
      setTitle("");
      setContent("");
      setError("");
      setIsSubmitting(false);
      onSuccess();
    }
  }, [isSuccess, onSuccess]);

  useEffect(() => {
    if (isError) {
      setError("Transaction failed. Make sure you are the contract owner.");
      setIsSubmitting(false);
    }
  }, [isError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !title.trim()) {
      setError("Title and content are required");
      return;
    }
    if (!isOwner) {
      setError("Only the contract owner can create posts");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      // Create ERC-7847 event data
      const created_at = Math.floor(Date.now() / 1000);
      const kind = 1;
      const tags: string[][] = [];

      // Create metadata with data URI
      const metadata = {
        name: title,
        description: content,
        attributes: [
          { trait_type: "created_at", value: created_at },
          { trait_type: "kind", value: kind },
          { trait_type: "content", value: content },
        ],
      };

      const metadataJson = JSON.stringify(metadata);
      const base64 = btoa(metadataJson);
      const uri = `data:application/json;base64,${base64}`;

      // Simple values for on-chain event (no crypto signing in browser)
      const id = `0x${"0".repeat(64)}` as `0x${string}`;
      const pubkey = `0x${"0".repeat(64)}` as `0x${string}`;
      const sig = "0".repeat(128);
      const tagsJson = JSON.stringify(tags);
      const tokenId = nextTokenId || 0n;

      writeContract({
        address: BLOG_ADDRESS!,
        abi: BLOG_ABI,
        functionName: "createPost",
        args: [
          tokenId,
          uri,
          id,
          pubkey,
          BigInt(created_at),
          kind,
          content,
          tagsJson,
          sig,
        ],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create post");
      setIsSubmitting(false);
    }
  };

  if (!isOwner && address) {
    return (
      <div
        className="create-post-form"
        style={{
          padding: "1rem",
          background: "#2a2a2a",
          borderRadius: "8px",
          marginBottom: "2rem",
        }}
      >
        <p style={{ color: "#ff6b6b" }}>
          Only the contract owner can create posts.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="create-post-form"
      style={{
        marginBottom: "2rem",
        padding: "1.5rem",
        background: "#2a2a2a",
        borderRadius: "8px",
      }}
    >
      <h2 style={{ marginTop: 0, marginBottom: "1rem" }}>Create New Post</h2>

      {error && (
        <div
          style={{
            padding: "0.75rem",
            background: "#ff6b6b22",
            border: "1px solid #ff6b6b",
            borderRadius: "4px",
            marginBottom: "1rem",
            color: "#ff6b6b",
          }}
        >
          {error}
        </div>
      )}

      <div style={{ marginBottom: "1rem" }}>
        <label
          style={{
            display: "block",
            marginBottom: "0.5rem",
            fontWeight: "bold",
          }}
        >
          Title
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Post title"
          disabled={isSubmitting || isPending || isConfirming}
          style={{
            width: "100%",
            padding: "0.75rem",
            background: "#1a1a1a",
            border: "1px solid #444",
            borderRadius: "4px",
            color: "#fff",
            fontSize: "1rem",
          }}
        />
      </div>

      <div style={{ marginBottom: "1rem" }}>
        <label
          style={{
            display: "block",
            marginBottom: "0.5rem",
            fontWeight: "bold",
          }}
        >
          Content
        </label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write your post content here..."
          disabled={isSubmitting || isPending || isConfirming}
          rows={6}
          style={{
            width: "100%",
            padding: "0.75rem",
            background: "#1a1a1a",
            border: "1px solid #444",
            borderRadius: "4px",
            color: "#fff",
            fontSize: "1rem",
            resize: "vertical",
          }}
        />
      </div>

      <button
        type="submit"
        disabled={
          isSubmitting ||
          isPending ||
          isConfirming ||
          !content.trim() ||
          !title.trim()
        }
        style={{
          padding: "0.75rem 1.5rem",
          background:
            isSubmitting || isPending || isConfirming ? "#444" : "#4a9eff",
          color: "#fff",
          border: "none",
          borderRadius: "4px",
          fontSize: "1rem",
          fontWeight: "bold",
          cursor:
            isSubmitting || isPending || isConfirming
              ? "not-allowed"
              : "pointer",
        }}
      >
        {isConfirming
          ? "Confirming..."
          : isPending
            ? "Signing..."
            : isSubmitting
              ? "Publishing..."
              : "Publish Post"}
      </button>

      {hash && (
        <div style={{ marginTop: "1rem", fontSize: "0.85rem", opacity: 0.7 }}>
          Transaction: {hash.slice(0, 10)}...{hash.slice(-8)}
        </div>
      )}
    </form>
  );
}

function App() {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const count = usePostCount();
  const [refreshKey, setRefreshKey] = useState(0);

  if (!BLOG_ADDRESS) {
    return (
      <div className="error">
        Set VITE_BLOG_CONTRACT in .env (e.g. from deploy script output).
      </div>
    );
  }

  return (
    <>
      <header>
        <h1>Blog</h1>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          {isConnected && address ? (
            <>
              <span className="address">
                {address.slice(0, 6)}…{address.slice(-4)}
              </span>
              <button
                type="button"
                className="connect-btn"
                onClick={() => disconnect()}
              >
                Disconnect
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="connect-btn"
                disabled={isPending}
                onClick={() => connect({ connector: connectors[0] })}
              >
                {isPending ? "Connecting…" : "Connect Wallet"}
              </button>
              <span style={{ fontSize: "0.85rem", opacity: 0.7 }}>
                (connect to create posts)
              </span>
            </>
          )}
        </div>
      </header>

      {isConnected && (
        <CreatePostForm onSuccess={() => setRefreshKey((k) => k + 1)} />
      )}

      {count === 0 ? (
        <p className="empty">
          No posts yet.{" "}
          {isConnected
            ? "Create your first post above!"
            : "Connect your wallet to create posts."}
        </p>
      ) : (
        <ul className="post-list" key={refreshKey}>
          {Array.from({ length: count }, (_, i) => (
            <PostCard key={i} tokenId={i} />
          ))}
        </ul>
      )}
    </>
  );
}

export default App;
