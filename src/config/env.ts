import 'dotenv/config';

export const config = {
  token: process.env.DISCORD_TOKEN!,
  clientId: process.env.CLIENT_ID!,
  guildId: process.env.GUILD_ID!,
  prefix: process.env.PREFIX || 's!',
  development: process.env.NODE_ENV !== 'production',
};

if (!config.token) {
  throw new Error('DISCORD_TOKEN is missing in .env');
}
