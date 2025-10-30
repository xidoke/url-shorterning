# Section 1.3: TurboRepo Configuration - Deep Dive

> **Reading Time**: ~25 minutes
> **Difficulty**: ⭐⭐⭐ Intermediate
> **Prerequisites**: [Section 1.2 - pnpm Workspaces (Deep Dive)](./02-pnpm-setup.md)
> **Key Concepts**: Hash-based caching, task graphs, daemon process, remote caching

---

## 📖 Overview

This section covers TurboRepo's complete architecture - from task orchestration to hash-based caching internals, daemon process, and remote caching setup.

### What We'll Cover

1. TurboRepo architecture and design philosophy
2. Complete task configuration reference
3. Hash-based caching internals
4. Cache storage format and compression
5. Daemon process and IPC
6. Dependency graph construction
7. Remote caching setup and protocols
8. Performance optimization techniques
9. Debugging and troubleshooting

---

## 🎯 The Problem (Technical Analysis)

### Build Time Complexity

**Without TurboRepo:**

```bash
# Naive approach: Build sequentially
for pkg in packages/*; do
  cd $pkg && npm run build
done

# Problems:
# 1. Sequential (no parallelism)
# 2. No incremental builds (always full rebuild)
# 3. No caching (rebuild even if nothing changed)
# 4. Manual dependency ordering
```

**Time Complexity:**
```
T = Σ(build_time_i) for all packages
  = T_database + T_types + T_auth + ... + T_api
  = 45 seconds (even if nothing changed!)
```

**With TurboRepo:**

```
# Best case (cache hit):
T = 0.1s (restore from cache)

# Incremental (one file changed):
T = Σ(build_time_i) for affected packages only
  = T_types + T_auth + T_api = 15s
```

**Improvement**: 450x faster on cache hit, 3x faster on incremental build

---

## 💡 TurboRepo Architecture

### Core Components

```
┌─────────────────────────────────────────────┐
│           TurboRepo CLI                     │
└──────────────────┬──────────────────────────┘
                   │
        ┌──────────┴──────────┐
        ▼                     ▼
┌──────────────┐      ┌──────────────┐
│   Daemon     │◄────►│  Task Graph  │
│  (IPC/gRPC)  │      │   Builder    │
└──────┬───────┘      └──────┬───────┘
       │                     │
       ▼                     ▼
┌──────────────┐      ┌──────────────┐
│Cache Manager │      │   Executor   │
│  (Local +    │      │  (Parallel)  │
│   Remote)    │      │              │
└──────────────┘      └──────────────┘
```

**Component Responsibilities:**

1. **CLI**: User interface, command parsing
2. **Daemon**: Background process for fast startups
3. **Task Graph**: Dependency resolution and ordering
4. **Cache Manager**: Hash computation, cache lookup/store
5. **Executor**: Parallel task execution

---

## 🏗️ Complete Configuration Reference

### The `turbo.json` File

**Our Configuration:**

```json
{
  "$schema": "https://turborepo.com/schema.json",
  "ui": "tui",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "inputs": ["$TURBO_DEFAULT$", ".env*"],
      "outputs": [".next/**", "!.next/cache/**"]
    },
    "check-types": {
      "dependsOn": ["^check-types"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "test:e2e": {
      "dependsOn": ["^build"],
      "cache": false
    }
  }
}
```

### Configuration Fields Deep Dive

#### `"$schema"`

```json
{
  "$schema": "https://turborepo.com/schema.json"
}
```

**Purpose**: JSON schema for IDE autocompletion and validation

**How it works:**
- IDE fetches schema from URL
- Validates turbo.json structure
- Provides autocomplete for field names
- Shows inline documentation

#### `"ui": "tui"`

**Options:**
- `"tui"` - Terminal UI (default, colorful, interactive)
- `"stream"` - Stream logs (better for CI)

**Example output difference:**

```bash
# TUI (fancy):
✓ @xidoke/database:build [████████████] 3.2s

# Stream (plain):
@xidoke/database:build: Building...
@xidoke/database:build: Done in 3.2s
```

#### `"dependsOn"`

**Syntax variants:**

```json
{
  "dependsOn": ["^build"]        // Dependencies first
  "dependsOn": ["build"]         // Same package first
  "dependsOn": ["^build", "lint"] // Combo
}
```

**The `^` operator:**
- **WITH `^`**: Run in dependencies first (topological order)
- **WITHOUT `^`**: Run in current package first (sequential)

**Example:**

```json
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"]  // Build deps → then build this
    },
    "test": {
      "dependsOn": ["build"]   // Build this → then test this
    }
  }
}
```

**Execution for `packages/auth`:**

```
turbo run test --filter=@xidoke/auth

Step 1: dependsOn ["^build"] for build task
  → Build @xidoke/database (dependency)
  → Build @xidoke/types (dependency)

Step 2: Run build task for @xidoke/auth
  → Build @xidoke/auth

Step 3: dependsOn ["build"] for test task
  → Already built in Step 2

Step 4: Run test task for @xidoke/auth
  → Test @xidoke/auth
```

#### `"inputs"`

**Special values:**

```json
{
  "inputs": [
    "$TURBO_DEFAULT$",    // Default: all files (src, configs)
    ".env*",              // Explicit: .env files
    "!**/*.test.ts",      // Exclude: test files
    "schema.prisma"       // Include: specific file
  ]
}
```

**`$TURBO_DEFAULT$` includes:**
- Source files: `src/**`, `lib/**`
- Config files: `package.json`, `tsconfig.json`
- Lock files: `pnpm-lock.yaml`

**Excludes by default:**
- `node_modules/**`
- `.git/**`
- Build outputs: `dist/**`, `.next/**`

**Why this matters:**

```typescript
// If only test file changes:
src/index.ts         // ← No change
src/auth.test.ts     // ← Changed

// With "!**/*.test.ts" in inputs:
// → Hash unchanged
// → Cache hit!
// → No rebuild needed
```

#### `"outputs"`

**Glob patterns:**

```json
{
  "outputs": [
    "dist/**",              // Include everything in dist/
    ".next/**",             // Include Next.js build
    "!.next/cache/**",      // Exclude Next.js cache
    "coverage/lcov.info"    // Specific file
  ]
}
```

**Cache storage:**
- TurboRepo compresses outputs into `.tar.zst` archive
- Stores in `.turbo/cache/{hash}.tar.zst`
- Restores by extracting archive

#### `"cache"`

```json
{
  "cache": true,   // Cache outputs (default)
  "cache": false   // Don't cache (for dev, watch modes)
}
```

**When to disable:**
- Development servers (`dev`, `start`)
- Watch modes (never exit, cache never saves)
- Tasks with side effects (database seeds)

#### `"persistent"`

```json
{
  "persistent": true   // Task doesn't exit
}
```

**Examples:**
- Dev servers: `nest start --watch`
- Watch modes: `tsc --watch`
- Long-running processes

**What TurboRepo does:**
- Doesn't wait for task to complete
- Keeps task running in background
- Kills on `Ctrl+C`

---

## 💾 Hash-Based Caching Internals

### Cache Key Computation

**Algorithm:**

```typescript
function computeCacheKey(task: Task): string {
  const inputs = {
    // 1. Task definition
    taskName: task.name,
    command: task.command,

    // 2. File hashes
    files: hashFiles(task.inputs),

    // 3. Dependencies
    dependencies: task.dependencies.map(dep =>
      readPackageJson(dep).version
    ),

    // 4. Environment
    env: filterEnv(task.env),

    // 5. Outputs (ensures different tasks don't collide)
    outputs: task.outputs,
  };

  return sha256(JSON.stringify(inputs));
}
```

**Example computation:**

```bash
# Inputs for packages/auth:build
{
  "taskName": "build",
  "command": "tsc --build",
  "files": {
    "src/index.ts": "abc123...",
    "src/auth.ts": "def456...",
    "package.json": "ghi789...",
    "tsconfig.json": "jkl012..."
  },
  "dependencies": {
    "@xidoke/database": "0.0.1",
    "@xidoke/types": "0.0.1"
  },
  "env": {},
  "outputs": ["dist/**"]
}

Hash: sha256(above) = "05dddd6da4116d3e"
```

**Cache lookup:**

```bash
# 1. Compute hash
hash = "05dddd6da4116d3e"

# 2. Check cache
if exists(".turbo/cache/${hash}.tar.zst"):
  # Cache hit!
  extract(".turbo/cache/${hash}.tar.zst", "dist/")
  return "CACHED"
else:
  # Cache miss
  run_task()
  compress("dist/", ".turbo/cache/${hash}.tar.zst")
  return "SUCCESS"
```

### Cache Storage Format

**Directory structure:**

```
.turbo/
├── cache/
│   ├── 05dddd6da4116d3e.tar.zst      ← Compressed outputs
│   ├── 05dddd6da4116d3e-meta.json    ← Metadata
│   ├── 17786eb524dd1a67.tar.zst
│   └── 17786eb524dd1a67-meta.json
├── daemon/
│   └── turbo.sock                     ← Unix socket for IPC
└── preferences/
    └── tui.json                       ← UI preferences
```

**Metadata file format:**

```json
// .turbo/cache/05dddd6da4116d3e-meta.json
{
  "hash": "05dddd6da4116d3e",
  "duration": 3200,              // ms
  "exitCode": 0,
  "outputs": ["dist/**"],
  "timestamp": 1698508800000
}
```

**Archive compression:**

```bash
# TurboRepo uses zstd compression:
$ file .turbo/cache/05dddd6da4116d3e.tar.zst
.turbo/cache/05dddd6da4116d3e.tar.zst: Zstandard compressed data

# Compression ratio:
dist/ folder:    15 MB (uncompressed)
.tar.zst:       338 KB (compressed)
Ratio:          44x smaller!
```

**Why zstd?**
- Fast compression (~500 MB/s)
- Good compression ratio (better than gzip)
- Fast decompression (~1500 MB/s)
- Native to Rust (TurboRepo implementation language)

---

## 🔄 Daemon Process

### What is the Daemon?

**Without daemon:**
```bash
$ time turbo run build
# Cold start: 2.5s (loading Node.js, parsing config, etc.)
```

**With daemon:**
```bash
$ time turbo run build
# Warm start: 0.3s (daemon already running!)
```

**The daemon:**
- Long-running background process
- Starts on first `turbo` command
- Persists between commands
- Handles file watching, cache management
- Communicates via gRPC (Unix socket)

### Daemon Lifecycle

```bash
# Start daemon (automatic)
$ turbo run build
# Daemon starts if not running

# Check daemon status
$ turbo daemon status
# Running: PID 12345, uptime 2h 34m

# Stop daemon
$ turbo daemon stop

# Clean restart
$ turbo daemon clean
```

### Communication Protocol

**IPC via Unix Socket:**

```
Client (turbo CLI)
     ↓
Unix Socket: .turbo/daemon/turbo.sock
     ↓
Daemon (background process)
     ↓
- File watching
- Cache lookup
- Task execution
     ↓
Response to client
```

**Protocol**: gRPC (Google Remote Procedure Call)

**Message example:**

```protobuf
message RunRequest {
  repeated string tasks = 1;
  map<string, string> env = 2;
  bool force = 3;
}

message RunResponse {
  repeated TaskResult results = 1;
  int64 duration_ms = 2;
}
```

---

## 📊 Task Graph Construction

### Dependency Resolution

**Given packages:**

```
packages/database    (no deps)
packages/types       (no deps)
packages/auth        (deps: database, types)
packages/rate-limit  (deps: types)
apps/api             (deps: auth, database, types, rate-limit)
```

**Graph construction:**

```typescript
// Build dependency graph
graph = {
  'database': [],
  'types': [],
  'auth': ['database', 'types'],
  'rate-limit': ['types'],
  'api': ['auth', 'database', 'types', 'rate-limit']
};

// Topological sort
order = ['database', 'types', 'auth', 'rate-limit', 'api'];

// Execution plan (with parallelism):
Wave 1: ['database', 'types']         // Parallel (no deps)
Wave 2: ['auth', 'rate-limit']        // Parallel (deps satisfied)
Wave 3: ['api']                       // Sequential (needs Wave 2)
```

**Visualization:**

```
database ──┐
           ├──> auth ──┐
types ────┼──────────┐ │
          │          ├─┴─> api
          └──> rate-limit
```

### Cycle Detection

**Problem: Circular dependency**

```json
// packages/auth/package.json
{
  "dependencies": {
    "@xidoke/api": "workspace:*"  // ❌
  }
}

// apps/api/package.json
{
  "dependencies": {
    "@xidoke/auth": "workspace:*"
  }
}
```

**Detection:**

```typescript
function detectCycle(graph: Graph): string[] | null {
  const visited = new Set();
  const stack = new Set();

  function dfs(node: string): string[] | null {
    if (stack.has(node)) {
      // Cycle found!
      return [node];
    }
    if (visited.has(node)) return null;

    visited.add(node);
    stack.add(node);

    for (const dep of graph[node]) {
      const cycle = dfs(dep);
      if (cycle) {
        cycle.push(node);
        return cycle;
      }
    }

    stack.delete(node);
    return null;
  }

  for (const node of Object.keys(graph)) {
    const cycle = dfs(node);
    if (cycle) return cycle.reverse();
  }

  return null;
}
```

**TurboRepo Error:**

```bash
$ turbo run build

ERROR: Circular dependency detected:
  @xidoke/auth → @xidoke/api → @xidoke/auth

Cannot determine build order!
```

---

## 🌐 Remote Caching

### Local vs Remote Cache

**Local cache:**
- Stored in `.turbo/cache/`
- Per-developer machine
- Lost on `rm -rf .turbo`

**Remote cache:**
- Shared across team & CI
- Persistent (survives machine changes)
- Faster onboarding (new dev gets instant cache hits)

### Vercel Remote Cache Setup

**Step 1: Login**

```bash
$ turbo login
# Opens browser for Vercel OAuth
# Stores token in ~/.turbo/config.json
```

**Step 2: Link Repository**

```bash
$ turbo link
? Link to existing project or create new one? existing
? Select team: My Team
? Select project: url-shortener

✓ Linked to url-shortener (team: my-team)
```

**Step 3: Verify**

```bash
$ turbo run build

 Tasks:    4 successful, 4 total
 Cached:   0 successful, 0 total
 Remote:   0 successful, 0 total  ← No remote hits yet

# Uploads cache to Vercel
✓ Uploaded 4 cache artifacts
```

**Step 4: Teammate Builds**

```bash
# Teammate on different machine:
$ turbo run build

 Tasks:    4 successful, 4 total
 Cached:   4 successful, 4 total
 Remote:   4 successful, 4 total  ← All from remote cache!
 Time:     0.5s >>> FULL TURBO

# Downloads from Vercel, no local rebuild needed!
```

### Remote Cache Protocol

**Upload flow:**

```
1. Build succeeds locally
     ↓
2. Compress outputs (.tar.zst)
     ↓
3. Compute hash: "abc123def456"
     ↓
4. POST https://vercel.com/api/turborepo/cache
   Headers:
     Authorization: Bearer <token>
     Content-Type: application/octet-stream
   Body: <compressed archive>
     ↓
5. Server stores: s3://cache/abc123def456.tar.zst
```

**Download flow:**

```
1. Compute hash: "abc123def456"
     ↓
2. Check local cache: .turbo/cache/abc123def456.tar.zst
   → Not found
     ↓
3. GET https://vercel.com/api/turborepo/cache/abc123def456
   → 200 OK (cache hit!)
     ↓
4. Download and extract
     ↓
5. Save to local cache (for next time)
```

### Self-Hosted Remote Cache

**Using custom server:**

```json
// turbo.json
{
  "remoteCache": {
    "url": "https://cache.mycompany.com",
    "token": "${TURBO_TOKEN}"
  }
}
```

**Protocol**: REST API with simple endpoints

```
POST   /v8/artifacts/:hash    - Upload cache
GET    /v8/artifacts/:hash    - Download cache
HEAD   /v8/artifacts/:hash    - Check existence
DELETE /v8/artifacts/:hash    - Invalidate
```

**Implementation example** (using S3):

```typescript
// Simplified cache server
app.post('/v8/artifacts/:hash', async (req, res) => {
  const { hash } = req.params;
  const body = req.body;

  // Upload to S3
  await s3.putObject({
    Bucket: 'turborepo-cache',
    Key: `${hash}.tar.zst`,
    Body: body,
    ContentType: 'application/octet-stream'
  });

  res.status(201).send({ ok: true });
});

app.get('/v8/artifacts/:hash', async (req, res) => {
  const { hash } = req.params;

  // Download from S3
  const object = await s3.getObject({
    Bucket: 'turborepo-cache',
    Key: `${hash}.tar.zst`
  });

  res.set('Content-Type', 'application/octet-stream');
  res.send(object.Body);
});
```

---

## 🎯 Performance Optimization

### 1. Minimize Inputs

**Problem:**

```json
{
  "inputs": ["$TURBO_DEFAULT$"]  // Includes everything
}
```

**Solution:**

```json
{
  "inputs": [
    "src/**",           // Only source files
    "!**/*.test.ts",    // Exclude tests
    "!**/*.spec.ts"
  ]
}
```

**Impact**: Fewer files to hash → faster cache key computation

### 2. Optimize Outputs

**Problem:**

```json
{
  "outputs": [".next/**"]  // Includes huge cache folder
}
```

**Solution:**

```json
{
  "outputs": [
    ".next/**",
    "!.next/cache/**"   // Exclude Next.js cache (frequently changing)
  ]
}
```

**Impact**: Smaller archives → faster upload/download

### 3. Use Filters

**Problem:**

```bash
# Builds entire monorepo (slow)
turbo run build
```

**Solution:**

```bash
# Build only what's needed
turbo run build --filter=@xidoke/api...
```

**Impact**: Fewer tasks → faster overall time

### 4. Daemon Warmup

**Tip**: Keep daemon running

```bash
# In ~/.bashrc or ~/.zshrc
alias turbo="turbo daemon start > /dev/null 2>&1; command turbo"
```

**Impact**: 0.3s vs 2.5s startup time

---

## 🐛 Troubleshooting

### Issue 1: Cache Always Misses

**Symptom:**

```bash
$ turbo run build
 Cached:   0 successful, 4 total  ← Never caches!
```

**Debug:**

```bash
# Check what's changing
turbo run build --summarize --dry=json > summary.json

# Inspect hash inputs
cat summary.json | jq '.tasks[0].hash'
```

**Common causes:**
- `.env` file changing (timestamp)
- Git files in inputs (`.git/**`)
- Generated files not in `.gitignore`

**Fix:**

```json
{
  "inputs": [
    "$TURBO_DEFAULT$",
    "!.env.local",      // Exclude local env
    "!**/*.generated.*" // Exclude generated files
  ]
}
```

### Issue 2: Outputs Not Restored

**Symptom:**

```bash
$ turbo run build
 Cached:   4 successful, 4 total  ← Says cached
$ ls dist/
ls: dist/: No such file  ← But outputs missing!
```

**Cause**: Outputs not specified or wrong pattern

**Fix:**

```json
{
  "outputs": [
    "dist/**",       // Match actual output folder
    "build/**"       // Include all output locations
  ]
}
```

### Issue 3: Daemon Issues

**Symptom:**

```bash
$ turbo run build
Error: Failed to connect to daemon
```

**Fix:**

```bash
# Kill daemon
turbo daemon stop

# Clean state
rm -rf .turbo/daemon

# Restart
turbo run build
```

---

## ✅ Verification Checklist

```bash
# 1. TurboRepo installed
turbo --version
# ✅ 2.5.8

# 2. Configuration valid
turbo run build --dry
# ✅ No errors

# 3. Cache working
turbo run build && turbo run build
# ✅ Second run shows "FULL TURBO"

# 4. Remote cache (if setup)
turbo run build
# ✅ Shows "Remote: X successful"

# 5. Daemon running
turbo daemon status
# ✅ Running: PID 12345
```

---

## 🔗 References

### Internal
- **Configuration**: [`/turbo.json`](../../../../turbo.json)
- **Cache**: `/.turbo/cache/` - Local cache storage
- **Scripts**: [`/package.json`](../../../../package.json#L6) - turbo run commands

### External
- **TurboRepo Docs**: [Official Documentation](https://turbo.build/repo/docs)
- **Configuration**: [turbo.json Reference](https://turbo.build/repo/docs/reference/configuration)
- **Remote Caching**: [Setup Guide](https://turbo.build/repo/docs/core-concepts/remote-caching)
- **gRPC Protocol**: [gRPC Docs](https://grpc.io/docs/)
- **Zstandard**: [Compression Algorithm](https://github.com/facebook/zstd)

---

## ➡️ Next Steps

**Immediate Next Section**: [1.4 - Package Boundaries](./04-package-boundaries.md)

Now that we have intelligent caching and task orchestration, we need to organize our packages properly.

---

**Section Status**: ✅ Complete
**Part**: Part I - Foundation Architecture
**Topic**: 1. Repository Organization
**Last Updated**: 2025-10-28
**Word Count**: ~4,500 words
**Next**: [Section 1.4 - Package Boundaries](./04-package-boundaries.md)
