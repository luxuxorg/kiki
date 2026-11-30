import { parseScope } from '../args.js';
import { installGlobalFiles } from '../opencode-config.js';
/** Parse `kiki update` options; `--overwrite-prompts` is the only added flag. */
export function parseUpdateArgs(args) {
    let overwritePrompts = false;
    const rest = [];
    for (const arg of args) {
        if (arg !== '--overwrite-prompts') {
            rest.push(arg);
            continue;
        }
        if (overwritePrompts)
            throw new Error('update: --overwrite-prompts may be given once.');
        overwritePrompts = true;
    }
    const { help } = parseScope(rest, 'update', false);
    return { help, overwritePrompts };
}
export async function update(args = []) {
    const { help, overwritePrompts } = parseUpdateArgs(typeof args === 'string' ? [args] : args);
    if (help) {
        console.log('Usage: kiki update [--global] [--overwrite-prompts] — update the global installation; projects are untouched.');
        return;
    }
    installGlobalFiles(undefined, true, overwritePrompts);
}
//# sourceMappingURL=update.js.map