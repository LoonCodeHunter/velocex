export type VelocexCommand = 'init' | 'add' | 'examples' | 'inspect' | 'doctor' | 'build' | 'test';
export interface ParsedCommand { readonly command: VelocexCommand | 'help' | 'version'; readonly args: readonly string[]; readonly flags: Readonly<Record<string, string | boolean>>; }
export function parseCommand(argv: readonly string[]): ParsedCommand {
  const [raw = 'help', ...rest] = argv; const flags: Record<string, string | boolean> = {}; const args: string[] = [];
  for (let i = 0; i < rest.length; i += 1) { const value = rest[i]!; if (value.startsWith('--')) { const [key, inline] = value.slice(2).split('=', 2); if (!key) continue; if (inline !== undefined) flags[key] = inline; else if (rest[i + 1] && !rest[i + 1]!.startsWith('--')) flags[key] = rest[++i]!; else flags[key] = true; } else args.push(value); }
  const valid: readonly string[] = ['init', 'add', 'examples', 'inspect', 'doctor', 'build', 'test', 'help', '--help', '-h', 'version', '--version', '-v'];
  if (!valid.includes(raw)) throw new RangeError(`Unknown Velocex command: ${raw}`);
  const command = raw === '-h' || raw === '--help' ? 'help' : raw === '-v' || raw === '--version' ? 'version' : raw as ParsedCommand['command'];
  return Object.freeze({ command, args: Object.freeze(args), flags: Object.freeze(flags) });
}
export const CLI_COMMANDS = Object.freeze({ init: 'Create a Velocex project configuration', add: 'Add an optional Velocex integration', examples: 'List or copy a runnable Velocex example', inspect: 'Inspect package metadata and exports', doctor: 'Check runtime and project prerequisites', build: 'Build ESM, CommonJS and TypeScript declarations', test: 'Run the Velocex test suite' });
