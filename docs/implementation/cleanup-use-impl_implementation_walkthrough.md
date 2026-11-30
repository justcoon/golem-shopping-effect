# Feature Implementation Walkthrough: Cleanup Obsolete `useImpl` Tool Invocation Flag

- **Feature ID / Slug**: `cleanup-use-impl`
- **Date**: 2026-11-30
- **Status**: Ready for Review <!-- Ready for Review | Approved -->

---

## 1. Executive Summary

In Golem 1.6.4, tool client invocation in guest environments was fully fixed, making the temporary `useImpl: true` workaround flag obsolete. This cleanup removed all occurrences of `useImpl` across the codebase, simplified client resolution in `golemToolToPiAgentTools` to dispatch to the tool client by default with fallback to local handlers, and updated the test suite. All validation checks (formatting, typechecking, ESLint, automated unit/integration tests, and Golem WASM component build) passed with zero errors.

---

## 2. Changes Implemented

### File Modifications

| Action | File Path | Summary of Changes |
| :--- | :--- | :--- |
| `[MODIFY]` | [`src/ai/pi-tools.ts`](../../src/ai/pi-tools.ts) | Removed `readonly useImpl?: boolean` from `GolemToolAdapterOptions`; simplified `golemToolToPiAgentTools` client resolution. |
| `[MODIFY]` | [`src/agents/shopping-assistant/shopping-assistant-tools.ts`](../../src/agents/shopping-assistant/shopping-assistant-tools.ts) | Removed `useImpl: true` from `catalogTools`, `inventoryTools`, `cartTools`, and `customerOrderTools`. |
| `[MODIFY]` | [`src/agents/manager/manager-tools.ts`](../../src/agents/manager/manager-tools.ts) | Removed `useImpl: true` from `catalogTools`, `inventoryTools`, and `managerOrderTools`. |
| `[MODIFY]` | [`test/golem-tools.test.ts`](../../test/golem-tools.test.ts) | Removed `useImpl: true` options and replaced the `useImpl` test with `"dispatches to client by default when client is configured"`. |

### Key Logic & API Changes

1. **`src/ai/pi-tools.ts`**:
   - Removed `useImpl` from `GolemToolAdapterOptions`.
   - Replaced conditional `if (options.useImpl) ...` branching with standard client resolution:
     ```ts
     let client: ToolClientLike | undefined = options.client;

     if (!client && typeof toolWithClient.client === "function") {
       try {
         client = toolWithClient.client();
       } catch {
         // fallback to handlers if client construction fails
       }
     }
     if (!client) {
       client = toolWithClient.handlers;
     }
     ```
2. **`src/agents/shopping-assistant/shopping-assistant-tools.ts` & `src/agents/manager/manager-tools.ts`**:
   - Cleaned up tool initialization options, eliminating all manual `useImpl: true` properties.
3. **`test/golem-tools.test.ts`**:
   - Verified that when both `client` and `handlers` are defined, standard client execution is chosen by default.
   - Verified that fallback to `handlers` still works when no client is defined or when client construction throws.

---

## 3. Verification & Validation Results

### 3.1 Code Formatting

Command executed:
```bash
npm run format:check
```

**Result**:
```text
Checking formatting...
All matched files use Prettier code style!
```

### 3.2 Type Checking

Command executed:
```bash
npm run typecheck
```

**Result**:
```text
> typecheck
> tsc --noEmit

(Zero compilation errors)
```

### 3.3 Linter Verification

Command executed:
```bash
npm run lint
```

**Result**:
```text
> lint
> eslint src/ test/

✖ 16 problems (0 errors, 16 warnings)
(Zero errors)
```

### 3.4 Automated Unit & Integration Tests

Command executed:
```bash
npm test
```

**Result**:
```text
> test
> tsx --test "test/**/*.test.ts"

✔ Two-Phase Checkout: Inventory Reservation & Expiration (23.9ms)
✔ parseStreamEvents tests (32.3ms)
✔ LLM Error Formatting (9.6ms)
✔ Categorized Store Tools & Multi-Agent Reuse (28.9ms)
✔ Inventory Schema & Business Logic (11.6ms)
✔ Manager Tools & AI Tool Generation (9.3ms)
✔ OrderQueryMatcher (6.1ms)
✔ Provider routing & Pi Agent execution tests (65.9ms)
✔ ProductQueryMatcher (7.9ms)
✔ Turn stream & recommendation tests (36.9ms)
✔ Tool Generator (33.3ms)

ℹ tests 82
ℹ suites 8
ℹ pass 82
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2596.147398
```

### 3.5 Golem Component Build

Command executed:
```bash
golem build --yes
```

**Result**:
```text
Selecting components
  Found components: golem-shopping-effect:effect-main
  Selected components and layers:
    golem-shopping-effect:effect-main: effect, effect[optimized], golem-shopping-effect:effect-main
Building components
  Building golem-shopping-effect:effect-main
    ...
    created golem-temp/ts-dist/golem-shopping-effect-effect-main/main.js in 15.4s
    Injecting JS module ... into QuickJS WASM ...
    Pre-initializing JS component ...
Reading component from golem-temp/agents/golem_shopping_effect_effect_main.dynamic.wasm...
Pre-initializing component (init_func=wizer-initialize)...
Writing pre-initialized component to golem-temp/agents/golem_shopping_effect_effect_main.preinitialized.wasm...
Done! Input: 23022.5 KB, Output: 84893.3 KB
  Adding metadata to golem-shopping-effect:effect-main

Finished building [OK]
```

---

## 4. Verification / Usage Guide

To verify the cleanup in your local environment:

1. **Verify no remaining references**:
   ```bash
   git grep -i "useimpl"
   ```
   *(Only the feature plan and walkthrough documentation match).*

2. **Run the test suite**:
   ```bash
   npm test
   ```

3. **Build the WASM component**:
   ```bash
   golem build --yes
   ```
