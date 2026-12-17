import { PROJECT_SETTINGS_PATH, sparseCheckoutOf } from "@shared/projectFiles";
import { git } from "./git";

/**
 * The sparse-checkout patterns the project's own `.infinitary/settings.json`
 * lists at `sha` (docs/project-files.md, "Settings"), read from that commit
 * so a tree can be made sparse before its files are written. None for no
 * file, a faulty one or one that lists none.
 */
export async function sparsePatternsAt(repoDir: string, sha: string): Promise<string[]> {
  if (!sha) return [];
  try {
    return sparseCheckoutOf(await git(repoDir, ["show", `${sha}:${PROJECT_SETTINGS_PATH}`]));
  } catch {
    return [];
  }
}

/**
 * Leaves the tree at `cwd` with exactly the configured patterns, or with
 * every file when none are configured. A pooled tree comes back with
 * whatever its last task left, so it is set either way. Sparse-checkout
 * only saves disk: a failure is logged and the tree is widened, never
 * left half-trimmed. A task that reads a trimmed path widens its own copy
 * with `git sparse-checkout disable`.
 */
export async function setSparseCheckout(cwd: string, patterns: string[]): Promise<void> {
  try {
    if (patterns.length > 0) await git(cwd, ["sparse-checkout", "set", "--no-cone", ...patterns]);
    else await git(cwd, ["sparse-checkout", "disable"]);
  } catch (caught) {
    console.warn(`[workspace] sparse-checkout could not be set in ${cwd}:`, caught);
    await git(cwd, ["sparse-checkout", "disable"]).catch(() => {});
  }
}
