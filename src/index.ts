import {
  Client,
  GatewayIntentBits,
  PermissionsBitField,
  ThreadChannel,
  Message,
  ChatInputCommandInteraction,
} from 'discord.js';
import dotenv from 'dotenv';

dotenv.config();

function log(...args: unknown[]) {
  const ts = new Date().toISOString();
  // eslint-disable-next-line no-console
  console.log(ts, '-', ...args);
}

// Simple per-user cooldown map (ms)
const COOLDOWN_MS = 5000;
const lastUsedByUser = new Map<string, number>();

// For slash commands, Message Content intent is not required.
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('ready', () => {
  log(`Logged in as ${client.user?.tag}`);
});

// Trim trivial trailing punctuation that often follows pasted links (e.g., ")" or ".")
function trimTrailingPunctuation(url: string): string {
  let cleaned = url.trim();
  // Remove typical trailing punctuation safely
  while (/[)\].>,]$/.test(cleaned)) {
    cleaned = cleaned.slice(0, -1);
  }
  return cleaned;
}

// Parse a Discord message URL of the form:
// https://discord.com/channels/<guildId|@me>/<channelId>/<messageId>
// Also accept ptb.discord.com and canary.discord.com
function parseMessageUrl(input: string): { guildId: string; channelId: string; messageId: string } | null {
  const candidate = trimTrailingPunctuation(input);
  let u: URL;
  try {
    u = new URL(candidate);
  } catch {
    return null;
  }

  if (u.protocol !== 'https:') return null;
  const allowedHosts = new Set(['discord.com', 'ptb.discord.com', 'canary.discord.com']);
  if (!allowedHosts.has(u.hostname)) return null;

  const parts = u.pathname.split('/').filter(Boolean); // e.g., ['channels', '<guildId>', '<channelId>', '<messageId>']
  if (parts.length !== 4 || parts[0] !== 'channels') return null;

  const guildId = parts[1];
  const channelId = parts[2];
  const messageId = parts[3];

  if (!guildId || !channelId || !messageId) return null;
  if (guildId === '@me') return null; // Reject DMs

  return { guildId, channelId, messageId };
}

function includesDmChannelsUrl(text: string): boolean {
  const regex = /https?:\/\/[^\s]+\/channels\/(@me)(?:\/|$)/i;
  return regex.test(text);
}

async function handlePinOrUnpin(interaction: ChatInputCommandInteraction, action: 'pin' | 'unpin') {
  // Cooldown per user
  const now = Date.now();
  const last = lastUsedByUser.get(interaction.user.id) ?? 0;
  if (now - last < COOLDOWN_MS) {
    const remaining = Math.ceil((COOLDOWN_MS - (now - last)) / 1000);
    await interaction.reply({ content: `Easy there! Please wait ${remaining}s before trying again.`, ephemeral: true });
    return;
  }
  lastUsedByUser.set(interaction.user.id, now);

  if (!interaction.guild) {
    await interaction.reply({ content: 'This command only works in servers.', ephemeral: true });
    return;
  }

  const channel = interaction.channel;
  if (!channel || !('isThread' in channel) || !channel.isThread()) {
    await interaction.reply({ content: 'This command only works inside thread channels (including forum posts).', ephemeral: true });
    return;
  }

  const thread = channel as ThreadChannel;
  if (!thread.ownerId || thread.ownerId !== interaction.user.id) {
    await interaction.reply({ content: 'Only the thread creator can use this here.', ephemeral: true });
    return;
  }

  const msgurl = interaction.options.getString('msgurl', true);

  if (includesDmChannelsUrl(msgurl)) {
    await interaction.reply({ content: 'DM message links (channels/@me) are not supported. Please provide a link from this guild thread.', ephemeral: true });
    return;
  }

  const parsed = parseMessageUrl(msgurl);
  if (!parsed) {
    await interaction.reply({ content: 'That does not look like a valid Discord message link.', ephemeral: true });
    return;
  }

  if (parsed.channelId !== thread.id) {
    await interaction.reply({ content: 'That link points to a different channel/thread. Use a message link from this thread.', ephemeral: true });
    return;
  }

  const canManage = thread
    .permissionsFor(client.user!)
    ?.has(PermissionsBitField.Flags.ManageMessages);
  if (!canManage) {
    await interaction.reply({ content: 'I need the Manage Messages permission in this thread.', ephemeral: true });
    return;
  }

  let target: Message | null = null;
  try {
    target = await thread.messages.fetch({
      message: parsed.messageId,
      // Required, or `pinned` in result can be stale
      cache: false,
    });
  } catch {
    target = null;
  }

  if (!target) {
    await interaction.reply({
      content: "I couldn't find that message in this thread.",
      ephemeral: true,
    });
    return;
  }

  try {
    if (action === 'pin') {
      if (target.pinned) {
        await interaction.reply({
          content: 'That message is already pinned.',
          ephemeral: true,
        });
        return;
      }
      await target.pin();
      await interaction.reply({ content: 'Pinned! 📌' });
    } else {
      if (!target.pinned) {
        await interaction.reply({ content:
          'That message is not pinned.',
          ephemeral: true
        });
        return;
      }
      await target.unpin();
      await interaction.reply({ content: 'Unpinned. ❌' });
    }
  } catch (err) {
    log(`Error trying to ${action}:`, err);
    await interaction.reply({
      content: `I tried to ${action} that but ran into a permissions or state issue.`,
      ephemeral: true,
    });
  }
}

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== 'pinbot') return;

  const sub = interaction.options.getSubcommand();
  if (sub === 'pin') {
    await handlePinOrUnpin(interaction, 'pin');
  } else if (sub === 'unpin') {
    await handlePinOrUnpin(interaction, 'unpin');
  }
});

const token = process.env.DISCORD_TOKEN;
if (!token) {
  log('Missing DISCORD_TOKEN in environment');
  process.exit(1);
}

client.login(token).catch((err) => {
  log('Failed to login:', err);
  process.exit(1);
});
