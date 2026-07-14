---
name: rebuild-app
description: Repackage the keep-accounts Electron app. Use when the user invokes /rebuild-app, asks to rebuild, repackage, or regenerate a fresh packaged app for this project.
---

# Rebuild App

Use this skill to create a fresh packaged desktop app for the local `keep-accounts` project.

## Workflow

1. Ensure the current working directory is the project root: `D:\work\ai\Codex\keep-accounts`.
2. Check the working tree with `git status --short` and do not discard user changes.
3. Run `npm run dist` to rebuild, test, compile, rebuild Electron native modules, and package the Windows portable app.
4. If packaging succeeds, report the generated artifact location under `release/` and include the latest file name, size, and modified time.
5. If packaging fails, report the failed command, the relevant error output, and the next recommended fix.

## Commands

Use PowerShell from the project root:

```powershell
git status --short
npm run dist
Get-ChildItem release -File | Sort-Object LastWriteTime -Descending | Select-Object -First 5 Name,Length,LastWriteTime
```

## Notes

- `npm run dist` already runs `npm run build`, project tests, Electron native rebuild for `better-sqlite3`, and `electron-builder --win portable`.
- Do not delete `release/`, `dist/`, or `dist-electron/` unless the user explicitly asks for a clean rebuild.
- If dependencies are missing, run `npm install` only after confirming with the user because it may download packages.
