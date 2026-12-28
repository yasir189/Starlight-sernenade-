import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../../../types/Command.js";

class Calculator {
  private tokens: string[];
  private position = 0;

  constructor(expression: string) {
    const compact = expression.replace(/\s+/g, "");
    const tokens = compact.match(/(?:\d+(?:\.\d*)?|\.\d+|[()+\-*/%^])/g);

    if (!tokens || tokens.join("") !== compact) {
      throw new Error("Invalid characters");
    }

    this.tokens = tokens;
  }

  private peek(): string | undefined {
    return this.tokens[this.position];
  }

  private take(): string {
    const token = this.tokens[this.position++];
    if (token === undefined) throw new Error("Incomplete expression");
    return token;
  }

  private primary(): number {
    if (this.peek() === "(") {
      this.take();
      const value = this.expression();
      if (this.take() !== ")") throw new Error("Missing closing bracket");
      return value;
    }

    const token = this.take();
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) {
      throw new Error("Expected a number");
    }

    return Number(token);
  }

  private power(): number {
    const value = this.primary();

    if (this.peek() === "^") {
      this.take();
      return Math.pow(value, this.unary());
    }

    return value;
  }

  private unary(): number {
    if (this.peek() === "+") {
      this.take();
      return this.unary();
    }

    if (this.peek() === "-") {
      this.take();
      return -this.unary();
    }

    return this.power();
  }

  private term(): number {
    let value = this.unary();

    while (["*", "/", "%"].includes(this.peek() ?? "")) {
      const operator = this.take();
      const right = this.unary();

      if ((operator === "/" || operator === "%") && right === 0) {
        throw new Error("Cannot divide by zero");
      }

      if (operator === "*") value *= right;
      if (operator === "/") value /= right;
      if (operator === "%") value %= right;
    }

    return value;
  }

  private expression(): number {
    let value = this.term();

    while (this.peek() === "+" || this.peek() === "-") {
      const operator = this.take();
      const right = this.term();
      value = operator === "+" ? value + right : value - right;
    }

    return value;
  }

  calculate(): number {
    const result = this.expression();

    if (this.position !== this.tokens.length || !Number.isFinite(result)) {
      throw new Error("Invalid or out-of-range result");
    }

    return result;
  }
}

export const calculateCommand: Command = {
  name: "calculate",
  description: "Safely calculate a mathematical expression",
  aliases: ["calc", "math"],
  slash: true,
  prefix: true,
  cooldown: 2,

  buildSlashCommand: () =>
    new SlashCommandBuilder()
      .setName("calculate")
      .setDescription("Safely calculate a mathematical expression")
      .addStringOption(option =>
        option
          .setName("expression")
          .setDescription("Example: (12 + 8) * 3")
          .setRequired(true)
          .setMaxLength(100),
      ),

  async execute(context) {
    const expression = context.interaction
      ? context.interaction.options.getString("expression", true)
      : context.args.join(" ");

    try {
      if (!expression || expression.length > 100) {
        throw new Error("Expression must contain 1–100 characters");
      }

      const result = new Calculator(expression).calculate();
      const embed = new EmbedBuilder()
        .setColor(0x7c3aed)
        .setTitle("🧮 Calculation")
        .addFields(
          { name: "Expression", value: `\`${expression}\`` },
          { name: "Result", value: `\`${Number(result.toPrecision(12))}\`` },
        )
        .setFooter({ text: "Starlight Sernenade • Safe Math" });

      if (context.interaction) {
        await context.interaction.reply({ embeds: [embed], ephemeral: true });
      } else if (context.message) {
        await context.message.reply({ embeds: [embed] });
      }
    } catch {
      const content =
        "❌ Invalid expression. Try `s!calculate (12 + 8) * 3`.";

      if (context.interaction) {
        await context.interaction.reply({ content, ephemeral: true });
      } else if (context.message) {
        await context.message.reply({ content });
      }
    }
  },
};
