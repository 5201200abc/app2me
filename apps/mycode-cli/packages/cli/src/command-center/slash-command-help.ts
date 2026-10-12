import { BUILTIN_MYCODE_SLASH_COMMAND_HELP_ENTRIES, type BuiltinMyCodeSlashCommandHelpEntry } from "@mycode/shared";

export type SlashCommandHelpEntry = BuiltinMyCodeSlashCommandHelpEntry;

export const SLASH_COMMAND_HELP_ENTRIES: readonly SlashCommandHelpEntry[] = [
  ...BUILTIN_MYCODE_SLASH_COMMAND_HELP_ENTRIES,
  {
    details: ["Closes the interactive CLI and releases its session resources without sending a model prompt."],
    name: "exit",
    summary: "Exit the interactive CLI.",
    usage: "/exit",
  },
];
