**Discord Pin Bot**

- **What it does:** Provides slash commands to pin/unpin a message by URL inside the same thread. Works in regular threads and forum post threads.

**Features**
- **Thread-only:** Must be used inside a thread channel (regular threads or forum posts).
- **Owner-only:** Only the thread starter can request pins.
- **Same-thread links:** Only acts on messages from the same thread where the command is used.
- **Permissions-aware:** Requires the bot to have `Manage Messages` in the thread.
- **Friendly errors:** Clear explanations for invalid URL, wrong channel, missing permission, etc.
- **Cooldown:** Small per-user cooldown to prevent spam.
- **Robust parsing:** Accepts `discord.com`, `ptb.discord.com`, and `canary.discord.com` links; trims trivial trailing punctuation.

**Requirements**
- Node.js 18+
- Discord bot application with a bot token.

**Setup**
- Install dependencies: `npm i`
- Configure environment:
  - Copy `.env.example` to `.env`
  - Set `DISCORD_TOKEN=YOUR_BOT_TOKEN_HERE`
  - Set `DISCORD_APPLICATION_ID=YOUR_APP_ID`
  - Optionally set `DISCORD_GUILD_ID=YOUR_GUILD_ID` to register commands per-guild (fast). Omit for global (can take up to 1 hour).
- Ensure bot permissions: bot needs `Manage Messages` in threads where it should pin/unpin.
- Register slash commands:
  - Dev (ts-node): `npm run register:dev`
  - After build: `npm run build && npm run register`

**Scripts**
- `npm run dev` — Run with ts-node for local development.
- `npm run build` — Compile TypeScript to `dist/`.
- `npm start` — Run compiled JavaScript from `dist/`.
- `npm run register:dev` — Register slash commands (ts-node).
- `npm run register` — Register slash commands (compiled).

**Usage**
- In a thread you started (regular thread or forum post thread):
  - `/pinbot pin msgurl:<message_url>` to pin
  - `/pinbot unpin msgurl:<message_url>` to unpin
- Where to get a message URL: Right click (or long press) a message → “Copy Message Link”.

The bot will:
- Validate it’s used inside a thread channel.
- Verify you are the thread starter.
- Parse the provided URL and ensure it points to a message in the same thread.
- Check it has `Manage Messages` permission in the thread.
- Pin or unpin the target message.

**Limitations**
- Guild-only: Does not work in DMs.
- Same-thread only: The link must point to a message in the current thread.
- Owner-only: Only the thread creator can request pins.
- Requires `Manage Messages` permission in the thread.

**Troubleshooting**
- “This command only works inside thread channels…”
  - You’re in a normal text channel; try inside a thread or forum post thread.
- “Only the thread creator can request pins…”
  - You didn’t create this thread; ask the thread starter to request the pin.
- “That link points to a different channel/thread…”
  - The message URL isn’t from the same thread; copy a link from this thread.
- “I need the Manage Messages permission…”
  - Grant the bot `Manage Messages` permission for the thread or its parent channel as appropriate.
- “That does not look like a valid Discord message link.” or “Please include a Discord message link…”
  - Ensure you pasted a full link from the “Copy Message Link” command.
- DM/@me links
  - Links like `https://discord.com/channels/@me/...` are DMs and are not supported.

**Project Structure**
- `src/index.ts` — Bot entrypoint with slash command handling and validation.
- `src/registerCommands.ts` — Script to register the `/pinbot` command with `pin`/`unpin` subcommands.
- `.env.example` — Environment variable example.
- `tsconfig.json` — TypeScript configuration for Node 18+.
- `package.json` — Scripts and dependencies.

**Intents**
- `GatewayIntentBits.Guilds` (Message Content not required)

---

**Container / GHCR**

- **Image location:** `ghcr.io/<owner>/<repo>`
- **Tags:**
  - `latest`: built from the default branch (`main`).
  - `vX.Y.Z`: published when you push a matching Git tag (e.g., `v1.2.3`).
  - `sha-<shortsha>`: published on every push.

**Pull**
- `docker pull ghcr.io/<owner>/<repo>:latest`

**Run**
- Minimal runtime env (bot only needs the token):
  - `docker run --rm \
      -e DISCORD_TOKEN=YOUR_BOT_TOKEN \
      ghcr.io/<owner>/<repo>:latest`

- If you also run the command registration script inside a container (not required for normal runtime), you would need:
  - `-e DISCORD_APPLICATION_ID=YOUR_APP_ID`
  - `-e DISCORD_GUILD_ID=YOUR_GUILD_ID` (optional; for fast per-guild registration)

> Note: The container does not expose any ports. It connects to Discord's gateway. Ensure the bot has the correct permissions in your server (e.g., Manage Messages in threads where it operates).


**Message URL Format**
- Accepted: `https://discord.com/channels/<guildId>/<channelId>/<messageId>` (also `ptb.discord.com`, `canary.discord.com`).
- Rejected: `@me` (DMs) — operate only in guild threads.
