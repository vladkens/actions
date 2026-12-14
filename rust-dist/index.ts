import { existsSync, mkdirSync, readdirSync, realpathSync, rmSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

import { env, fail, input, main, required, run, setOutput } from "../lib/core.ts"
import {
  archiveName,
  isApple,
  isShipped,
  isWindows,
  parseTargets,
  profileDir,
  settledVersions,
} from "./dist.ts"

type Metadata = {
  target_directory: string
  packages: { name: string; manifest_path: string; targets: { name: string; kind: string[] }[] }[]
}

// The newest cargo-solo that is a week old and not yanked: nothing to update by hand, and a broken
// release is usually yanked within days. From crates.io's sparse index, the file cargo reads.
const settled = async (): Promise<string> => {
  const res = await fetch("https://index.crates.io/ca/rg/cargo-solo")
  if (!res.ok) fail(`crates.io index of cargo-solo: HTTP ${res.status}`)
  const [version] = settledVersions(await res.text(), Date.now() - 7 * 86_400_000)
  return version || fail("crates.io: no cargo-solo release a week old and not yanked")
}

await main(async () => {
  if (input("working-directory")) process.chdir(input("working-directory"))

  const targets = parseTargets(required("targets"))
  const name = input("name") || env("GITHUB_REPOSITORY").split("/")[1]
  const meta = JSON.parse(
    run("cargo", ["metadata", "--no-deps", "--format-version", "1"]),
  ) as Metadata
  const own = realpathSync("Cargo.toml")
  const pkg = meta.packages.find(x => realpathSync(x.manifest_path) === own)
  if (!pkg) fail("Cargo.toml has no [package] to build binaries from")

  const bins = pkg.targets.filter(t => t.kind.includes("bin")).map(t => t.name)
  if (!bins.length) fail(`${pkg.name} has no binary: a library needs no targets`)

  const apple = targets.filter(isApple)
  const other = targets.filter(t => !isApple(t))
  if (apple.length && process.platform !== "darwin")
    fail(`${apple.join(", ")} needs a macOS runner`)
  if (other.length && process.platform === "win32")
    fail(`${other.join(", ")} needs a Linux or macOS runner`)

  // A profile with debug info then leaves `<bin>.dSYM` next to the binary, shipped with it.
  const profile = input("profile") || "release"
  const packed = {
    [`CARGO_PROFILE_${profile.toUpperCase().replace(/-/g, "_")}_SPLIT_DEBUGINFO`]: "packed",
  }
  for (const target of apple) {
    run("rustup", ["target", "add", target])
    run("cargo", ["build", "--profile", profile, "--locked", "--target", target], {
      env: packed,
      stream: true,
    })
  }

  // Linux and Windows from Linux or macOS, without Docker or Zig: cargo-solo runs the runner's clang
  // and rustup's lld with Debian's glibc 2.28, musl and mingw-w64, and adds the targets itself.
  if (other.length) {
    // Into ~/.cargo/bin, which rust-build caches: when it holds this version, nothing is built.
    run("cargo", ["install", "--locked", `cargo-solo@${await settled()}`], { stream: true })
    run(
      "cargo",
      ["solo", "build", "--profile", profile, "--locked", ...other.flatMap(t => ["--target", t])],
      {
        // rust-build caches it, the same path on Linux and macOS
        env: {
          CARGO_SOLO_CACHE: process.env.CARGO_SOLO_CACHE || join(homedir(), ".cache/cargo-solo"),
        },
        stream: true,
      },
    )
  }

  const out = "target/distrib"
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  const shipped = readdirSync(".").filter(isShipped).sort()
  const archives = []
  for (const target of targets) {
    const dir = join(meta.target_directory, target, profileDir(profile))
    const files = bins.map(b => (isWindows(target) ? `${b}.exe` : b))
    for (const f of files) if (!existsSync(join(dir, f))) fail(`no ${join(dir, f)} after the build`)

    if (isApple(target))
      files.push(...bins.map(b => `${b}.dSYM`).filter(d => existsSync(join(dir, d))))

    const archive = join(out, archiveName(name, target))
    if (isWindows(target)) {
      run("zip", ["-jq", archive, ...shipped, ...files.map(f => join(dir, f))])
    } else {
      run("tar", ["czhf", archive, ...shipped, "-C", dir, ...files])
    }

    archives.push(archive)
  }

  setOutput("files", archives.join("\n"))
  console.log(
    `${archives.length} archive(s), ${profile} profile, with ${[...bins, ...shipped].join(", ")}:\n${archives.join("\n")}`,
  )
})
