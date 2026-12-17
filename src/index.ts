import {
  ActionRowBuilder,
  ActivityType,
  ApplicationIntegrationType,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  Client,
  Colors,
  EmbedBuilder,
  Events,
  GatewayIntentBits,
  InteractionContextType,
  SlashCommandBuilder
} from "discord.js";
import { Action, actions, commandText, t } from "./i18n";

const token = process.env.TOKEN;
const shioriUrl = process.env.SHIORI_URL || "https://top.gg/bot/561253410591211520";
const logChannelId = process.env.LOG_CHANNEL ?? "1288846653704376462";

if (!token) {
  console.error("TOKEN is missing");
  process.exit(1);
}

const rp = commandText.roleplay;

const commands = [
  new SlashCommandBuilder()
    .setName("roleplay")
    .setDescription(rp.description)
    .setDescriptionLocalizations(rp.descriptionLocalizations)
    .setContexts(InteractionContextType.Guild)
    .setIntegrationTypes(ApplicationIntegrationType.GuildInstall)
    .addStringOption(option =>
      option
        .setName("action")
        .setDescription(rp.action.description)
        .setDescriptionLocalizations(rp.action.descriptionLocalizations)
        .setRequired(true)
        .addChoices(
          ...actions.map(action => ({
            name: rp.action.choices[action].name,
            name_localizations: rp.action.choices[action].localizations,
            value: action
          }))
        )
    )
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription(rp.user.description)
        .setDescriptionLocalizations(rp.user.descriptionLocalizations)
        .setRequired(true)
    ),
  new SlashCommandBuilder()
    .setName("about")
    .setDescription(commandText.about.description)
    .setDescriptionLocalizations(commandText.about.descriptionLocalizations)
    .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
    .setIntegrationTypes(ApplicationIntegrationType.GuildInstall)
];

/** A link button that invites Shiori, labeled in the user's language. */
function shioriButton(locale: string) {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(t(locale).invite).setURL(shioriUrl)
  );
}

interface Gif {
  url: string;
  anime?: string;
}

/**
 * Loads a random GIF for the roleplay action from nekos.best, with the anime it is from if known.
 * Throws if nekos.best doesn't answer within five seconds or sends something unexpected.
 */
async function fetchImage(action: Action): Promise<Gif> {
  const res = await fetch(`https://nekos.best/api/v2/${action}`, {
    headers: { "User-Agent": "Kiyori (https://newtox.de)" },
    signal: AbortSignal.timeout(5000)
  });
  if (!res.ok) throw new Error(`nekos.best responded with ${res.status}`);
  const data = (await res.json()) as { results?: { url?: unknown; anime_name?: unknown }[] };
  const result = data.results?.[0];
  if (typeof result?.url !== "string") throw new Error("nekos.best returned no url");
  return { url: result.url, anime: typeof result.anime_name === "string" ? result.anime_name : undefined };
}

/**
 * Answers /roleplay with a GIF and a sentence like "A hugs B". The target is pinged,
 * unless it's a bot. If no GIF can be loaded, an error text is shown instead.
 */
async function handleRoleplay(interaction: ChatInputCommandInteraction) {
  const action = interaction.options.getString("action", true) as Action;
  const target = interaction.options.getUser("user", true);
  const text = t(interaction.locale);

  await interaction.deferReply();

  let gif: Gif;
  try {
    gif = await fetchImage(action);
  } catch (error) {
    console.error(error);
    await interaction.editReply({ content: text.error });
    return;
  }

  const embed = new EmbedBuilder()
    .setColor(Colors.Blurple)
    .setDescription(text.roleplay[action].replace("$target", target.toString()).replace("$author", interaction.user.toString()))
    .setImage(gif.url);

  if (gif.anime) embed.setFooter({ text: gif.anime });

  await interaction.editReply({
    content: target.bot ? "" : target.toString(),
    embeds: [embed],
    components: [shioriButton(interaction.locale)],
    allowedMentions: { users: target.bot ? [] : [target.id] }
  });
}

/** Answers /about with what happened to Kiyori and a button to invite Shiori. */
async function handleAbout(interaction: ChatInputCommandInteraction) {
  const embed = new EmbedBuilder()
    .setColor(Colors.Blurple)
    .setThumbnail(interaction.client.user.displayAvatarURL({ size: 256 }))
    .setDescription(t(interaction.locale).about);

  await interaction.reply({ embeds: [embed], components: [shioriButton(interaction.locale)] });
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

/** Posts a colored line to the log channel. Errors are only logged to the console. */
async function sendLog(color: number, text: string) {
  if (!logChannelId) return;
  try {
    const channel = await client.channels.fetch(logChannelId);
    if (!channel?.isSendable()) return;
    await channel.send({
      embeds: [new EmbedBuilder().setColor(color).setDescription(text).setTimestamp()],
      allowedMentions: { parse: [] }
    });
  } catch (error) {
    console.error("Log failed", error);
  }
}

/** Logs a used command with the user and the server to the log channel. */
function logCommand(interaction: ChatInputCommandInteraction) {
  const user = interaction.user;
  const name = user.globalName && user.globalName !== user.username ? `${user.globalName} (${user.username})` : user.username;
  const action = interaction.options.getString("action");
  const command = action ? `${interaction.commandName} ${action}` : interaction.commandName;
  const place = interaction.guild ? ` on ${interaction.guild.name}` : "";
  return sendLog(0x7289da, `${name} (${user.id}) executed **${command}**${place}.`);
}

client.on(Events.GuildCreate, guild => {
  void sendLog(0x57f287, `Joined Server: ${guild.name} which has ${guild.memberCount} members.`);
});

client.on(Events.GuildDelete, guild => {
  // During Discord outages GuildDelete fires with an unavailable guild, the bot didn't actually leave.
  if (!guild.available) return;
  const members = guild.memberCount ? ` which had ${guild.memberCount} members` : "";
  void sendLog(0xed4245, `Left Server: ${guild.name ?? guild.id}${members}.`);
});

client.once(Events.ClientReady, async readyClient => {
  console.log(`Logged in as ${readyClient.user.tag} on ${readyClient.guilds.cache.size} servers`);
  readyClient.user.setPresence({
    status: "online",
    activities: [{ name: "custom", type: ActivityType.Custom, state: "/roleplay · /about" }]
  });
  try {
    await readyClient.application.commands.set(commands.map(command => command.toJSON()));
    console.log("Registered /roleplay and /about");
  } catch (error) {
    console.error("Command registration failed", error);
  }
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;
  void logCommand(interaction);
  try {
    if (interaction.commandName === "roleplay") await handleRoleplay(interaction);
    else if (interaction.commandName === "about") await handleAbout(interaction);
  } catch (error) {
    console.error(error);
  }
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, async () => {
    await client.destroy();
    process.exit(0);
  });
}

client.login(token);
