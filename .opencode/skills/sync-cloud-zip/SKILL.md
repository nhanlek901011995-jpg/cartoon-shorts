---
name: sync-cloud-zip
description: >-
  Update cartoon-shorts workspace code from zip packages in the Google Drive sync
  folder (C:\Users\giama\Downloads\gemini-cloud-zip), verify TypeScript and Remotion
  Studio, and delete superseded older zip versions of the same project. Use when
  the user asks to update code/packages from gemini-cloud-zip or mentions new zip
  updates.
---

# Sync Cloud Zip (`gemini-cloud-zip`)

Updates `c:\Projects\cartoon-shorts` from packaged `.zip` archives synced into `C:\Users\giama\Downloads\gemini-cloud-zip`, verifies the build, and removes superseded older `.zip` versions in that sync folder.

## Cloud ↔ Local Sync Rules

- **Transfer Hub (`gemini-cloud-zip\`):** Because `.gitignore` excludes `projects/*`, `remotion-app/public/*`, and `remotion-app/src/videos/*`, and Cloud sandboxes cannot `git push` to GitHub, `gemini-cloud-zip` serves as the two-way `.zip` transfer bridge between Cloud agents and `c:\Projects\cartoon-shorts`.
  - Keep each Cloud-uploaded `.zip` under **~7 MB** (Drive API 10 MB payload limit after base64).
  - Never run Remotion builds or Studio directly inside `gemini-cloud-zip`.

## Steps

1. **Scan & Select Latest Packages**
   - List all `.zip` files in the root of `C:\Users\giama\Downloads\gemini-cloud-zip` sorted by `LastWriteTime` descending.
   - Group packages by project base name (stripping version suffixes like `_v12`, `_v14`, or ` (1)`).
   - For each project being updated (all if user says "cập nhật" without specifying, or only the named project), pick the **newest** `.zip` (highest `_v<N>` version, or newest `LastWriteTime` if unversioned).

2. **Extract into Workspace**
   - Extract each selected `.zip` into `c:\Projects\cartoon-shorts` using `Expand-Archive -Path <zip> -DestinationPath 'c:\Projects\cartoon-shorts' -Force`.
   - Apply **every path in the archive exactly as packed** — do not apply only the code. That includes `remotion-app/src/videos/<id>/`, `remotion-app/public/<id>/`, `remotion-app/src/entry_<id>.tsx`, **and `projects/<id>-short/**`** (`SCRIPT.md`, `ScriptTTS*.txt`, `VOICE_GENERATION_CONFIG.md`, `voice/`, `audio/`, `audio_assets/`, `cc_batbuoc.txt`, `cc_music.txt`, `06_METADATA.md`, subtitle files). If the zip contains no `projects/` files, leave that folder untouched.
   - Do not invent files the archive does not contain (e.g. do not copy `mix.wav`/`mix.flac` or `06_METADATA.md` from `remotion-app/public/` into the project folder unless the archive includes them).
   - Never modify `remotion-app/src/index.ts` or unrelated shorts.

3. **Verify TypeScript & Remotion Studio**
   - Run `npx tsc --noEmit` inside `c:\Projects\cartoon-shorts\remotion-app` and filter output for the updated project folder/entry (`<id>` / `entry_<id>`) to confirm 0 errors.
   - If Remotion Studio is already running for `src/entry_<id>.tsx`, check its task log to confirm a clean `Built in ...ms` rebuild. If not running, launch it on an isolated port with `npx remotion studio src/entry_<id>.tsx --force-new --port <port>`.

4. **Delete Superseded Old Zips**
   - Only **after** extraction and `tsc --noEmit` succeed, delete any older `.zip` files of the **same project** in the root of `C:\Users\giama\Downloads\gemini-cloud-zip` (e.g. keep `fessenden_christmas_short_v14.zip` and delete `fessenden_christmas_short_v12.zip`).
   - Keep the latest applied `.zip` for each project, and never delete `.zip` files belonging to other projects.
   - Report the updated files, verification result, Studio URL, and any deleted old zip filenames.
