# Dev vs Preview Mode - Important Differences

## TL;DR

**Problem:** Posts show in preview mode but not in dev mode?  
**Solution:** Restart the dev server after changing `.env`

```bash
# Stop with Ctrl+C, then:
npm run dev
```

## The Two Modes

### Preview Mode (Production Build)
```bash
npm run build && npm run preview
```

- **URL:** http://localhost:4173
- **Build:** Production-optimized
- **Speed:** Faster
- **Env vars:** Read from `.env` at build time
- **Changes:** Need to rebuild to see `.env` changes
- **Recommended for:** Testing the final build

**Pros:**
- Always uses latest `.env` after rebuild
- Closer to production behavior
- Faster performance

**Cons:**
- Need to rebuild for code changes
- Slower feedback loop during development

### Dev Mode (Development Server)
```bash
npm run dev
```

- **URL:** http://localhost:5173
- **Build:** Development mode with HMR (Hot Module Reload)
- **Speed:** Instant code updates
- **Env vars:** Loaded once at server startup
- **Changes:** Code changes hot-reload, but `.env` requires restart
- **Recommended for:** Active development

**Pros:**
- Instant feedback for code changes
- Hot module reloading
- Better debugging experience

**Cons:**
- **Must restart server after changing `.env`**
- Slightly slower than preview

## Why Posts Don't Show in Dev Mode

When you run `npm run dev`, Vite loads environment variables from `.env` **once** when the server starts.

### Scenario:
1. You deploy a contract: `0x5FbDB...`
2. You update `.env`: `VITE_BLOG_CONTRACT=0x5FbDB...`
3. You refresh the browser
4. ❌ **Posts still don't show!**

### Why?
The dev server is still using the **old** environment variables from when it started.

### Fix:
Stop the dev server (Ctrl+C) and restart it:
```bash
npm run dev
```

Now the server loads the new `.env` values.

## When to Use Each Mode

### Use Dev Mode When:
- ✅ Actively coding the UI
- ✅ Making frequent changes to React components
- ✅ Debugging with hot reload
- ✅ Developing new features

**Remember:** Restart after changing `.env`!

### Use Preview Mode When:
- ✅ Testing after contract deployment
- ✅ Verifying production behavior
- ✅ Not actively changing code
- ✅ Sharing with others for testing
- ✅ You keep changing `.env` (contract addresses)

## Complete Workflows

### Development Workflow (Active Coding)
```bash
# Terminal 1: Anvil
anvil

# Terminal 2: Deploy once
forge script script/BlogERC7847.s.sol:DeployBlogERC7847 --rpc-url http://127.0.0.1:8545 --broadcast
# Copy contract address

# Terminal 3: UI
cd blog-ui
echo "VITE_BLOG_CONTRACT=0x..." > .env
npm run dev  # Start dev server

# Make UI code changes - they hot reload automatically!
# If you need to change .env, Ctrl+C and restart: npm run dev
```

### Testing Workflow (After Deployment)
```bash
# Terminal 1: Anvil (already running)

# Terminal 2: Deploy
forge script script/BlogERC7847.s.sol:DeployBlogERC7847 --rpc-url http://127.0.0.1:8545 --broadcast

# Terminal 3: UI
cd blog-ui
echo "VITE_BLOG_CONTRACT=0x..." > .env
npm run build && npm run preview  # Build and preview

# Terminal 4: Publish posts
cd erc7847-utils
export PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
export RPC_URL=http://127.0.0.1:8545
export CONTRACT_ADDRESS=0x...
npx tsx src/cli.ts publish --content "Test" --name "Post"

# Refresh browser at http://localhost:4173 - posts appear!
```

## Troubleshooting

### Posts don't show in dev mode
```bash
# 1. Check .env
cat .env
# Should show: VITE_BLOG_CONTRACT=0x...

# 2. Restart dev server
# Press Ctrl+C
npm run dev

# 3. Hard refresh browser
# Chrome/Firefox: Ctrl+Shift+R (Windows/Linux) or Cmd+Shift+R (Mac)
```

### Posts don't show in preview mode
```bash
# 1. Check .env
cat .env

# 2. Rebuild
npm run build && npm run preview

# 3. Hard refresh browser
```

### How to verify contract address is correct
```bash
# Check what's in .env
cat .env

# Check contract has posts
cast call <ADDRESS_FROM_ENV> "nextTokenId()(uint256)" --rpc-url http://127.0.0.1:8545

# If it returns 0, no posts published yet
# If it returns > 0, posts exist

# Check contract has code
cast code <ADDRESS_FROM_ENV> --rpc-url http://127.0.0.1:8545
# Should return long hex string, not "0x"
```

## Quick Reference

| Action | Dev Mode | Preview Mode |
|--------|----------|--------------|
| Start | `npm run dev` | `npm run build && npm run preview` |
| URL | http://localhost:5173 | http://localhost:4173 |
| Code changes | Auto hot-reload ✅ | Need rebuild ❌ |
| `.env` changes | **Must restart** 🔄 | Need rebuild 🔄 |
| Speed | Fast hot-reload | Faster runtime |
| Production-like | No | Yes ✅ |

## Best Practice

**For everyday use:** Use **preview mode** for this blog project.

Why?
- You're not actively developing the UI constantly
- You're mainly publishing posts and testing
- Contract addresses change (Anvil restarts)
- Preview always works after rebuild

**Save dev mode for:** When you're actually modifying the UI code (React components, styles, etc.)

## Summary

- **Dev mode:** Great for development, but **must restart after `.env` changes**
- **Preview mode:** Always reliable after rebuild, recommended for testing
- **The fix:** Ctrl+C then `npm run dev` (or rebuild for preview)
- **Best practice:** Use preview mode unless actively coding the UI

Now you know why posts appeared in preview but not dev! 🎉