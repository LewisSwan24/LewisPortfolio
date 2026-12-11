# Bundle sizes, per release

Each release saves the per-route bundle snapshot that `pnpm budget:check --json`
writes: gzip sizes of every route chunk (keyed by its `chunks/app` path with the
content hash removed), the total JS and CSS, and the app CSS. Sizes are in kB,
rounded to 0.01.

CI writes the same file on every push as the `bundle-stats` artifact (90 days) and
compares a pull request with master's. This folder keeps one snapshot per release, so
releases can be compared after those artifacts expire.

To measure locally:

```sh
pnpm build
pnpm budget:check --json scripts/bundle-history/v<version>.json
```

`v7.1.0.json` was measured on 10 Dec 2026 from a production build of the release
branch, on top of master `7040ce6`, before the tag. The v7.0.0 tree has no `--json` option, so there is no
v7.0.0 snapshot.

`v7.2.0.json` was measured on 11 Dec 2026 from a production build of the release
branch, on top of master `30ed079`, before the tag.
