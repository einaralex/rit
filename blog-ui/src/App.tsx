import { useState, useEffect } from "react";
import {
  useAccount,
  useConnect,
  useDisconnect,
  useWriteContract,
  useWaitForTransactionReceipt,
  useChainId,
  useSwitchChain,
} from "wagmi";
import { useReadContract } from "wagmi";
import { BLOG_ABI, BLOG_ADDRESS } from "./contracts";

// Determine target chain based on environment
const TARGET_CHAIN_ID = import.meta.env.VITE_CHAIN_ID ? parseInt(import.meta.env.VITE_CHAIN_ID) : 1;

function usePostCount() {
  const { data } = useReadContract({
    abi: BLOG_ABI,
    address: BLOG_ADDRESS,
    functionName: "nextTokenId",
    chainId: TARGET_CHAIN_ID,
  });
  return data !== undefined ? Number(data) : 0;
}

function PostCard({
  tokenId,
  onDelete,
  showDelete,
  filterTags,
}: {
  tokenId: number;
  showDelete: boolean;
  onDelete?: () => void;
  filterTags?: string[];
}) {
  const { address } = useAccount();
  const uri = useReadContract({
    abi: BLOG_ABI,
    address: BLOG_ADDRESS,
    functionName: "tokenURI",
    args: [BigInt(tokenId)],
    chainId: TARGET_CHAIN_ID,
  });
  const { data: postOwner } = useReadContract({
    abi: BLOG_ABI,
    address: BLOG_ADDRESS,
    functionName: "ownerOf",
    args: [BigInt(tokenId)],
    chainId: TARGET_CHAIN_ID,
  });
  const { writeContract: deleteWriteContract, isPending: isDeleting } =
    useWriteContract();
  const [metadata, setMetadata] = useState<{
    name?: string;
    description?: string;
    image?: string;
    external_url?: string;
    attributes?: Array<{ trait_type: string; value: any }>;
  } | null>(null);
  const [isDeleted, setIsDeleted] = useState(false);

  // Get created_at from metadata
  const createdAt = metadata?.attributes?.find(attr => attr.trait_type === "created_at")?.value;
  const readableDate = createdAt
    ? new Date(createdAt * 1000).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      })
    : "";

  // Extract tags from event data stored in metadata
  const extractTags = () => {
    try {
      // Tags are stored in a string format in attributes
      const tagsAttr = metadata?.attributes?.find(attr => attr.trait_type === "tags");
      if (tagsAttr && tagsAttr.value) {
        // The value might be a JSON string or already parsed
        const tagsData = typeof tagsAttr.value === 'string' ? JSON.parse(tagsAttr.value) : tagsAttr.value;
        if (Array.isArray(tagsData)) {
          return tagsData as string[][];
        }
      }
    } catch (e) {
      console.error('Error parsing tags:', e);
    }
    return [];
  };

  const tags = extractTags();
  const topicTags = tags.filter(tag => tag[0] === "t").map(tag => tag[1]);
  const referenceTags = tags.filter(tag => tag[0] === "r").map(tag => tag[1]);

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



  // Check if post was deleted (no owner)
  useEffect(() => {
    if (uri.error || (uri.data === undefined && !uri.isLoading)) {
      setIsDeleted(true);
    }
  }, [uri.error, uri.data, uri.isLoading]);

  const name = metadata?.name ?? `Post #${tokenId}`;
  const content = metadata?.description ?? (uri.data ? "…" : "—");
  const isOwner =
    address && postOwner && address.toLowerCase() === postOwner.toLowerCase();

  const handleDelete = () => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
      return;
    }

    deleteWriteContract(
      {
        address: BLOG_ADDRESS!,
        abi: BLOG_ABI,
        functionName: "deletePost",
        args: [BigInt(tokenId)],
      },
      {
        onSuccess: () => {
          setIsDeleted(true);
          if (onDelete) onDelete();
        },
      },
    );
  };

  // Don't render deleted posts
  if (isDeleted) {
    return null;
  }

  // Filter by tags if specified (must match ALL tags)
  if (filterTags && filterTags.length > 0) {
    const hasAllTags = filterTags.every(tag => topicTags.includes(tag));
    if (!hasAllTags) {
      return null;
    }
  }

  return (
    <li className="post-card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "start",
        }}
      >
        <h2 style={{ margin: 0 }}>{name}</h2>
        {showDelete && isOwner && onDelete && (
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            style={{
              padding: "0.5rem 1rem",
              background: "#ff6b6b",
              color: "#fff",
              border: "none",
              borderRadius: "4px",
              cursor: isDeleting ? "not-allowed" : "pointer",
              fontSize: "0.85rem",
              opacity: isDeleting ? 0.5 : 1,
            }}
            title="Delete this post"
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </button>
        )}
      </div>
      <div className="content" style={{ marginTop: "0.5rem" }}>
        {content}
      </div>
      {metadata?.image && (
        <div style={{ marginTop: "1rem" }}>
          <img
            src={metadata.image}
            alt={name}
            style={{
              maxWidth: "100%",
              borderRadius: "4px",
              border: "1px solid #444",
            }}
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        </div>
      )}
      {metadata?.external_url && (
        <div style={{ marginTop: "0.5rem" }}>
          <a
            href={metadata.external_url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: "#4a9eff",
              textDecoration: "none",
              fontSize: "0.9rem",
            }}
          >
            🔗 {metadata.external_url}
          </a>
        </div>
      )}
      {topicTags.length > 0 && (
        <div style={{ marginTop: "1rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {topicTags.map((tag, i) => (
            <span
              key={i}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent('filterTag', { detail: tag }));
              }}
              style={{
                padding: "0.25rem 0.75rem",
                background: "#2a2a2a",
                border: "1px solid #444",
                borderRadius: "12px",
                fontSize: "0.85rem",
                color: "#4a9eff",
                cursor: "pointer",
                transition: "background 0.2s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#333";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "#2a2a2a";
              }}
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
      {referenceTags.length > 0 && (
        <div style={{ marginTop: "1rem", borderLeft: "3px solid #555", paddingLeft: "1rem" }}>
          <div style={{ fontSize: "0.85rem", fontWeight: "bold", marginBottom: "0.5rem", opacity: 0.7 }}>
            References
          </div>
          {referenceTags.map((ref, idx) => (
            <div key={idx} style={{ marginBottom: "0.25rem" }}>
              <a
                href={ref}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: "#4a9eff",
                  textDecoration: "none",
                  fontSize: "0.85rem",
                  wordBreak: "break-all",
                }}
              >
                [{idx + 1}] {ref}
              </a>
            </div>
          ))}
        </div>
      )}
      <div className="meta" style={{ marginTop: "0.5rem" }}>
        {readableDate || `Post #${tokenId}`}
        {showDelete && isOwner && (
          <span style={{ marginLeft: "0.5rem", opacity: 0.7 }}>
            (your post)
          </span>
        )}
      </div>
    </li>
  );
}

function CreatePostForm({ onSuccess }: { onSuccess: () => void }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [topics, setTopics] = useState("");
  const [links, setLinks] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [quickTags, setQuickTags] = useState({
    music: false,
    words: false,
    rad: false,
    btc: false,
    dev: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const { address } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const { data: nextTokenId } = useReadContract({
    abi: BLOG_ABI,
    address: BLOG_ADDRESS,
    functionName: "nextTokenId",
    chainId: TARGET_CHAIN_ID,
  });
  const { data: isWriter } = useReadContract({
    abi: BLOG_ABI,
    address: BLOG_ADDRESS,
    functionName: "isWriter",
    args: address ? [address] : ["0x0000000000000000000000000000000000000000"],
    chainId: TARGET_CHAIN_ID,
    query: {
      enabled: !!address,
    },
  });
  const { writeContract, data: hash, isPending, isError } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const canPost = address && isWriter;
  const isWrongNetwork = chainId !== TARGET_CHAIN_ID;

  useEffect(() => {
    if (isSuccess) {
      setTitle("");
      setContent("");
      setTopics("");
      setLinks("");
      setImageUrl("");
      setExternalUrl("");
      setQuickTags({ music: false, words: false, rad: false, btc: false, dev: false });
      setError("");
      setIsSubmitting(false);
      onSuccess();
    }
  }, [isSuccess, onSuccess]);

  useEffect(() => {
    if (isError) {
      setError("Transaction failed. Make sure you are a writer.");
      setIsSubmitting(false);
    }
  }, [isError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    if (!canPost) {
      setError("Only writers can create posts");
      return;
    }
    if (isWrongNetwork) {
      setError(`Please switch to ${TARGET_CHAIN_ID === 31337 ? "Anvil (localhost)" : "Ethereum Mainnet"}`);
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      // Create ERC-7847 event data
      const created_at = Math.floor(Date.now() / 1000);
      const kind = 1;

      // Build tags array
      let parsedTags: string[][] = [];

      // Add quick tags
      if (quickTags.music) parsedTags.push(["t", "music"]);
      if (quickTags.words) parsedTags.push(["t", "words"]);
      if (quickTags.rad) parsedTags.push(["t", "rad"]);
      if (quickTags.btc) parsedTags.push(["t", "btc"]);
      if (quickTags.dev) parsedTags.push(["t", "dev"]);

      // Parse topics (comma-separated)
      if (topics.trim()) {
        const topicList = topics.split(",").map(t => t.trim()).filter(t => t);
        topicList.forEach(topic => {
          parsedTags.push(["t", topic]);
        });
      }

      // Parse links (comma-separated)
      if (links.trim()) {
        const linkList = links.split(",").map(l => l.trim()).filter(l => l);
        linkList.forEach(link => {
          parsedTags.push(["r", link]);
        });
      }

      // Create metadata with data URI
      const metadata: any = {
        name: title,
        description: content,
        attributes: [
          { trait_type: "created_at", value: created_at },
          { trait_type: "kind", value: kind },
          { trait_type: "content", value: content },
          { trait_type: "tags", value: JSON.stringify(parsedTags) },
        ],
      };

      // Add optional fields
      if (imageUrl.trim()) {
        metadata.image = imageUrl;
      }
      if (externalUrl.trim()) {
        metadata.external_url = externalUrl;
      }

      const metadataJson = JSON.stringify(metadata);
      const base64 = btoa(unescape(encodeURIComponent(metadataJson)));
      const uri = `data:application/json;base64,${base64}`;

      // Simple values for on-chain event (no crypto signing in browser)
      const id = `0x${"0".repeat(64)}` as `0x${string}`;
      const pubkey = `0x${"0".repeat(64)}` as `0x${string}`;
      const sig = "0".repeat(128);
      const tagsJson = JSON.stringify(parsedTags);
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

  if (!canPost && address) {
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
          Only writers can create posts. Ask the admin to add you as a writer.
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

      {isWrongNetwork && (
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
          ⚠️ Wrong network! Please switch to{" "}
          {TARGET_CHAIN_ID === 31337 ? "Anvil (localhost)" : "Ethereum Mainnet"}
          <button
            type="button"
            onClick={() => switchChain({ chainId: TARGET_CHAIN_ID })}
            style={{
              marginLeft: "1rem",
              padding: "0.25rem 0.75rem",
              background: "#ff6b6b",
              color: "#fff",
              border: "1px solid #fff",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            Switch Network
          </button>
        </div>
      )}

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

      <div style={{ marginBottom: "1rem" }}>
        <label
          style={{
            display: "block",
            marginBottom: "0.5rem",
            fontWeight: "bold",
          }}
        >
          Quick Tags
        </label>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              padding: "0.5rem 1rem",
              background: quickTags.music ? "#4a9eff" : "#1a1a1a",
              border: "1px solid #444",
              borderRadius: "4px",
              cursor: "pointer",
              userSelect: "none",
            }}
          >
            <input
              type="checkbox"
              checked={quickTags.music}
              onChange={(e) =>
                setQuickTags({ ...quickTags, music: e.target.checked })
              }
              style={{ marginRight: "0.5rem" }}
            />
            🎵 Music
          </label>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              padding: "0.5rem 1rem",
              background: quickTags.words ? "#4a9eff" : "#1a1a1a",
              border: "1px solid #444",
              borderRadius: "4px",
              cursor: "pointer",
              userSelect: "none",
            }}
          >
            <input
              type="checkbox"
              checked={quickTags.words}
              onChange={(e) =>
                setQuickTags({ ...quickTags, words: e.target.checked })
              }
              style={{ marginRight: "0.5rem" }}
            />
            📝 Words
          </label>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              padding: "0.5rem 1rem",
              background: quickTags.rad ? "#4a9eff" : "#1a1a1a",
              border: "1px solid #444",
              borderRadius: "4px",
              cursor: "pointer",
              userSelect: "none",
            }}
          >
            <input
              type="checkbox"
              checked={quickTags.rad}
              onChange={(e) =>
                setQuickTags({ ...quickTags, rad: e.target.checked })
              }
              style={{ marginRight: "0.5rem" }}
            />
            ⚡ Rad
          </label>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              padding: "0.5rem 1rem",
              background: quickTags.btc ? "#4a9eff" : "#1a1a1a",
              border: "1px solid #444",
              borderRadius: "4px",
              cursor: "pointer",
              userSelect: "none",
            }}
          >
            <input
              type="checkbox"
              checked={quickTags.btc}
              onChange={(e) =>
                setQuickTags({ ...quickTags, btc: e.target.checked })
              }
              style={{ marginRight: "0.5rem" }}
            />
            ₿ BTC
          </label>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              padding: "0.5rem 1rem",
              background: quickTags.dev ? "#4a9eff" : "#1a1a1a",
              border: "1px solid #444",
              borderRadius: "4px",
              cursor: "pointer",
              userSelect: "none",
            }}
          >
            <input
              type="checkbox"
              checked={quickTags.dev}
              onChange={(e) =>
                setQuickTags({ ...quickTags, dev: e.target.checked })
              }
              style={{ marginRight: "0.5rem" }}
            />
            💻 DEV
          </label>
        </div>
      </div>

      <div style={{ marginBottom: "1rem" }}>
        <label
          style={{
            display: "block",
            marginBottom: "0.5rem",
            fontWeight: "bold",
          }}
        >
          Image URL (optional)
        </label>
        <input
          type="text"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="https://example.com/image.png"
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
          External URL (optional)
        </label>
        <input
          type="text"
          value={externalUrl}
          onChange={(e) => setExternalUrl(e.target.value)}
          placeholder="https://example.com"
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
          Topics (optional)
        </label>
        <input
          type="text"
          value={topics}
          onChange={(e) => setTopics(e.target.value)}
          placeholder="blockchain, ethereum, defi"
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
        <div
          style={{ fontSize: "0.75rem", opacity: 0.6, marginTop: "0.25rem" }}
        >
          Comma-separated topics (e.g., blockchain, ethereum, defi)
        </div>
      </div>

      <div style={{ marginBottom: "1rem" }}>
        <label
          style={{
            display: "block",
            marginBottom: "0.5rem",
            fontWeight: "bold",
          }}
        >
          Links (optional)
        </label>
        <input
          type="text"
          value={links}
          onChange={(e) => setLinks(e.target.value)}
          placeholder="https://github.com/project, https://example.com"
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
        <div
          style={{ fontSize: "0.75rem", opacity: 0.6, marginTop: "0.25rem" }}
        >
          Comma-separated URLs (e.g., https://github.com/project, https://example.com)
        </div>
      </div>

      <button
        type="submit"
        disabled={
          isSubmitting ||
          isPending ||
          isConfirming ||
          !title.trim() ||
          isWrongNetwork
        }
        style={{
          padding: "0.75rem 1.5rem",
          background:
            isSubmitting || isPending || isConfirming || isWrongNetwork
              ? "#444"
              : "#4a9eff",
          color: "#fff",
          border: "none",
          borderRadius: "4px",
          fontSize: "1rem",
          fontWeight: "bold",
          cursor:
            isSubmitting || isPending || isConfirming || isWrongNetwork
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

function FrontPage() {
  const count = usePostCount();
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  useEffect(() => {
    const handleFilterTag = (e: Event) => {
      const customEvent = e as CustomEvent;
      const tag = customEvent.detail;
      setSelectedTags((prev) => {
        if (prev.includes(tag)) {
          return prev; // Already selected
        }
        return [...prev, tag];
      });
    };
    window.addEventListener('filterTag', handleFilterTag);
    return () => window.removeEventListener('filterTag', handleFilterTag);
  }, []);

  const removeTag = (tagToRemove: string) => {
    setSelectedTags((prev) => prev.filter((tag) => tag !== tagToRemove));
  };

  return (
    <>
      <header>
        <h1>Blog</h1>
      </header>

        <div style={{ marginBottom: "1rem", minHeight: '38px' }}>
      {selectedTags.length > 0 && (
        <div style={{ marginBottom: "1rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {selectedTags.map((tag) => (
            <span
              key={tag}
              onClick={() => removeTag(tag)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.4rem 0.8rem",
                background: "#4a9eff",
                color: "#fff",
                border: "none",
                borderRadius: "12px",
                fontSize: "0.85rem",
                cursor: "pointer",
              }}
            >
              #{tag}
              <span style={{ fontSize: "1rem", fontWeight: "bold" }}>×</span>
            </span>
          ))}
        </div>
      )}
        </div>

      {count === 0 ? (
        <p className="empty">No posts yet.</p>
      ) : (
        <ul className="post-list">
          {/* Reverse order - latest first */}
          {Array.from({ length: count }, (_, i) => count - 1 - i).map((tokenId) => (
            <PostCard
              key={tokenId}
              tokenId={tokenId}
              showDelete={false}
              filterTags={selectedTags}
            />
          ))}
        </ul>
      )}
    </>
  );
}

function Dashboard({ onNavigateToFront }: { onNavigateToFront: () => void }) {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending: connectPending } = useConnect();
  const { disconnect } = useDisconnect();
  const count = usePostCount();
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <>
      <header>
        <h1>Dashboard</h1>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <button
            type="button"
            onClick={onNavigateToFront}
            style={{
              padding: "0.5rem 1rem",
              background: "#2a2a2a",
              color: "#fff",
              border: "1px solid #444",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            ← Back to Blog
          </button>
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
            <button
              type="button"
              className="connect-btn"
              disabled={connectPending}
              onClick={() => connect({ connector: connectors[0] })}
            >
              {connectPending ? "Connecting…" : "Connect Wallet"}
            </button>
          )}
        </div>
      </header>

      {!isConnected ? (
        <div
          style={{
            padding: "2rem",
            background: "#2a2a2a",
            borderRadius: "8px",
            textAlign: "center",
          }}
        >
          <h2>Connect Your Wallet</h2>
          <p>Connect your wallet to create and manage posts.</p>
          <button
            type="button"
            className="connect-btn"
            disabled={connectPending}
            onClick={() => connect({ connector: connectors[0] })}
            style={{
              marginTop: "1rem",
              padding: "1rem 2rem",
              background: "#4a9eff",
              color: "#fff",
              border: "none",
              borderRadius: "4px",
              fontSize: "1rem",
              fontWeight: "bold",
              cursor: connectPending ? "not-allowed" : "pointer",
            }}
          >
            {connectPending ? "Connecting…" : "Connect Wallet"}
          </button>
        </div>
      ) : (
        <>
          <CreatePostForm onSuccess={() => setRefreshKey((k) => k + 1)} />

          <h2 style={{ marginTop: "2rem", marginBottom: "1rem" }}>Your Posts</h2>
          {count === 0 ? (
            <p className="empty">
              No posts yet. Create your first post above!
            </p>
          ) : (
            <ul className="post-list" key={refreshKey}>
              {/* Reverse order - latest first */}
              {Array.from({ length: count }, (_, i) => count - 1 - i).map((tokenId) => (
                <PostCard
                  key={tokenId}
                  tokenId={tokenId}
                  showDelete={true}
                  onDelete={() => setRefreshKey((k) => k + 1)}
                  filterTags={[]}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

function App() {
  // Check URL path to determine which page to show
  const path = window.location.pathname;
  const isManagePage = path === "/manage" || path === "/manage/";

  if (!BLOG_ADDRESS) {
    return (
      <div className="error">
        Set VITE_BLOG_CONTRACT in .env (e.g. from deploy script output).
      </div>
    );
  }

  return isManagePage ? (
    <Dashboard onNavigateToFront={() => window.location.pathname = "/"} />
  ) : (
    <FrontPage />
  );
}

export default App;
