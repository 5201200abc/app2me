import {
  BUILTIN_MYCODE_SLASH_COMMAND_HELP_ENTRIES,
  type BuiltinMyCodeSlashCommandHelpEntry,
} from "@mycode/shared";

export type SlashCommandHelpEntry = BuiltinMyCodeSlashCommandHelpEntry;

export const SLASH_COMMAND_HELP_ENTRIES: readonly SlashCommandHelpEntry[] = [
  ...BUILTIN_MYCODE_SLASH_COMMAND_HELP_ENTRIES.map((entry) => entry.name === "effort"
    ? { ...entry, details: [
      "Submit /effort or /variant to open the horizontal level selector.",
      "Use Left/Right to select, Enter to confirm, or Escape to cancel.",
      "Use /effort list for the textual list, or /effort <level> to switch directly.",
    ] }
    : entry),
  {
    details: ["Closes the interactive CLI and releases its session resources without sending a model prompt."],
    name: "exit",
    summary: "Exit the interactive CLI.",
    usage: "/exit",
  },
];
