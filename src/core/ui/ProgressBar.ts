export class ProgressBar {
  static generate(
    percent: number,
    length = 20,
    filled = "█",
    empty = "░"
  ): string {
    const progress = Math.max(0, Math.min(100, percent));

    const filledLength = Math.round((progress / 100) * length);

    return (
      filled.repeat(filledLength) +
      empty.repeat(length - filledLength) +
      ` ${progress}%`
    );
  }
}
