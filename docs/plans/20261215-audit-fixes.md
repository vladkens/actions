# Fixes from the 2026-12-15 audit

Two independent reviews of `main` at 3907c73 found no way for an outsider to reach a write token or the publish path. The person chose the fixes on 2026-12-15: pin the third-party actions, refuse pre-releases, keep every release step safe to re-run, make `v1` a branch, and fix the small things.

- [x] Third-party actions pinned by commit SHA with the version beside it, at their newest release (setup-uv v8.3.2 to v10.4.2, whose breaking changes are cache defaults the build turns off anyway).
- [x] release-check refuses a version that is not a plain `X.Y.Z`: GitHub, npm and the formula would take a pre-release for a normal release, and npm refuses one without `--tag` after the tag and release are out.
- [x] rust-publish publishes to crates.io last, after the tag, the release and the attestations, so whatever fails before it a re-run does again.
- [x] homebrew-bump leaves a formula that is already at a newer version: a re-run of an older release no longer moves it back.
- [x] dev-release skips when its branch is gone (a run re-run after the branch's merge), instead of failing on the 404.
- [x] Small fixes: a `## ` or `---` line in fenced code no longer cuts the changelog notes; a `$&` in a formula URL stays as it is; npm-publish's setup-node restores no cache; py-publish reads a Poetry name and runs Python with `-I`; test.yml's `file | grep -q` pipes, which race under pipefail; `agents.md` renamed to `AGENTS.md`.
- [ ] test.yml green on the PR.
- [ ] `v1` a branch instead of a tag, at the merged commit, with the person's approval.
