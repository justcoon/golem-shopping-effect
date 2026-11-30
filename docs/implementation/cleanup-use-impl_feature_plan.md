# Feature Plan: Cleanup Obsolete `useImpl` Tool Invocation Flag

- **Feature ID / Slug**: `cleanup-use-impl`
- **Date**: 2026-11-30
- **Status**: Completed <!-- Draft | Approved | In Progress | Completed -->

---

## 1. Overview & Goals

In earlier Golem releases, calling tools via Golem tool clients (`toolDefinition.client()`) from within guest agent components encountered runtime dispatch issues in WebAssembly. To work around this, a temporary option `useImpl: true` was introduced to force `golemToolToPiAgentTools` to invoke in-process tool implementations (`handlers`) directly instead of dispatching via the tool client.

With **Golem 1.6.4**, tool client invocation in guest environments is fully fixed. The workaround flag `useImpl: true` is no longer needed and can be safely eliminated across the codebase.

### Goals

- **Remove `useImpl: true` Call Sites**: Remove `useImpl: true` from all tool conversions in `src/agents/shopping-assistant/shopping-assistant-tools.ts` and `src/agents/manager/manager-tools.ts`.
- **Clean Up Adapter Options**: Remove `readonly useImpl?: boolean` from `GolemToolAdapterOptions` and simplify client resolution in `src/ai/pi-tools.ts`.
- **Align Tests with Default Client Dispatch**: Update `test/golem-tools.test.ts` to remove references to `useImpl: true`, verify default client invocation when `client()` is available, and verify fallback to `handlers` when no client is present.
- **Maintain Full Compatibility & Verification**: Ensure `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm test`, and `golem build --yes` pass with zero errors.

### Non-Goals

- Modifying the underlying Golem Tool definitions (`src/tools/*`) or agent method schemas.
- Changing `Tool.client` linker references in `src/tools/index.ts`.

---

## 2. Architecture & Technical Design

### 2.1 Simplified Client Resolution in `golemToolToPiAgentTools`

Currently in `src/ai/pi-tools.ts`:
```ts
let client: ToolClientLike | undefined = options.client;

if (options.useImpl) {
  client = client ?? toolWithClient.handlers;
} else {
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
}
```

With `useImpl` removed, client resolution becomes straightforward and idiomatic:
1. If an explicit client override is provided in `options.client`, use it (useful for mocks/tests).
2. Otherwise, if `toolWithClient.client` is defined, call `toolWithClient.client()`.
3. If client construction throws or is absent (e.g., in unit test mocks defining only `handlers`), fall back to `toolWithClient.handlers`.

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

### 2.2 Removal of Call Sites

- In `src/agents/shopping-assistant/shopping-assistant-tools.ts`:
  - `catalogTools`: Remove `useImpl: true`.
  - `inventoryTools`: Remove `useImpl: true`.
  - `cartTools`: Remove `useImpl: true`.
  - `customerOrderTools`: Remove `useImpl: true`.

- In `src/agents/manager/manager-tools.ts`:
  - `catalogTools`: Remove `useImpl: true`.
  - `inventoryTools`: Remove `useImpl: true`.
  - `managerOrderTools`: Remove `useImpl: true`.

### 2.3 Test Suite Updates (`test/golem-tools.test.ts`)

- Update the dual definition test (`"uses direct handlers when useImpl is true even if client is configured"`):
  - Rename to verify standard client precedence: `"dispatches to client by default when client is configured"`.
  - Test that `dualDefinition` invokes `client` by default without any `useImpl` option.
  - Retain the test verifying fallback to `handlers` when `client()` throws or is not provided.
- Remove `useImpl: true` from the other two tests in `test/golem-tools.test.ts` (lines 533 and 599).

---

## 3. Proposed Changes & File Impact

| Action | File Path | Description |
| :--- | :--- | :--- |
| `[MODIFY]` | [`src/ai/pi-tools.ts`](../../src/ai/pi-tools.ts) | Remove `useImpl` from `GolemToolAdapterOptions` and simplify client resolution. |
| `[MODIFY]` | [`src/agents/shopping-assistant/shopping-assistant-tools.ts`](../../src/agents/shopping-assistant/shopping-assistant-tools.ts) | Remove `useImpl: true` from all 4 tool conversions. |
| `[MODIFY]` | [`src/agents/manager/manager-tools.ts`](../../src/agents/manager/manager-tools.ts) | Remove `useImpl: true` from all 3 tool conversions. |
| `[MODIFY]` | [`test/golem-tools.test.ts`](../../test/golem-tools.test.ts) | Remove `useImpl: true` test cases and options; verify default client dispatch. |

### Detailed Changes

#### 1. `src/ai/pi-tools.ts`
- Remove lines 153-157 (`readonly useImpl?: boolean;`).
- Remove lines 211-213 (`if (options.useImpl) { ... } else { ... }`), keeping only standard client lookup with fallback.

#### 2. `src/agents/shopping-assistant/shopping-assistant-tools.ts`
- In `getShoppingAssistantPiTools`, remove `useImpl: true` from `catalogTools`, `inventoryTools`, `cartTools`, and `customerOrderTools` options objects.

#### 3. `src/agents/manager/manager-tools.ts`
- In `getManagerPiTools`, remove `useImpl: true` from `catalogTools`, `inventoryTools`, and `managerOrderTools` options objects.

#### 4. `test/golem-tools.test.ts`
- Replace test `"uses direct handlers when useImpl is true even if client is configured"` with `"dispatches to client by default when client is configured"`.
- Remove `useImpl: true` in `"supports formatSummary, descriptions, and toolNames customization"` and `"strips bound parameters from schema and executes with bound context value"`.

---

## 4. Verification Plan

### Automated Checks

1. **Code Formatting**:
   ```bash
   npm run format:check
   ```
   Auto-format if needed: `npm run format`.

2. **Type Checking**:
   ```bash
   npm run typecheck
   ```
   Ensure zero TypeScript compilation errors.

3. **Linter Verification**:
   ```bash
   npm run lint
   ```
   Ensure zero ESLint warnings or errors.

4. **Golem Component Build**:
   ```bash
   golem build --yes
   ```
   Verify WASM compilation, bundling via Rollup, injection into QuickJS runtime, and preinitialization.

5. **Automated Unit & Integration Tests**:
   ```bash
   npm test
   ```
   Execute the full test suite (82+ tests across 8 test suites).

---

## 5. Risks & Open Questions

- **Risk**: Are there external callers or clients passing `useImpl`?
  - **Mitigation**: A search across the entire repository confirmed that `useImpl` was only used internally within `src/agents/manager/manager-tools.ts`, `src/agents/shopping-assistant/shopping-assistant-tools.ts`, `src/ai/pi-tools.ts`, and `test/golem-tools.test.ts`.
- **Open Question**: None. Golem 1.6.4 handles client-based tool invocation as confirmed.
