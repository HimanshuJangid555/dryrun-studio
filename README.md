# DryRun Studio

A local-first, offline-capable macOS desktop application for a structured **2-Day DSA Pass & Mastery** curriculum, built with **Tauri v2, Rust, SQLite, React, TypeScript, and Tailwind CSS**.

## Architecture

- **`src-tauri/` (Rust + SQLite + Local Compiler Bridge):**
  - `migrations/001_init.sql` & `src/db.rs`: Local SQLite persistence (`topics`, `dryrun_steps`, `user_datasets`, `attempts`, `flashcards`, `scratchpads`, `mock_sessions`, `custom_packs`, `app_preferences`).
  - `src/runner.rs`: Compiler detection (`clang++`, `python3`, `javac`/`java`), isolated temp sandboxes, stdin piping, timeout guardrails, and batch test-suite grading.
- **`src/` (React + TypeScript + Tailwind CSS):**
  - `src/engine/`: Real step-by-step trace generators (`arrayEngines.ts`, `linearEngines.ts`, `treeGraphDpEngines.ts`) computing live frames and variable watch diffs from editable inputs.
  - `src/data/`: Dependency-ordered 6-sprint 2-day curriculum (`day1Topics.ts`, `day2Topics.ts`, `revisionBank.ts`).
  - `src/components/`: 4-pane macOS workspace (`TopToolbar`, `LeftSidebar`, `CenterCanvas`, `RightInspector`), `VisualAnimator`, `ScratchpadCanvas`, `FlashcardsAndMatrixView`, `MockExamView`, `CommandPaletteModal` (`Cmd + K`), `CheatSheetModal` (PDF print/export), and `PackImportModal`.

## Running Locally on macOS

1. Ensure **Node.js (18+)** and **Rust (`rustup` / `cargo`)** are installed, along with Xcode Command Line Tools (`clang++`), `python3`, and JDK (`javac`/`java`) for the local code sandbox.
2. Install dependencies and launch the desktop app:
   ```bash
   npm install
   npm run tauri dev
   ```

## Building a Secure, System-Safe macOS `.dmg` Installer

For anyone on macOS to download and open the `.dmg` without Gatekeeper warnings ("developer cannot be verified"), the `.app`/`.dmg` must be signed with an **Apple Developer ID Application** certificate and **Notarized** with Apple (`Hardened Runtime` is already enabled in `src-tauri/tauri.conf.json`):

1. **Automated CI Build (`.github/workflows/build-dmg.yml`):**
   - Pushes to `main` (or tags like `v1.0.0`) automatically build a Universal macOS `.dmg` (`aarch64` + `x86_64`) and generate `SHA256SUMS.txt`.
   - To enable full Apple signing & notarization in CI, add these Repository Secrets in GitHub:
     - `APPLE_CERTIFICATE` (base64 `.p12` Developer ID Application certificate)
     - `APPLE_CERTIFICATE_PASSWORD`
     - `APPLE_SIGNING_IDENTITY` (e.g. `Developer ID Application: Your Name (TEAMID)`)
     - `APPLE_ID`, `APPLE_PASSWORD` (app-specific password), and `APPLE_TEAM_ID`
2. **Local `.dmg` Build:**
   ```bash
   npm install
   npx tauri icon src-tauri/icons/icon.png
   npm run tauri build -- --bundles dmg
   ```

## Plugging In a Custom Important-Questions JSON Pack

You can load university/interview-specific question packs at runtime without touching source code:

1. Create a `.json` file following the `ImportantQuestionsPack` schema (see [`packs/sample-important-pack.json`](packs/sample-important-pack.json)).
2. Required root fields:
   - `packId` (unique string)
   - `name` (display title)
   - `version` (string)
   - `description` (string)
   - `topics` (non-empty array of topic objects with `id`, `day` (`1 | 2`), `sprintNumber` (`1 | 2 | 3`), `title`, `weightage`, and `payload` matching `TopicPayload`)
3. Supported `payload.engineId` values for live dry-runs:
   - `complexity-loop`, `array-kadane`, `prefix-sum`, `two-pointers`, `sliding-window`, `string-palindrome`, `binary-search`, `bubble-sort`, `insertion-sort`, `merge-sort`, `quick-sort`, `linked-list-reverse`, `linked-list-cycle`, `stack-parentheses`, `infix-postfix`, `recursion-factorial`, `backtracking-subsets`, `bst-search-insert`, `tree-traversals`, `graph-bfs-dfs`, `graph-dijkstra`, `hashing-two-sum`, `heap-min-insert`, `dp-knapsack`, `dp-lcs`.
4. Click **Pack** in the top unified toolbar, choose your `.json` file (or paste JSON), and click **Validate & Import Pack**. The topics are validated, persisted in SQLite (`topics` & `custom_packs`), and immediately available in the syllabus sidebar, flashcards, and Cheat Sheet PDF exporter.
