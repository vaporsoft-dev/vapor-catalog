# vapor catalog

The list of products that `vapor`, Vaporsoft's package manager, can install: what each one is, where its files are, and the SHA-256 of each.

[SPEC.md](SPEC.md) is the standard: every field and every rule. [docs/decisions.md](docs/decisions.md) says why it is the way it is, [docs/web-apps.md](docs/web-apps.md) what browsers allow, and [docs/releases.md](docs/releases.md) is the plan for adding releases by themselves.

The products are in [packages/](packages): nfty, crispr, Akira, the design system, the themes and Kata.

## Add a version

1. Copy the newest version file of the product and name it after the new version.
2. Change `version`, and `url`, `sha256`, `size` and `folder` of each download.
3. Run the checks below and open a pull request.

`sha256sum <file>` gives the hash, or `Get-FileHash <file>` in PowerShell, which writes it in capitals: make it lowercase.

A version file on main never changes. If a version turns out to be bad, name it under `pulled` in the product's `about.json`, with the reason.

## Add a product

Make a folder in `packages/` named after its id, with an `about.json` and a first version file. VS Code shows what each field is for as you type.

## Checks

You need Node 22 or later.

```sh
npm ci
npm run check                            # every file follows the standard
npm run check:published -- origin/main   # no published version has changed
npm run check:downloads -- --since origin/main   # the new files are what they say
npm run format                           # lay the files out the standard way
npm test                                 # the checks themselves
```

`npm run check:downloads` alone downloads everything, about 330 MB. CI runs all of this on every pull request, and downloads everything once a week.

## Versions of this repository

The version in `package.json` counts the standard, the schemas and the checks, by Semantic Versioning 2.0.0. New products and versions of them don't raise it. A tag is `v` and that version, on main.
