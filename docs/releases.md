# How a release gets into the catalog

A design, not built yet. Nothing in a product's repository has to change for it to work.

## The idea

The catalog looks for new releases itself. A workflow here compares the newest release of each product with its newest version file, writes the missing file, checks it, and opens a pull request.

The other way round, where each product writes to the catalog, needs a secret in every product repository that can change the catalog. This way the only thing that can write here is the catalog's own workflow, with the token GitHub gives it for that one run.

## What runs

`.github/workflows/new-versions.yml`, in this repository:

- **Every hour**, as the net under everything.
- **At once, when a product asks.** nfty, crispr, Akira and Kata already tell vaporsoft.dev to rebuild when a release is published (`notify-site.yml`). One more request in that step can tell the catalog too. It needs a token for this repository, and without one the hourly run picks the release up.
- **By hand**, for one product.

```yaml
on:
  schedule: [{ cron: '17 * * * *' }]
  repository_dispatch: { types: [release] }
  workflow_dispatch: { inputs: { id: { type: string } } }
permissions:
  contents: write
  pull-requests: write
```

A request only says "look now". Its contents are never used, so a leaked token can't put anything in the catalog.

## What it does for each product

1. **Find the newest version.**
   - `app` and `theme`: the releases of `repo`, leaving out drafts. The tag without its `v` is the version.
   - `library`: the newest version that all of its packages have on NuGet or npm. A release can be on GitHub before its packages are there, so the next run tries again.
   - `web`: nothing to do. The weekly check sees whether a web app can still be installed.
2. **Stop if it is there**, or if it is older than the newest version file.
3. **Write the file.** Copy the newest version file and replace the old version with the new one in `version`, each `url` and each `folder`. That fits every product today, because their file names differ only in the version.
4. **Fill in `size` and `sha256`** from the downloaded file, and compare the hash with the `digest` that GitHub gives for it.
5. **Run the checks** in this repository. `check:downloads` opens the archive and sees that the programs are where the file says.
6. **Open a pull request** from `release/<id>-<version>`, called `feat(nfty): add 2.14.0`. If one is open for that version, leave it.

If a step fails, for example because a file has a new name, no file is written. The run fails and says which product and why, and you write that version file by hand once. The next release copies from yours.

## Who merges

Pull requests that a workflow opens with GitHub's own token wait for someone to press "Approve and run" before CI starts. So each version takes two clicks: approve the run, then merge. That is a good place to start, since a merge here is what reaches people's computers.

If that becomes a chore, a small GitHub App can open the pull requests instead. CI then starts by itself, and the pull request can merge itself once CI passes.

## To set up when it is built

- In this repository's settings, allow GitHub Actions to create pull requests.
- For the quick path, a fine-grained token for this repository alone, added to each product as a secret.
- nfty and crispr build their files on your computer and upload them. The release should be published only when every file is there: keep it a draft until then, or the catalog may see it half full. The next run would mend that, because a file that is missing stops step 4.
