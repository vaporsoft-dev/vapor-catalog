# Catalog contract

Both readers start with `good/`, a small catalog with all four kinds. The
products and downloads are examples. The tests never fetch those downloads.

Each entry in `cases.json` describes one change. Start with a fresh copy of
`good/` and copy the contents of the named folder over it, keeping the paths.
If the folder has `remove.txt`, remove the listed paths instead. If it has
`rename.txt`, rename the path on the first line to the one on the second.
This lets us test a Windows device name without checking it out on Windows.

- `reason` describes the change. `path` names the file or folder that causes
  the problem. Other problems can follow from it.
- `catalog` is the pattern that must match a diagnostic for that path from
  this repository's checks.
- `vapor` says what the format 1 reader does.

| Result | What vapor does |
| --- | --- |
| `stop` | Reject the catalog |
| `update` | Reject the newer catalog and ask for an update |
| `refuse` | Leave out the bad product or version and say why |
| `skip-format` | Leave out the newer product or version and mention the newer client |
| `skip-product` | Leave out a product with no description |
| `skip-program` | Warn about the unknown theme program and keep the known ones |
| `no-versions` | Show the product with no available version |
| `check-on-install` | Read the file and leave command conflicts to the install plan |
| `ignore` | Ignore files outside the catalog's JSON layout |
| `accept` | Read the data regardless of line endings or the editor's schema hint |

See [the standard](../../SPEC.md) for the rules. Run `npm test` in the catalog
repository to check every entry.
