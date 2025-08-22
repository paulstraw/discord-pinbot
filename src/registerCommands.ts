import { REST, Routes, SlashCommandBuilder } from 'discord.js';
import dotenv from 'dotenv';

dotenv.config();

const token = process.env.DISCORD_TOKEN;
const appId = process.env.DISCORD_APPLICATION_ID;
const guildId = process.env.DISCORD_GUILD_ID; // optional for faster guild-scoped registration

if (!token || !appId) {
  // eslint-disable-next-line no-console
  console.error('DISCORD_TOKEN and DISCORD_APPLICATION_ID are required');
  process.exit(1);
}

const commands = [
  new SlashCommandBuilder()
    .setName('pinbot')
    .setDescription('Pin or unpin a message in this thread')
    .addSubcommand((sub) =>
      sub
        .setName('pin')
        .setDescription('Pin a message by URL')
        .addStringOption((opt) =>
          opt
            .setName('msgurl')
            .setDescription('Discord message URL from this thread')
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('unpin')
        .setDescription('Unpin a message by URL')
        .addStringOption((opt) =>
          opt
            .setName('msgurl')
            .setDescription('Discord message URL from this thread')
            .setRequired(true)
        )
    ),
].map((c) => c.toJSON());

async function main() {
  const rest = new REST({ version: '10' }).setToken(token!);
  try {
    if (guildId) {
      await rest.put(Routes.applicationGuildCommands(appId!, guildId), {
        body: commands,
      });
      // eslint-disable-next-line no-console
      console.log('Registered guild commands for', guildId);
    } else {
      await rest.put(Routes.applicationCommands(appId!), { body: commands });
      // eslint-disable-next-line no-console
      console.log('Registered global commands');
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Failed to register commands:', err);
    process.exit(1);
  }
}

main();

