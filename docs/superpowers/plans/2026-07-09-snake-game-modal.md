# Snake Game Modal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Add an in-app Snake mini game as a modal side feature without touching accounting data flows.

**Architecture:** Keep game state transitions in a pure TypeScript module for deterministic tests. Render the game with a focused React component opened from an Ant Design Modal in `App.tsx`.

**Tech Stack:** React, TypeScript, Ant Design, Vitest, CSS Grid.

---

### Task 1: Pure Snake Engine

**Files:**
- Create: `src/features/games/snakeGameModel.ts`
- Create: `src/features/games/snakeGameModel.test.ts`

- [x] **Step 1: Write failing tests**

Create tests for initial state, turning rules, eating food, wall collision, and self collision.

- [x] **Step 2: Run model tests and verify RED**

Run: `npm test -- src/features/games/snakeGameModel.test.ts`
Expected: FAIL because `snakeGameModel.ts` does not exist yet.

- [x] **Step 3: Implement model**

Export `createInitialSnakeGame`, `changeDirection`, `advanceSnakeGame`, and related types. Use deterministic food placement based on occupied cells and board bounds.

- [x] **Step 4: Run model tests and verify GREEN**

Run: `npm test -- src/features/games/snakeGameModel.test.ts`
Expected: PASS.

### Task 2: Snake React Component

**Files:**
- Create: `src/features/games/SnakeGame.tsx`
- Modify: `src/styles.css`

- [x] **Step 1: Build component around model**

Render score, status text, control buttons, and a 16x16 board. Handle arrow keys and WASD while the component is mounted.

- [x] **Step 2: Add styles**

Add classes for `.snake-game`, `.snake-board`, `.snake-cell`, `.snake-cell--snake`, `.snake-cell--food`, and status controls.

### Task 3: Modal Integration

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`

- [x] **Step 1: Add modal state and button**

Import `Modal` and `SnakeGame`, add a `snakeGameOpen` state, and add a header button labeled `小游戏`.

- [x] **Step 2: Render modal**

Open an Ant Design `Modal` titled `贪吃蛇小游戏`, with no footer, containing `SnakeGame`.

- [x] **Step 3: Update simple text test**

Keep existing app-name test passing and add a lightweight assertion for the `小游戏` label if appropriate.

### Task 4: Verification

**Files:**
- No new files.

- [x] **Step 1: Run all tests**

Run: `npm test`
Expected: all tests pass.

- [x] **Step 2: Review diff**

Run: `git diff --stat`
Expected: only game feature, styles, app integration, and plan files changed.

