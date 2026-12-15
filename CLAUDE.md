# Notes for Claude Code

Read `README.md` first for the stack, the commands and what CI blocks. This file holds only what
has already cost a round trip.

## Changing the resume

The resume lives in three places that must say the same thing, in this order:

1. The send files, kept outside this repo. They are the source.
2. `public/resume/lewis-dong-resume-{en,zh}.pdf`: copies of the PDFs built from them. Never run
   `pnpm resume:pdf` over them.
3. `src/lib/resume/resume-copy.ts`: the text of `/resume`.

After copying in new PDFs, run `pnpm resume:text`, then `pnpm vitest run tests/lib/resume-sync.test.ts`.
It fails when the page and the PDF differ in either direction. Fix the wording, not the test; text
that belongs only in the PDF goes on the `PDF_ONLY` list.

## Changing how a page looks

The `compare` check matches the first screen of twelve pages with stored screenshots. The list is in
`e2e/v72-visual.spec.ts`. Changing the visible text of one of them, such as the intro of `/resume`,
makes it fail, so refresh the screenshots in the same pull request:

1. Push the branch, then `gh workflow run visual.yml --ref <branch> -f update=true`. Screenshots are
   only ever made on CI, never on Windows or macOS.
2. The run commits to the branch. Pull, look at the new images, and check that no other page changed.
3. That commit starts no checks. Push one more commit so they run on it; an empty one will do.

## Running browser tests locally

If Playwright says its browser is missing, use the installed Chrome instead of downloading one: a
temporary config with `channel: "chrome"`, deleted afterwards.
