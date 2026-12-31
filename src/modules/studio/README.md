# Starlight Studio

## Install
1. Copy this folder to `src/modules/studio/`.
2. Register `serverBuilder` and `studioLibrary` with your command loader.
3. In your `interactionCreate` handler, before other routing:
   ```ts
   if (await handleStudioInteraction(interaction)) return;
   ```
4. Set `BOT_OWNER_ID` (needed for imports) and optionally `DATA_DIR`.
5. Run your build, redeploy slash commands, and test in a spare server first.

The bot needs Manage Channels, Manage Roles and View Channels, plus any permission you want it to grant.

## Rules
- Nothing is deleted, edited or moved. Same-name items are skipped.
- Design Perms OFF: no role permissions and no channel rules (private areas become public).
- Administrator is never granted.
- A channel whose privacy rules cannot be applied is not created.
- Sessions live in memory: a restart expires open wizards.
- Exports leave out threads, member-specific rules, icons and server settings.
