import { DashboardBuilder } from "../../../core/ui/DashboardBuilder.js";
import { controlCenterButtons } from "../interactions/controlCenterButtons.js";

export function createControlCenter(guild: any) {
  return {
    embeds: [
      DashboardBuilder.create("ST★RLIGHT CONTROL CENTER", [
        {
          title: "Server Overview",
          icon: "🌍",
          content: [
            `🏷 Server: ${guild.name}`,
            `👥 Members: ${guild.memberCount}`,
            `🎭 Roles: ${guild.roles.cache.size}`,
            `💬 Channels: ${guild.channels.cache.size}`,
            `📂 Categories: ${
              guild.channels.cache.filter((c: any) => c.type === 4).size
            }`,
          ],
        },
        {
          title: "Platform Status",
          icon: "🟢",
          content: [
            "✔ Core Engine Online",
            "✔ Command Runtime Active",
            "✔ Dashboard Ready",
            "✔ Event System Ready",
            "✔ Configuration Loaded",
          ],
        },
        {
          title: "Available Workspaces",
          icon: "📦",
          content: [
            "🛡 Security",
            "👥 Community",
            "📊 Analytics",
            "🎫 Tickets",
            "📜 Logging",
            "💾 Backups",
            "🤖 AI Assistant",
            "⚙ Automation",
            "🌍 Integrations",
          ],
        },
        {
          title: "Recommended Next Steps",
          icon: "🚀",
          content: [
            "• Configure Moderation",
            "• Configure Welcome",
            "• Configure Logging",
            "• Review Permissions",
            "• Explore Workspaces",
          ],
        },
      ]),
    ],
    components: controlCenterButtons(),
  };
}
