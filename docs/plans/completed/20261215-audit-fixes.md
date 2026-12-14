# Fixes from the 2026-12-15 audit

Done: 2026-12-15, PRs #18 and #19

Two independent reviews of `main` at 3907c73 found no way for an outsider to reach a write token or the publish path. The person chose the fixes on 2026-12-15: pin the third-party actions, refuse pre-releases, keep every release step safe to re-run, move the repos to `@main`, and fix the small things.

- [x] Third-party actions pinned by commit SHA with the version beside it, at their newest release (setup-uv v8.3.2 to v10.4.2, whose breaking changes are cache defaults the build turns off anyway).
- [x] release-check refuses a version that is not a plain `X.Y.Z`: GitHub, npm and the formula would take a pre-release for a normal release, and npm refuses one without `--tag` after the tag and release are out.
- [x] rust-publish publishes to crates.io last, after the tag, the release and the attestations, so whatever fails before it a re-run does again.
- [x] homebrew-bump leaves a formula that is already at a newer version: a re-run of an older release no longer moves it back.
- [x] dev-release skips when its branch is gone (a run re-run after the branch's merge), instead of failing on the 404.
- [x] Small fixes: a `## ` or `---` line in fenced code no longer cuts the changelog notes; a `$&` in a formula URL stays as it is; npm-publish's setup-node restores no cache; py-publish reads a Poetry name and runs Python with `-I`; test.yml's `file | grep -q` pipes, which race under pipefail; `agents.md` renamed to `AGENTS.md`.
- [x] rust-publish takes rust-build's "nothing built" marker only outside a release: on a release the file check refuses it, so it can no longer skip `pack` and the check.
- [x] Repos use the actions at `@main` (main changes only through the person's PRs); an action run from any other ref but a commit SHA warns to move to `@main`, so repos move as they are touched. `v1` moves once to the merged commit and then stays.
- [x] test.yml green on the PRs, the release jobs through a run started by hand on the branch.

## Result

Third-party actions run at pinned commits, only `X.Y.Z` versions are released, crates.io comes last in a Rust release, and a re-run of an older release leaves the formula alone. The repos keep working through the frozen `v1` and see a warning in every run until they use `@main`.
