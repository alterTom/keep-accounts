# Category Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add two-level category management with immutable default categories, editable user categories, and deletion protection when expenses exist.

**Architecture:** Persist categories in SQLite as individual two-level pairs with a `type` field (`default` or `custom`). Electron owns category CRUD and expense validation; React loads categories dynamically and provides a management modal.

**Tech Stack:** Electron, better-sqlite3, React, Ant Design, TypeScript, Vitest.

---

## File Structure

- `src/shared/categories.ts`: keep default category seed data and shared category types/helpers.
- `electron/shared-types.ts`: add category API types mirrored from renderer shared types.
- `src/shared/types.ts`: add category API types.
- `electron/db/database.ts`: create and seed `categories` table.
- `electron/db/categoryRepository.ts`: new category CRUD repository and deletion guards.
- `electron/db/categoryRepository.test.ts`: repository regression tests.
- `electron/db/expenseRepository.ts`: validate expenses against persisted categories.
- `electron/ipc/categoryHandlers.ts`: new IPC handlers for categories.
- `electron/main.ts`: wire category repository and handlers.
- `electron/preload.ts`: expose category APIs.
- `src/shared/api.ts`: add category APIs to `window.keepAccounts`.
- `src/features/categories/CategoryManager.tsx`: new modal UI for category management.
- `src/features/expenses/CategorySelect.tsx`: accept categories as props.
- `src/features/expenses/ExpenseForm.tsx`: accept categories as props for defaults and select.
- `src/features/expenses/ExpenseFilters.tsx`: accept categories as props.
- `src/App.tsx`: load categories, open category manager, refresh dependent views.

## Tasks

### Task 1: Repository Tests

**Files:**
- Create: `electron/db/categoryRepository.test.ts`

- [ ] Add tests for seeding default categories, creating custom category pairs, blocking default edits/deletes, and blocking deletes with existing expenses.
- [ ] Run: `npm test -- electron/db/categoryRepository.test.ts`
- [ ] Expected: tests fail because repository does not exist.

### Task 2: SQLite Category Repository

**Files:**
- Modify: `src/shared/categories.ts`
- Modify: `electron/shared-types.ts`
- Modify: `src/shared/types.ts`
- Modify: `electron/db/database.ts`
- Create: `electron/db/categoryRepository.ts`
- Modify: `electron/db/expenseRepository.ts`

- [ ] Define `CategoryType`, `CategoryItem`, `CategoryInput`, `CategoryDefinition`.
- [ ] Create `categories` table with unique `(name, subcategory)` pairs.
- [ ] Seed all existing static category pairs as `default` on startup.
- [ ] Implement list/create/update/delete repository methods.
- [ ] Delete only `custom` rows and reject delete when `expenses` contains the same pair.
- [ ] Validate expense category pairs with category repository lookup.
- [ ] Run: `npm test -- electron/db/categoryRepository.test.ts`
- [ ] Expected: repository tests pass.

### Task 3: IPC and API Wiring

**Files:**
- Create: `electron/ipc/categoryHandlers.ts`
- Modify: `electron/main.ts`
- Modify: `electron/preload.ts`
- Modify: `src/shared/api.ts`

- [ ] Add `categories:list`, `categories:create`, `categories:update`, `categories:delete` handlers.
- [ ] Expose matching `window.keepAccounts` methods.
- [ ] Run: `npm test`
- [ ] Expected: existing tests pass.

### Task 4: Renderer Category UI

**Files:**
- Create: `src/features/categories/CategoryManager.tsx`
- Modify: `src/features/expenses/CategorySelect.tsx`
- Modify: `src/features/expenses/ExpenseForm.tsx`
- Modify: `src/features/expenses/ExpenseFilters.tsx`
- Modify: `src/App.tsx`

- [ ] Load categories in `App` and pass them to form/filter components.
- [ ] Add “分类管理” button in header.
- [ ] Add modal table showing一级分类, 二级分类, 默认/自建 tag, edit/delete actions.
- [ ] Disable edit/delete for default rows.
- [ ] Show backend error messages for protected deletes.
- [ ] Refresh category list after create/update/delete.
- [ ] Run: `npm test`
- [ ] Expected: all tests pass.

### Task 5: Build Verification

**Files:**
- No source changes unless TypeScript reports errors.

- [ ] Run: `npm run build`
- [ ] Expected: tests, renderer build, and main TypeScript build complete successfully.

## Self-Review

- Covers user requirements: default categories are seeded and immutable; custom categories are distinct and editable; delete is blocked when expenses exist.
- Scope is limited to two-level category pairs, matching current app data model.
- No placeholders remain; each task maps to explicit files and verification commands.
