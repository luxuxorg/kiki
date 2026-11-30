export interface UpdateArgs {
    help: boolean;
    overwritePrompts: boolean;
}
/** Parse `kiki update` options; `--overwrite-prompts` is the only added flag. */
export declare function parseUpdateArgs(args: string[]): UpdateArgs;
export declare function update(args?: string[] | string): Promise<void>;
//# sourceMappingURL=update.d.ts.map