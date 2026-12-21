import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
for (const f of execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean)) {
  const source = readFileSync(f, "utf8");
  if (
    /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----|gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[\w]{40,}|ya29\.[\w.-]{20,}|GOCSPX-[\w-]{12,}|["'](?:private_key|refresh_token|client_secret)["']\s*:\s*["'][^"']+/i.test(
      source,
    )
  )
    throw Error("Potential secret in " + f);
}
console.log("No matching credential signatures");
