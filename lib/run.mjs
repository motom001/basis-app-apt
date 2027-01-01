import { execFileSync } from "node:child_process";

/** Runs a program without a shell and gives back what it prints. */
export const run = (program, args, options = {}) =>
  execFileSync(program, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...options });

/** True when `a` is the higher version in the order of dpkg, where `~` comes before everything. */
export function newer(a, b) {
  try {
    run("dpkg", ["--compare-versions", a, "gt", b]);
    return true;
  } catch (error) {
    if (error.status === 1) return false;
    throw error;
  }
}
