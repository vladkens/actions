import assert from "node:assert/strict"
import { test } from "node:test"

import {
  archiveName,
  isApple,
  isShipped,
  parseTargets,
  profileDir,
  settledVersions,
} from "../rust-dist/dist.ts"

test("targets from spaces, commas and lines", () => {
  assert.deepEqual(parseTargets(" a-apple-darwin, b-unknown-linux-gnu\nc-pc-windows-gnu "), [
    "a-apple-darwin",
    "b-unknown-linux-gnu",
    "c-pc-windows-gnu",
  ])
  assert.deepEqual(parseTargets(""), [])
})

test("archive names", () => {
  assert.equal(
    archiveName("unjar", "aarch64-apple-darwin"),
    "unjar-dev-aarch64-apple-darwin.tar.gz",
  )
  assert.equal(
    archiveName("clankr", "x86_64-pc-windows-gnu"),
    "clankr-dev-x86_64-pc-windows-gnu.zip",
  )
  assert.equal(isApple("x86_64-apple-darwin"), true)
  assert.equal(isApple("x86_64-unknown-linux-gnu"), false)
})

test("shipped files: the readme and license files only", () => {
  const files = [
    "readme.md",
    "README.md",
    "LICENSE",
    "LICENSE-MIT",
    "license.txt",
    "COPYING",
    "Cargo.toml",
    "readme-old.md",
    "licenses",
  ]
  assert.deepEqual(files.filter(isShipped), [
    "readme.md",
    "README.md",
    "LICENSE",
    "LICENSE-MIT",
    "license.txt",
    "COPYING",
  ])
})

test("profile directories", () => {
  assert.equal(profileDir("release"), "release")
  assert.equal(profileDir("dist"), "dist")
  assert.equal(profileDir("dev"), "debug")
})

test("settled versions: final, a week old, not yanked, newest first", () => {
  const at = (vers: string, day: number, yanked = false) =>
    JSON.stringify({ vers, yanked, pubtime: new Date(Date.UTC(2026, 10, day)).toISOString() })
  const index = [
    at("0.9.0", 1),
    at("0.10.0", 2),
    at("0.9.1", 3),
    at("0.10.1", 4, true),
    at("0.11.0-rc.1", 4),
    at("0.11.0", 9),
    at("1.0.0+build", 5),
    "",
  ].join("\n")
  assert.deepEqual(settledVersions(index, Date.UTC(2026, 10, 8)), ["0.10.0", "0.9.1", "0.9.0"])
})
