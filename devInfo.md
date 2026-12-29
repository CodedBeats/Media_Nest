# Personal Dev Notes

## CMDs
run `npm run dev` to start the local dev server (for building react UI)
run `vercel dev` to start the vercel dev server (for testing API integrations)
### Verify
run `npm run verify` to run checks 1, 2, 4 and 6 below in order (stops at the first one that fails)

1. run `npx tsc -b --noEmit` to typecheck everything (what `npm run build` runs first, without building)
2. run `npm run lint` to lint the whole project
3. run `npx eslint src/path/to/file.tsx` to lint just the files you touched
4. run `npm run build` to typecheck + make a prod bundle (catches things dev mode lets through)
5. run `npm run preview` to serve that build locally and click through it
6. run `git diff --stat` to see how much changed per file (a huge number on a small edit = a formatter rewrote it)
7. run `git diff -w` to see changes ignoring whitespace

3, 5 and 7 are left out of `verify`: 3 needs a file path, 5 never exits, 7 opens a pager.
`verify` runs the bundle step as `vite build` since 1 already did the typecheck.

## Prod
pull from master into vercel-deployment, push

## GIT
### Branches
- auth
- firebase
- anilist-api
- omdb-api
- tvmaze-api
- ui
- vercel-deployment <!-- prod branch -->
- docs

