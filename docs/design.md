# vapor design document

December 27, 2026. The Markdown copy of the design document.

Contents: [the plan](#the-plan), [commands](#commands), [code structure](#code-structure), [catalog format 1](#catalog-format-1), [checks and sources](#checks-and-sources).

`vapor` is one small program for Windows, Linux and macOS that installs what Vaporsoft offers, and anything else you choose to list. This document settles its commands, its behaviour and how the code is built. Nothing is implemented yet.

## The plan

### In short

- **Eleven commands.** `vapor`, `search`, `info`, `install`, `add`, `upgrade`, `rollback`, `remove`, `list`, `source` and `setup`. Each one is under Commands with its options, steps, output and failures.
- **An upgrade never touches what works.** A new version is unpacked beside the old one, checked, and switched to in one step. A failure or a power cut leaves the old version in use.
- **.NET 11 with Native AOT.** The result is one file that needs nothing installed. A trial build with the chosen libraries, made with .NET 10 on Linux, was 9 MB and started in 5 ms.
- **Three code projects and one tiny Windows launcher.** Rules and choices sit in one project that can't touch the disk, the network or the screen. That is what keeps the code from tangling, and the compiler enforces it.
- **The catalog format stays as you approved it.** Five clarifications to the wording were added on December 27, 2026.

### Choices that are yours

| Choice | Options | Recommendation |
| --- | --- | --- |
| Which .NET | .NET 11 is the latest, from November 10, 2026. .NET 10 is the long-term release. Microsoft supports both [until November 14, 2028](https://dotnet.microsoft.com/en-US/platform/support/policy/dotnet-core) | .NET 11. The long-term release no longer lasts longer, and C# 15 in .NET 11 has two features this design uses |
| How libraries leave a project | `vapor add` only, or `vapor remove akira` as well | `add` only. `remove` then prints the exact `dotnet` or `npm` line, so your project file has one owner |
| Signing on Windows | Unsigned at first, or [Azure Artifact Signing](https://learn.microsoft.com/windows/apps/package-and-deploy/code-signing-options) at about $9.99 a month, open to individuals in the USA and Canada | None from here, since it costs money. Unsigned programs get a strong SmartScreen warning when downloaded in a browser. Signed ones still warn until they earn a reputation |
| Where the code lives | `vaporsoft-dev/vapor`, public, MIT, like the design system | That one. It is created only when you say so |

### How the parts fit

```text
catalog (JSON on GitHub) ──> vaporsoft.dev shows each product with its command
        │
        v
      vapor <── the program files, from GitHub releases
        ├──> apps         your own folder          nfty, crispr
        ├──> libraries    dotnet or npm            akira, design-system
        ├──> themes       VS Code                  themes
        └──> web apps     the browser asks you     kata
```

The catalog says what exists. `vapor` does the work on the computer. The website only reads the same files, so the two never disagree.

### Build order

Each step is one pull request, or a few, that you can try before the next begins. Below 1.0 each step raises the MINOR version, so step 1 is `0.1.0-alpha`.

| Step | What is in it | You can then |
| --- | --- | --- |
| 0. The empty shell | Repository, protections, projects, analyzers, tests and CI on the three systems. `vapor --version` builds as one native file on each | See every check run green before there is code to argue about |
| 1. Read the catalog | Reading, checking and choosing versions. `vapor`, `search`, `info`, `--json`. The shared test catalog | Browse the six products |
| 2. Install an app | Download, unpack, record, commands, shortcuts. `install` and `list` | Install nfty on Windows and Linux, and crispr on Windows |
| 3. Change and undo | `upgrade`, `rollback`, `remove`, kept folders, recovery after a stop at any point | Upgrade nfty and go back without losing settings |
| 4. vapor installs itself | `setup`, PATH, the two install scripts, the release workflow | Give the one-line install to someone else. This is the first public release |
| 5. Themes | VS Code | Install the themes |
| 6. Libraries | `add` with `dotnet` and `npm` | Add Akira to a project |
| 7. Web apps | The browser flow for Kata | Install Kata |
| 8. Other catalogs | `source add`, `remove` and `list`, name clashes | Add somebody else's list |

Steps 5 to 8 don't depend on each other and can change places. Steps 2, 3, 4 and 7 each need a try on a real Windows PC before they merge.

### Clarifications to the catalog standard

Working the commands through found five gaps in the wording. You agreed to close them on December 27, 2026, and `SPEC.md` now has them. None changes a JSON file, so the format number stays 1.

| Where | What it says now | Why |
| --- | --- | --- |
| Libraries | A client calls `npm` with `--ignore-scripts` | The standard says nothing from a product may run during an install. npm runs packages' install scripts by default [before version 12](https://github.blog/changelog/2026-06-09-upcoming-breaking-changes-for-npm-v12/) |
| What a client must refuse, on the computer | On Windows, a tool that is a `.cmd` file only gets arguments made of letters, digits and `@ / . _ -` | The standard says never through a shell. On Windows `npm` and `code` are `.cmd` files, and Windows always runs those through its shell. This keeps the protection the rule is there for |
| Several catalogs | A catalog's own archive has limits too: 64 MB unpacked, 20,000 entries, and the same path rules as products | The standard limits what a product unpacks to, but not a catalog, which can also come from anyone |
| Several catalogs | Only the `vaporsoft` catalog may list a product called `vapor` or `vaporsoft` | Those two commands are protected already. The product names are not |
| When the format changes | The files for `vapor` itself stay on format 1 for good | An old `vapor` skips formats it doesn't know. If its own next version were in one, it could never update itself |

### Left out, and why

| Left out | Why |
| --- | --- |
| `vapor update` as a refresh, like `apt update` | vapor looks for news by itself before each command. `update` works as another word for `upgrade`, [as in winget](https://github.com/microsoft/winget-cli/blob/master/doc/windows/package-manager/winget/upgrade.md) |
| Pinning a version | `vapor upgrade nfty` upgrades one product, and a rollback already holds the bad version back |
| Products that need other products, and signatures on catalog files | Format 1 has neither |
| Installing for every user of a computer | It needs administrator rights, which the standard rules out |
| Usage statistics | Nobody asked for them, and a package tool that phones home loses trust |
| Plugins | A new kind of product is a small change to vapor. A plugin would be other people's code running inside it |
| pnpm, Yarn and Bun | Running `npm` in their projects would leave a second lock file. vapor sees theirs and prints the line to paste |
| Zed, macOS `.app` bundles, Linux icons | Format 1 doesn't describe them yet |
| Tab completion, and an entry in Windows' list of installed apps | Both are useful and can be added later without changing anything else |

## Commands

Eleven commands, the words people already know from winget, apt and Homebrew, and one set of rules for all of them. `vaporsoft` runs the same program, for computers where another tool owns the name `vapor`.

### All commands

| Command | What it does | Why it exists |
| --- | --- | --- |
| `vapor` | Shows what is on offer and what you have | Vaporsoft offers few enough products to fit on one screen, so the first screen can be the shop window |
| `vapor search <text>` | Finds products by id, name or summary, in every catalog | The first screen shows only Vaporsoft's catalog |
| `vapor info <product>` | Everything about one product, before you install it | What will be downloaded, from where, and which commands it adds |
| `vapor install <product>…` | Puts apps, themes and web apps on this computer | The main job |
| `vapor add <library>` | Adds a library to the project you are in | It changes a project and not the computer, so it has its own word |
| `vapor upgrade [product]…` | Moves to the newest version, for one product or all | Staying current in one go |
| `vapor rollback <product>` | Goes back to the version you had before | A bad release should cost seconds |
| `vapor remove <product>…` | Takes a product off this computer | Trying something should be easy to undo |
| `vapor list` | What vapor has installed, and what has news | Scripts need it, and so do you when something looks off |
| `vapor source list`, `add`, `remove` | Manages catalogs from other people | You asked to be able to list more |
| `vapor setup` | Puts vapor itself in place, and repairs it | One command for the first install, a broken PATH and leftovers |

`update` also works for `upgrade`, and `uninstall` for `remove`. There are no other second names. A typing mistake gets the nearest command as a suggestion.

#### Next to the tools people know

|  | Install | Newest version | Take off | Refresh the list |
| --- | --- | --- | --- | --- |
| **vapor** | `install` | `upgrade` or `update` | `remove` or `uninstall` | By itself |
| **winget** | `install` or `add` | `upgrade` or `update` | `uninstall`, `remove` or `rm` | `source update` |
| **apt** | `install` | `upgrade` | `remove`, or `purge` with settings | `update` |
| **Homebrew** | `install` | `upgrade` | `uninstall` | `update`, or by itself |
| **Scoop** | `install` | `update <app>` | `uninstall`, `-p` with settings | `update` |
| **dotnet tool** | `install` | `update` | `uninstall` | Not needed |

`install` and `add` mean the same in winget. In vapor they differ, because one changes your computer and the other your project. Using the wrong one gives you the right line to paste.

### Rules every command shares

#### Naming a product

- `nfty` is the product in the `vaporsoft` catalog, or in the only other catalog that has it.
- `somebody/nfty` names the catalog and always works.
- `nfty@2.12.0` asks for exactly that version. There is no `v`.

#### Options

| Option | On | What it does |
| --- | --- | --- |
| `--json` | All | One JSON object on standard output and nothing else. Never asks |
| `--yes`, `-y` | Commands that change something | Answers yes to a yes-or-no question. It never picks between options |
| `--dry-run` | Commands that change something | Shows the plan and stops |
| `--offline` | All | Uses only what is already on the computer |
| `--verbose` | All | Also shows each step, and the output of `dotnet`, `npm` and VS Code |
| `--help`, `-h` | All | Help for that command |
| `--version` | `vapor` | The version, alone on one line |

Two environment variables count as well. `NO_COLOR` turns colour off, and `VAPOR_HOME` puts everything vapor writes in one folder, which tests use.

#### Asking, and not asking

Every question comes before the first change, never halfway. vapor asks nothing when `--json` is on or when no person is at the terminal. It then does what needs no answer, and stops with code 5 where one is needed.

| Question | Without a person |
| --- | --- |
| Another program already has this command. Install anyway? | Stops. Only `--allow-clash` says yes, because a catalog could name its command `git` |
| Which package, or which project file? | Stops. Say it with `--for` or `--project` |
| Your version was pulled. Go back to an older one? | `--yes` |
| The version to roll back to was pulled. Go on? | `--yes` |
| Trust this new catalog? | `--yes` |
| Delete the folders this product keeps? | `--yes`, and only together with `--purge` |

#### Exit codes

| Code | Meaning |
| --- | --- |
| 0 | Done, also when there was nothing to do |
| 1 | Something failed that has no code of its own |
| 2 | The command is typed wrong, or doesn't fit this kind of product |
| 3 | No such product, version or catalog, or none for this computer |
| 4 | Refused for safety: a wrong hash, a bad archive, a pulled version |
| 5 | It needs an answer and got none, or the answer was no |
| 6 | The network or a server can't be reached |
| 7 | Busy: another vapor is working, or the product is running |
| 8 | A tool it depends on is missing or failed: `dotnet`, `npm`, VS Code, a browser |
| 130 | Stopped with Ctrl+C |

With several products, each is done on its own. One failure doesn't stop the others, and the code is that of the first failure.

#### Output for programs

Results go to standard output. Progress, questions and errors go to standard error, so `vapor list > file` holds only the list. With `--json`, the shape is the same for every command:

```json
{
  "format": 1,
  "command": "install",
  "ok": false,
  "results": [
    { "product": "vaporsoft/crispr", "kind": "app", "action": "installed", "version": "0.1.0", "previous": null },
    { "product": "vaporsoft/nfty", "kind": "app", "action": "failed",
      "error": { "code": "hash-mismatch", "exit": 4, "message": "The download isn't the file the catalog describes." } }
  ]
}
```

New fields may appear without notice. A field that goes away or changes meaning raises `format`. Error codes such as `hash-mismatch` never change their meaning, so scripts can rely on them. The words in `message` can.

### Command by command

#### vapor

```text
vapor [--json] [--offline]
```

Shows every product in the `vaporsoft` catalog, grouped by kind. Each has its newest version for this computer, and one word on where you stand: installed, an upgrade is there, or its summary. Libraries say which registries they are on. A product with nothing for this system still shows, with the systems it runs on.

It changes nothing. Without a network it shows the last catalog it read and says how old that is. If it has never read one, it stops with code 6.

#### vapor search

```text
vapor search <text> [--json]
```

Looks for the text in ids, names and summaries, in any capitals, across every catalog. Products from other catalogs show as `source/product`. Finding nothing is code 3.

#### vapor info

```text
vapor info <product>[@version] [--json]
```

Shows the summary, publisher, licence and links, the newest versions, and any pulled version with its reason. For an app it also shows the download's address, size and hash, the commands and shortcuts it adds, and the folders it keeps. For a library it lists the packages. `--json` gives the catalog's own fields.

#### vapor install

```text
vapor install <product>[@version]… [--pre] [--allow-clash] [--yes] [--dry-run]
```

| Option | What it does |
| --- | --- |
| `--pre` | Counts prereleases as well when choosing the newest |
| `--allow-clash` | Installs even though another program already has the command |

**App, such as nfty**

1. Read the catalog, if it has changed, and choose the version by the catalog's rules.
2. Check everything that can go wrong before downloading: a download for this computer, free command names, enough disk space.
3. Download to the cache. Stop at the first byte too many, then check the size and the SHA-256 before the file is opened.
4. Unpack into a new folder beside the other versions, checking every entry. Check that the programs named in the catalog are there.
5. Link in the folders the product keeps, such as `.nfty`.
6. Rename the folder to its version and write the record. This is the moment it counts as installed.
7. Make the commands and the shortcuts, and delete the download.

```text
■ nfty 2.13.0  Windows x64, from vaporsoft

  download   ━━━━━━━━━━━━━━━━────────   67%  57 of 85 MB
  check      waiting
  unpack     waiting
  finish     waiting

■ nfty 2.13.0 is installed
  Type nfty in a terminal, or open it from the Start menu.
```

**Theme, such as themes**

1. Find VS Code's `code` command. Without it, stop with code 8 and say how to add it.
2. Download and check the `.vsix`, as for an app.
3. Read the extension's id from the file itself, since the catalog doesn't have it. For Vaporsoft Themes that is `vaporsoft.vaporsoft-themes`.
4. Run `code --install-extension <file> --force`, then `code --list-extensions --show-versions`. Only when the new version is in that list is it installed.
5. Write the record, and keep the file so that a rollback works offline.

**Web app, such as kata**

The browser installs it and always asks, as the catalog standard says. vapor looks whether it is there already, picks a browser that can do it, opens the site, prints what to press, and waits up to five minutes for the app to appear. Nothing is recorded. Without a person at a screen it stops with code 5.

```text
■ Kata is open in Microsoft Edge

  Press App available in the address bar, then Install.
  waiting for it to appear    Ctrl+C to stop

■ Kata is installed in Microsoft Edge
```

**Library, such as akira**

Stops with code 2 and prints `vapor add akira`.

**Already installed.** The same version again says so and ends with 0. A different version named with `@` switches to it, also when it is older. Without `@`, an older installed version stays, and vapor says that `vapor upgrade nfty` moves it.

**When it fails**, nothing has changed, and it says what happened, why, and what to do:

```text
■ nfty was not installed

  The download isn't the file the catalog describes.
  expected  b39b0e4e4dae…
  received  71c04de19a02…

  Nothing was changed. Try again, and if it happens twice, tell the publisher:
  https://github.com/corderro-artz/nfty
```

#### vapor add

```text
vapor add <library>[@version] [--for <name>]… [--project <file>] [--pre] [--dry-run]
```

| Option | What it does |
| --- | --- |
| `--for` | Which package, by its word in the catalog: `--for windows --for linux` |
| `--project` | Which project file, when there are several |

1. Look in the current folder. One `.csproj`, `.fsproj` or `.vbproj` means NuGet, and a `package.json` means npm. With neither, stop with code 2.
2. Keep the packages for that registry. If one is left, take it. If several are, ask which, and accept more than one. vapor never guesses from the computer it runs on, because the app may run elsewhere.
3. Hand over to the project's own tool, with the exact version from the catalog:
   - `dotnet add <project> package <name> --version <version>`
   - `npm install --save-exact --ignore-scripts <name>@<version>`
4. Show the line it ran, and the result.

```text
■ akira 1.0.0-beta  for MyApp.csproj

  Which one does MyApp need?
  ■ windows   Vaporsoft.Akira.Windows
  □ linux     Vaporsoft.Akira.Linux
  □ macos     Vaporsoft.Akira.MacOS
  □ types     Vaporsoft.Akira

  ran  dotnet add MyApp.csproj package Vaporsoft.Akira.Windows --version 1.0.0-beta

■ Added to MyApp
```

If `dotnet` or `npm` fails, vapor shows its message as it is and ends with code 8. A project with a pnpm, Yarn or Bun lock file is left alone, and vapor prints the line for that tool. Running `add` again later moves the project to the newest version. vapor keeps no record of projects: the project file is the record.

For an app, theme or web app it stops with code 2 and prints the `vapor install` line.

#### vapor upgrade

```text
vapor upgrade [product]… [--pre] [--allow-clash] [--yes] [--dry-run]
```

Without a name it goes through everything vapor has installed, itself included. Each product is only ever upgraded from the catalog it came from.

| Kind | What happens |
| --- | --- |
| App | The same steps as an install, beside the version in use. The switch comes last. The version before stays on disk, and older ones go |
| Theme | The new file is handed to VS Code, and the one before is kept |
| Web app | Nothing: the site and the browser keep it current. Named on its own, vapor says so |
| Library | Code 2, with `vapor add akira`, because it belongs to a project |

```text
  nfty      2.12.0 → 2.13.0    done
  crispr    0.1.0              newest
  themes    1.0.0              newest

■ 1 upgraded    undo with vapor rollback nfty
```

- **A pulled version:** vapor gives the reason and offers the newest good one, even when that is older.
- **After a rollback:** the version you left is skipped until a newer one comes out. `vapor upgrade nfty` by name takes it anyway.
- **A program that is open** keeps running on its old version. vapor says to restart it.
- **A command or kept folder that is new in this version** goes through the same checks as in an install.

#### vapor rollback

```text
vapor rollback <product> [--yes]
```

Switches an app or theme to the version you had before. For an app it needs no network, since that version is still on disk. Kept folders stay as they are, and vapor reminds you that the newer version may have changed what is in them. For a web app or a library it is code 2, and with no version to go back to, code 3.

There is no way to name a version here. `vapor install nfty@2.11.0` does that.

#### vapor remove

```text
vapor remove <product>… [--purge] [--yes] [--dry-run]
```

| Kind | What happens |
| --- | --- |
| App | If it is running, stop with code 7 and ask you to close it. Then its record, commands, shortcuts and version folders go. Kept folders stay, and vapor prints where they are |
| Theme | `code --uninstall-extension`, then the record and the kept files go |
| Web app | On Windows the browser's own uninstall question opens. Elsewhere vapor says where to press. It then checks whether the app is gone |
| Library | Code 2, and the line to paste, such as `dotnet remove package Vaporsoft.Akira.Windows` |

`--purge` also deletes the kept folders. It shows each folder and its size, and asks first.

```text
■ nfty is removed
  Its settings are still in C:\Users\you\AppData\Local\vapor\keep\vaporsoft\nfty
  Delete them with vapor remove nfty --purge
```

That last line works after the product is gone, too.

#### vapor list

```text
vapor list [--json] [--offline]
```

Everything vapor has installed: product, version, kind and a note. The note says when there is a newer version, when yours was pulled and why, when you rolled back, or when the product or its catalog is gone. Themes and web apps are looked up on the computer each time, since VS Code and the browser can change them without vapor.

#### vapor source

```text
vapor source list
vapor source add <owner/repo | https address> [--name <name>] [--yes]
vapor source remove <name> [--yes]
```

- **`add`** reads the catalog and shows its title, how many products it has and which files it left out. It asks whether you trust it, because the hashes in a catalog are only as good as the people who can change it. If its name is taken, `--name` gives it another.
- **`remove`** forgets a catalog. What you installed from it stays and works, but gets no upgrades. `vaporsoft` can't be removed.

#### vapor setup

```text
vapor setup [--check] [--no-path]
```

Puts things as the records say they should be, and is safe to run at any time:

1. Copy itself into place, when run from a download.
2. Put the folder with the commands on the PATH, unless `--no-path` is given.
3. Make missing commands, shortcuts and links again.
4. Clear away what an interrupted install left behind.

`--check` changes nothing. It lists what it would do and ends with 1 if there is anything.

### How it looks

```text
> vapor

■ vapor  Vaporsoft products

  apps
  nfty            2.13.0         installed
  crispr          0.1.0          Lossless SVG to PNG

  libraries
  akira           1.0.0-beta     .NET
  design-system   0.9.0-alpha    .NET, npm

  themes
  themes          1.0.0          VS Code

  web apps
  kata                           Installs through your browser

  install · add · upgrade · info · search · help
```

- **Ink and paper are your terminal's own.** vapor never sets a background, and normal text uses the terminal's own colour, so it fits every theme.
- **Carmine is the one accent.** It marks the square, the filled part of a bar and the arrow. `#D63C52` sits between the two carmines of the design system, because a terminal doesn't reliably say whether it is dark or light. Its contrast is 4.5 on white and on ink. With 16 colours it becomes the terminal's red.
- **Words carry the meaning.** No line depends on colour, so `NO_COLOR` and screen readers lose nothing.
- **Square and quiet.** Square marks, straight lines, no emoji, no spinner, no box around text.
- **A narrow or old terminal** gets shorter lines and plain characters: `#` for the bar and `->` for the arrow.
- **In a log file or a build** there is no moving bar. Each step is one line when it ends.

### What goes where

Everything belongs to the person who runs vapor, so nothing needs administrator rights.

|  | Windows | Linux | macOS |
| --- | --- | --- | --- |
| vapor's folder | `%LOCALAPPDATA%\vapor` | `~/.local/share/vapor` | `~/Library/Application Support/vapor` |
| Commands | `bin\nfty.exe` in it, a small launcher | `~/.local/bin/nfty`, a symbolic link | `~/.local/bin/nfty`, a symbolic link |
| Shortcuts | Start menu, `nfty.lnk` | `~/.local/share/applications`, `vapor-nfty.desktop` | None in format 1 |
| Downloads and catalogs | `cache` in it | `~/.cache/vapor` | `~/Library/Caches/vapor` |
| Logs | `logs` in it | `~/.local/state/vapor` | `~/Library/Logs/vapor` |

On Linux the `XDG_` variables are followed when they are set. Inside vapor's folder it is the same everywhere:

```text
apps/vaporsoft/nfty/2.12.0/     the version before, for a rollback
apps/vaporsoft/nfty/2.13.0/     the version in use
                    .nfty       a link to the kept folder
keep/vaporsoft/nfty/.nfty/      settings, one copy for all versions
state/vaporsoft/nfty.json       the record: what is installed
state/sources.json              the catalogs you added
lock                            held while vapor changes something
```

An app takes its unpacked size twice after its first upgrade: about 200 MB each time for nfty, and 383 MB for crispr.

**Why a launcher on Windows.** Windows lets only administrators, or people with developer mode on, make symbolic links. winget meets the same wall and [falls back to putting each program's folder on the PATH](https://github.com/microsoft/winget-cli/blob/master/src/AppInstallerCLICore/PortableInstaller.cpp). A launcher works for everyone. It starts the exact version, passes on the arguments and Ctrl+C, and returns the program's exit code.

### The life of vapor itself

**Installing it.** One line, from vaporsoft.dev:

```powershell
irm https://www.vaporsoft.dev/install.ps1 | iex
```

```bash
curl -fsSL https://www.vaporsoft.dev/install.sh | sh
```

The script is about 40 lines. It picks the right file from the GitHub release, checks it against the SHA-256 written in the script, unpacks it to a temporary folder and runs `vapor setup`. Downloading the file by hand and running `vapor setup` does the same.

**Upgrading it.** `vapor` is a product in the catalog like any other, so `vapor upgrade` moves it too, beside the old version. The running program is never overwritten, and `vapor rollback vapor` works. If the catalog itself is in a format this vapor can't read, it prints the install line above, which always brings the newest.

**Removing it.** `vapor remove vapor` works once nothing else is installed. Otherwise it lists what is, and prints one line that removes it all: `vapor remove nfty themes vapor`. It takes its folder off the PATH and leaves kept folders alone. On Windows a running program can't delete itself, so the last file moves to the temporary folder, where it can be deleted at any time.

**PATH.**

- **Windows:** vapor adds its `bin` folder at the end of your own PATH in the registry and tells Windows about it. It keeps entries such as `%USERPROFILE%` as they are written.
- **Linux and macOS:** `~/.local/bin` is often on the PATH already. If it isn't, vapor adds one marked line to the start-up file of your shell: bash, zsh or fish. For another shell it prints the line.
- **Both:** open terminals don't notice, so vapor says to open a new one.
- **Clashes:** vapor looks through the PATH for the same command name first and says which program would win.

### Hard cases

| Case | What happens |
| --- | --- |
| The power fails, or you press Ctrl+C, before the record is written | The old version is still in use. The next command that changes something deletes the half-made folder |
| The same, after the record is written | The new version counts as installed. The next run makes the missing commands and shortcuts, or `vapor setup` does |
| A download breaks off | It tries again up to three times and goes on where it stopped. Started later, it goes on too, if the file on the server is the same |
| nfty is open while it is upgraded | It keeps running, because its files are not touched. The new version starts next time. The older version is deleted later, once nothing uses it |
| nfty is open while it is removed | Code 7, and vapor says to close it |
| No network | `vapor`, `search`, `info` and `list` use the last catalog and say its age. `rollback` and `remove` work. `install`, `add` and `upgrade` stop with code 6 |
| Two vapors at once | Reading never waits. The second one that wants to change something says so, waits up to a minute and then stops with code 7. If the first one crashed, the system has already freed the lock |
| The disk is full | Checked before the download. If it still happens, the half-made folder goes and nothing has changed |
| A record is damaged | That product shows as damaged in `list`, and `vapor install nfty` mends it. The others are not affected |
| A company proxy | The system's proxy settings and `HTTPS_PROXY` are used. Certificates are always checked |
| Windows on Arm | An app without `win-arm64` gets `win-x64`, and vapor says so |
| Running as administrator or root | It works for that account's own folder and warns, because your normal account won't see it |

## Code structure

One part decides, one part does, one part talks. Tangled code comes from mixing those three, so they are separate projects and the build fails when one reaches where it shouldn't.

### .NET version

**Use .NET 11 and C# 15**, checked on December 27, 2026.

|  | Released | Newest patch | Kind | Supported until |
| --- | --- | --- | --- | --- |
| **.NET 11** | November 10, 2026 | 11.0.1 | Standard | November 14, 2028 |
| **.NET 10** | November 11, 2025 | 10.0.16 | Long term | November 14, 2028 |

These dates are from [Microsoft's support page](https://dotnet.microsoft.com/en-US/platform/support/policy/dotnet-core). Both end on the same day, so .NET 10 no longer buys extra time. .NET 11 brings `closed` types and unions, which this design leans on, and simpler ways to run `dotnet`, `npm` and `code`. Plan the move to .NET 12 for early 2028.

.NET 11 has one cost: it [needs a newer processor](https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-11/runtime), x86-64-v2 on Intel and AMD, and refuses to start on older ones.

### The projects

`Vapor.Cli` uses `Vapor.Machine`, which uses `Vapor.Core`. Nothing points upwards.

```text
src/
  Vapor.Core/
    Catalog/       JSON files in, checked products and versions out
    Versions/      SemVer order, and which version a person gets
    Plans/         what an install, upgrade or removal will do, as data
    Safety/        rules for archive paths, addresses and text on screen
    Problem.cs     every expected failure: its code, exit code and words
  Vapor.Machine/
    Sources/       fetches catalogs and keeps the last copy
    Downloads/     one file, with limits, retries and the hash
    Unpacking/     zip and tar.gz, one checked entry at a time
    Installed/     records, the lock, recovery
    Kinds/         App/  Library/  Theme/  Web/
    Systems/       Windows/  Linux/  MacOS/
    Tools/         starts dotnet, npm, code and browsers
  Vapor.Cli/
    Commands/      one file for each command
    Screen/        the look, questions, progress, JSON
    Composition.cs
  Vapor.Launcher/
tests/
  Vapor.Core.Tests/  Vapor.Machine.Tests/  Vapor.EndToEnd/
```

**How it stays this way:**

- **References:** `Vapor.Core` refers to no project and no package. The compiler stops anything else.
- **Banned calls:** a short list in each project bans what doesn't belong there, through [Microsoft's analyzer for it](https://github.com/dotnet/roslyn-analyzers/blob/main/src/Microsoft.CodeAnalysis.BannedApiAnalyzers/Microsoft.CodeAnalysis.BannedApiAnalyzers.md). `Vapor.Core` can't use `File`, `HttpClient`, `Process`, `Console` or the clock. `Vapor.Machine` can't use `Console`.
- **Everything is `internal`** unless another project needs it.

**Alternatives weighed.** One project with folders is smaller, but then only discipline keeps the disk out of the rules. The usual four or five layers, with an interface for each class, add files that only pass calls on. uv, a much larger package manager, [splits by job in the same way](https://github.com/astral-sh/uv/blob/main/crates/README.md): one part for the network, one for unpacking, one for the disk.

The middle project is not called `Vapor.System`, because inside `Vapor` that name would hide .NET's own `System`.

### How a command runs

Every command that changes something has the same four steps. Each step ends before the next begins.

1. **Read.** `Vapor.Machine` gathers the facts: the catalogs, the records, which commands exist, how much space there is.
2. **Plan.** `Vapor.Core` turns the facts into a plan or a problem. A plan is plain data: these files, this folder, these commands, these questions.
3. **Ask.** `Vapor.Cli` shows the plan and asks its questions. `--dry-run` stops here, and so does a no.
4. **Do.** `Vapor.Machine` takes the lock, checks that the records are still as they were read, and carries out the plan. It reports progress and never asks anything.

This pays off three ways. `--dry-run` and `--json` come for free. The hard logic is tested without a disk or a network. And no question can be left hanging with half an install behind it.

### Adding to it later

| To add | Where the code goes |
| --- | --- |
| A kind of product, such as `font` | One record in `Core/Catalog`, one folder in `Machine/Kinds`, one line in `Composition.cs` |
| A registry, such as crates.io | One class in `Kinds/Library` and one line |
| An editor, such as Zed | One class in `Kinds/Theme` and one line |
| An operating system | One folder in `Systems` and one line |
| A command | One file in `Commands` and one line |

Each of the first three also needs a new catalog format number, as the standard says. The compiler finds every other place that must know: the kinds are a `closed` type, so a `switch` that misses the new one gives a warning, and warnings stop the build.

```csharp
public closed record Release(ProductId Id, SemVersion Version);
public sealed record AppRelease(ProductId Id, SemVersion Version, Download Download, …) : Release(Id, Version);
public sealed record ThemeRelease(ProductId Id, SemVersion Version, …) : Release(Id, Version);

// No default arm: a new kind makes this an error until it is handled.
IKind For(Release release) => release switch
{
    AppRelease => _app,
    ThemeRelease => _theme,
    LibraryRelease => _library,
};
```

### Main choices

#### The model

- **Text becomes a type once, at the edge.** `ProductId`, `SemVersion`, `Sha256` and `SafePath` can only be made by a method that checks. After that no code asks again whether a version is valid.
- **Two sets of types for the JSON.** One mirrors the files exactly and is only used to read them. The other is what the code works with. A new file format then touches the reader and nothing else.
- **`format` is read first**, on its own, so an unknown format is skipped with the right message and not reported as a mistake.

#### Errors

**Expected problems are answers. Broken things are exceptions.** Choosing a version can end in "there is none for Linux", so it returns a union of the answer and a `Problem`, and the caller has to handle both:

```csharp
public union Answer<T>(T, Problem) where T : notnull;
```

A download that breaks off deep inside `Vapor.Machine` throws one exception type that carries a `Problem`. It is caught in one place, at the top, which prints the problem and picks the exit code. Any other exception is a bug: it goes to the log in full, and the person sees one line and where the log is.

*Alternatives:* unions all the way down make every line of file work wrap and unwrap results. Exceptions for everything let a caller forget a case. Microsoft's advice is the same split: [check for what happens routinely, and use exceptions for the rare](https://github.com/dotnet/docs/blob/main/docs/standard/exceptions/best-practices-for-exceptions.md).

#### Putting the parts together

**By hand, in `Composition.cs`.** The program has about a dozen parts that live for one command. Writing `new Installer(downloads, records, system)` shows who needs what, a missing part doesn't compile, and it costs no start-up time.

*Alternative:* Microsoft's dependency injection container, which Microsoft's own [Aspire command line uses](https://source.dot.net/aspire/Commands/UpdateCommand.cs.html). It pays off with many more parts, or with lifetimes that differ. Here it would move mistakes from the build to the first run.

**Interfaces only where there are two real versions:** `IKind`, `ISystem`, `IProjectTool` and `IEditor`. Tests use real temporary folders and a fake web server handler, so no class needs an interface just to be tested.

#### Native AOT

**Yes: one native file per system.** It starts at once, needs no .NET on the computer, and can't be broken by one. Microsoft built the [Aspire command line](https://devblogs.microsoft.com/dotnet/announcing-aspire-9-4/) this way, with the same two libraries for commands and output.

What it asks in return, from [Microsoft's list of limits](https://learn.microsoft.com/dotnet/core/deploying/native-aot):

- **No code made at run time.** JSON reading comes from the source generator, and every library must support AOT. A warning from the AOT analyzers fails the build.
- **No cross-building between systems.** Windows, Linux and macOS files are each built on their own system.
- **No built-in COM.** Windows shortcuts need it, so that one class uses the [COM source generator](https://github.com/dotnet/docs/blob/main/docs/standard/native-interop/comwrappers-source-generation.md).
- **Linux files run on the system they were built on and newer.** Building on Ubuntu 22.04 covers that and later.

*Alternative:* shipping .NET inside the file works everywhere and is easier to debug, but is several times larger. If a library ever blocks AOT, that is the way back, and nothing in the design changes.

### Installing without breaking anything

#### One moment decides

**The record is the truth.** Everything before it is written is preparation and can be thrown away. Everything after it can be made again from it.

| Order | Step | If it stops here |
| --- | --- | --- |
| 1 | Take the lock | Nothing has happened |
| 2 | Download to `cache/<sha256>.part`, check size and hash | The part stays, and the next try goes on from it |
| 3 | Unpack into `apps/…/.new-<random>` | The next run deletes the folder |
| 4 | Check the programs, link the kept folders | The same |
| 5 | Rename the folder to `2.13.0` | A folder no record names is deleted by the next run |
| **6** | **Write the record** | **From here the new version is installed** |
| 7 | Make commands and shortcuts | The next run makes them from the record |
| 8 | Delete versions older than the one before, and the download | The next run does it |

Removing works the same way round: the record goes first, and the rest is cleaned up. So recovery needs no diary of half-done steps. It is one small routine, `Reconcile`, which compares the records with the disk and mends the difference. It runs at the start of every command that changes something, and `vapor setup` is the same routine with a report.

Nix has worked like this for years: new versions go beside old ones, and [one switch at the end makes an upgrade or a rollback whole](https://nix.dev/manual/nix/2.35/package-management/profiles).

*Alternatives:* winget [replaces a portable program in place](https://github.com/microsoft/winget-cli/blob/master/doc/specs/) and stops when it is in use. Scoop points a folder called `current` at the version in use, which [keeps paths the same between versions](https://github.com/lukesampson/scoop/wiki/The-%27Current%27-Version-Alias). But a .NET program loads its files as it needs them, so an open nfty could then load half of a newer version. vapor starts the exact version folder instead.

**What that choice costs.** A program's path changes with each version, and Windows ties some things to the path. [Velopack lists them](https://docs.velopack.io/migrating/squirrel): firewall rules, graphics settings and pins. For pins, vapor gives each shortcut a [fixed application id](https://learn.microsoft.com/windows/win32/shell/appids), so Windows knows the new version as the same app, and points a pinned copy of its own shortcut at the new version. This has to be tried on a real PC in step 3. If it isn't good enough, a fixed folder for shortcuts is the fallback, and only the `Windows` folder changes.

#### Records

**One small JSON file for each installed product.** It holds the versions in use and before with their hashes, the version to skip after a rollback, and the commands, shortcuts and kept folders vapor made. Removal goes by the record and never by today's catalog, which may have changed.

- **Writing:** to a temporary file beside it, flushed to disk, then renamed over the old one. A reader sees the old or the new, never half.
- **A damaged file** affects one product.
- **Changing the format:** each record has a `format` number. An old one is read, and written in the new form the next time that product changes. A new form is only written from the release after the one that learned to read it, so `vapor rollback vapor` still works.

*Alternative:* SQLite, which winget uses, suits thousands of packages and searches. Here it adds a native library to do what a folder of files does, and nobody can read it in a text editor.

#### The lock

**One lock file, opened so that no one else can.** `FileStream` with `FileShare.None` does this on all three systems, and the system frees it when a program ends or crashes. In a test on Linux a second vapor saw it as busy, and got it at once after the first was killed. The [Aspire command line](https://source.dot.net/aspire/Utils/FileLock.cs.html) does the same, and its notes give the reason against a named mutex: it behaves differently on Linux and is tied to one thread.

### Downloads

- **One `HttpClient`** for the whole run, as [Microsoft advises](https://github.com/dotnet/docs/blob/main/docs/fundamentals/networking/http/httpclient-guidelines.md).
- **Redirects by hand,** at most ten, each checked for https. GitHub sends every release download on to another address.
- **Retries through Polly:** three, with growing and slightly random waits, only for what can pass, such as a lost connection or a busy server. A `Retry-After` is followed. A 404 or a wrong hash is never tried again.
- **Going on where it stopped,** when the server's mark for the file, its ETag, is still the same. vapor compares it itself, because GitHub ignored the header that asks the server to. The hash at the end decides in any case.
- **A time limit on silence** and not on the whole download, so 150 MB over a slow line still works: 30 seconds without a byte ends it.
- **Catalogs** are asked for with the last `ETag`. GitHub answered "not changed" to such a request in a test, without sending the archive again.

*Alternative:* Microsoft's `Microsoft.Extensions.Http.Resilience` does the same on top of Polly, for services built around the dependency container. Polly's core alone is enough and [supports AOT](https://github.com/app-vnext/polly/blob/main/AGENTS.md).

### Unpacking

Microsoft says plainly [not to use `ExtractToDirectory` for files you don't trust](https://github.com/dotnet/docs/blob/main/docs/standard/io/zip-tar-best-practices.md), and to go through the entries one by one. So:

1. A new, empty folder that vapor made.
2. For each entry, `Vapor.Core` turns the name into a `SafePath` or refuses it. It reads `\` as `/` first, because crispr's zip needs that.
3. Only files and folders are accepted. A link, a device or a second file that differs only in capitals ends it.
4. Bytes and entries are counted as they are written. The sizes the archive claims are not used.
5. Files get normal permissions. On Linux and macOS a file may also be run if the archive marks it so, or if the catalog names it as a program. Nothing else from the archive's permissions is kept.

.NET's own zip and tar readers do this. No other library is needed.

### Differences between the systems

All of them sit behind `ISystem`, with one folder for each:

|  | Windows | Linux | macOS |
| --- | --- | --- | --- |
| Command | A copy of the launcher, with the program's path in a small text file beside it | Symbolic link | Symbolic link |
| Kept folder | Junction, which needs no special rights | Symbolic link | Symbolic link |
| Shortcut | `.lnk` through COM | `.desktop` file | None yet |
| PATH | `HKCU\Environment`, kept as text that Windows expands, then a message to open programs | One marked line in the shell's file | The same |
| Is it running? | Programs whose file is in the product's folder | The same | The same |
| Delete while open | Windows refuses, so later | Works, but could break an open program, so later too | The same |

.NET has a method for symbolic links, but none turned up for junctions. Making one is a single Windows call, and [Aspire's version of it](https://source.dot.net/aspire/Utils/ReparsePoint.cs.html) shows how. uv sets the PATH [in the same way](https://github.com/astral-sh/uv/blob/main/crates/uv-shell/src/windows.rs). .NET's own method for it is avoided, because it writes `%USERPROFILE%` out in full.

**The launcher rarely changes.** An upgrade only rewrites the text file beside it, so it works while the program is open. When a newer vapor brings a newer launcher, the old one is renamed out of the way first, because Windows allows that for a running file and an overwrite not.

**Starting other programs.** One class starts `dotnet`, `npm`, `code` and browsers. It finds the full path first, passes every argument on its own, and never uses a shell. On Windows `npm` and `code` are `.cmd` files, which Windows runs through its shell whatever the caller does. So for those, any argument with a character outside letters, digits and `@ / . _ -` is refused. File names are given without their folder, since a folder can hold any character.

### Libraries

Three in the program, all in the outer projects. Versions are the newest stable ones on NuGet on December 27, 2026.

| For | Choice | Under Native AOT | Weighed against |
| --- | --- | --- | --- |
| Reading the command line | System.CommandLine 3.0.1, from Microsoft | Built without a warning in the trial, and suggests the nearest command by itself | **Spectre.Console.Cli** says itself that [AOT is not supported](https://github.com/spectreconsole/spectre.console.cli/blob/main/_autodocs/api-reference/command-app.md). **ConsoleAppFramework** and **XenoAtom.CommandLine** support it too, but are each kept up by a much smaller group than Microsoft's |
| Output and questions | Spectre.Console 0.57.2 | Built without a warning in the trial. [Supported since 0.50](https://spectreconsole.net/blog/2025-04-08-spectre-console-0-50-released) | **Writing it by hand** is fine for lines and a bar, but not for choosing from a list on every terminal |
| Retries | Polly.Core 8.9.1 | [Supported](https://github.com/app-vnext/polly/blob/main/AGENTS.md), and built without a warning | **A loop of our own** is short, and easy to get subtly wrong |
| JSON, zip, tar, hashes, HTTP | .NET itself | Yes |  |
| SemVer | About 80 lines of our own | Yes | **Semver** and **NuGet.Versioning** accept forms the standard refuses, such as capitals and a `+` part |

Spectre.Console is still below 1.0, so its interface may change. Only the `Screen` folder touches it, which keeps a change to one place.

The trial was one small program with all three libraries, strict JSON reading, zip, tar and a web request, built with .NET 10: 9.2 MB, 4.8 ms to start. A launcher built the same way was 1.7 MB. Both were measured on Linux only.

### Modern .NET that earns its place

| Feature | Where | What it buys |
| --- | --- | --- |
| `closed` types (C# 15) | Kinds, plans, problems | A forgotten case stops the build |
| Unions (C# 15) | `Answer<T>` | A caller can't overlook a problem |
| Records, `required` and `init` | The model, plans, the JSON types | Values that can't change under you |
| Checked types as `readonly record struct` | `ProductId`, `SemVersion`, `Sha256` | Never mixes up two strings |
| JSON source generator, in strict mode | Catalog, records, `--json` | Works with AOT. Refused unknown, missing, doubled and null fields in the trial |
| Process methods new in .NET 11 | Starting `dotnet`, `npm`, `code` | [Output, errors and exit code in one call](https://learn.microsoft.com/dotnet/core/whats-new/dotnet-11/libraries), without the old deadlocks |
| `KillOnParentExit` (.NET 11) | The launcher | Closing the terminal closes the program too |
| `LibraryImport` and COM source generators | `Systems/Windows` | Windows calls that work with AOT |
| `TimeProvider` | Waits, ages, the lock | Tests don't sleep |
| Nullable reference types | Everywhere | The usual crash becomes a build error |

**Would be novelty here:**

- **Runtime async:** [still a preview](https://github.com/dotnet/docs/blob/main/docs/csharp/asynchronous-programming/runtime-async.md) in .NET 11, and vapor waits for the network, not for itself.
- **Hand-tuned memory and vector code:** hashing is already native, and the rest is waiting for a disk.
- **Source generators of our own, a mediator, event sourcing:** machinery for a program with eleven commands.
- **Zstandard:** new in .NET 11, but format 1 allows only zip and `tar.gz`.
- **Unions in JSON:** two plain types and a check say it more clearly.

### Logging

Each run that changes something writes one small text file: the command, the version, the plan, each step with its time, every address and hash, and the full error if there is one. The newest 20 are kept. It holds no contents of files and nothing leaves the computer. `--verbose` shows the same on screen.

It is one class of about 60 lines. Microsoft's logging library is built for services that send logs to several places, and it has no file output of its own.

### Tests

**xUnit.net v3 on Microsoft's testing platform.** The current 4.0 packages [support Native AOT](https://xunit.net/docs/getting-started/v3/native-aot), and most .NET developers have met it. TUnit and MSTest run on the same platform and would do as well.

| Level | What it proves | How |
| --- | --- | --- |
| **Rules** (`Vapor.Core.Tests`) | Versions, choices, plans, every refusal | Plain values, thousands of cases in a second or two. Random paths and versions as well as picked ones |
| **Catalog contract** (the same project) | vapor and the catalog's own checks agree | Both read the same folder of good and bad files, kept in the catalog repository. vapor must also read every real file there |
| **Doing** (`Vapor.Machine.Tests`) | Downloads, unpacking, records, links, the lock | Real temporary folders and a pretend server. Hostile archives are made by the test: `..`, links, a bomb, doubled names |
| **Stopping at the worst moment** (the same project) | Recovery | The install is stopped after every step in turn. The next run must always end in the old or the new version |
| **Screens** (`Vapor.EndToEnd`) | What people see | Text pictures of each screen, compared by [Verify](https://www.nuget.org/packages/Verify.XunitV3), with and without colour |
| **The real program** (`Vapor.EndToEnd`) | The AOT file, as people get it | Install, upgrade, rollback and removal on Windows, Linux and macOS, from a local https server |
| **The real world** (every night) | That today's products install | nfty and crispr from their releases. It warns, and doesn't block a merge |

Two things stay manual, on a checklist: the browser flow for Kata, and pins in the Windows taskbar.

### Keeping the code maintainable

Everything here is a file in the repository and runs in every build, on your computer and in CI:

- **Warnings are errors,** with .NET's analyzers on the `latest-recommended` level, code style in the build, and the AOT analyzers on every project.
- **Limits on size and tangle:** a method with [more than 10 paths through it](https://github.com/dotnet/docs/blob/main/docs/fundamentals/code-analysis/quality-rules/ca1502.md) fails the build, and so does a class that [knows more than 40 others](https://github.com/dotnet/docs/blob/main/docs/fundamentals/code-analysis/quality-rules/ca1506.md).
- **Banned calls** for each project, as described under the projects.
- **One list of package versions,** lock files, and NuGet's check for known holes.
- **One place for shared settings:** `Directory.Build.props`, `.editorconfig` and `global.json`.
- **A rule is switched off only in the code, with the reason beside it.**
- **Two short documents:** `CONTRIBUTING.md` with the rules above, and a decision log where each choice in this design has its paragraph.

Left out: coverage targets, which reward easy tests, and extra analyzer packs, which mostly argue about taste.

### CI and releases

**On every pull request:** format check, build, all tests on Windows, Linux and macOS, then the AOT file on each with the end-to-end tests. The build fails if the file grows past 15 MB. One job called `ci` waits for all of them, so the branch rule needs one name.

**The six files:** `win-x64`, `win-arm64`, `linux-x64`, `linux-arm64`, `osx-x64`, `osx-arm64`. GitHub has [free Arm machines for public repositories](https://github.blog/changelog/2025-08-07-arm64-hosted-runners-for-public-repositories-are-now-generally-available/), so each is built and tested on its own kind.

**A release,** started by hand as for the design system:

1. Check that the version is strict SemVer, is newer, and has its changelog lines.
2. Build and test the six files, and write `SHA256SUMS`.
3. Push the tag `v<version>` on main, then make the GitHub release as a draft, add every file, and publish it. A version with a suffix is a prerelease.
4. Add GitHub's [signed statement of where each file was built](https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations). With immutable releases on, nobody can swap a file later, and [anyone can check that](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/verify-release-integrity).
5. The catalog picks the release up like any other product's, and the install scripts get the new version and hashes.

**Signing.**

- **Windows:** the program can ship unsigned at first. Signing is one more step in the workflow whenever you decide to pay for it.
- **macOS:** Apple checks files that a browser marked as downloaded, and [`curl` doesn't mark them](https://developer.apple.com/forums/thread/706442). So the install script works without a paid Apple account, and a download by hand would be blocked at first.

## Catalog format 1

You called this format usable on December 27, 2026, so it is settled. This is all of it in short. `SPEC.md` in the catalog repository has the exact wording and decides if the two ever differ.

### The files

```text
catalog.json                    what the catalog is called
packages/
  nfty/                         one folder per product, named after its id
    about.json                  what the product is; edited whenever you like
    2.13.0.json                 one file per released version; never edited
schema/                         what each file may hold
```

Every file is JSON in UTF-8 and starts with `$schema` and `format`, which is `1`. Comments, trailing commas and a name that is there twice are not allowed.

#### catalog.json

| Field |  | What it is |
| --- | --- | --- |
| `name` | required | What people type in front of a product, as in `vaporsoft/nfty` |
| `title` | required | The name as people read it |
| `homepage` |  | Whoever runs the catalog |

#### about.json

| Field |  | What it is |
| --- | --- | --- |
| `id` | required | What people type, and the folder's name: lowercase letters, numbers and hyphens, at most 40. It never changes |
| `kind` | required | `app`, `library`, `theme` or `web` |
| `name`, `summary`, `publisher` | required | As people read them. The summary is one line of at most 100 characters |
| `license` | required | An SPDX expression such as `MIT`, or `Proprietary` |
| `repo`, `homepage` |  | Where the source is, and where to read more |
| `url` | `web`, required | The page that opens |
| `pwa` | `web` | `manifest` and `id` of the installable app |
| `pulled` | not for `web` | Bad versions, each with its reason |

#### A version of an app

```json
{
  "$schema": "../../schema/app.v1.json",
  "format": 1,
  "version": "2.13.0",
  "downloads": {
    "win-x64": {
      "url": "https://github.com/corderro-artz/nfty/releases/download/v2.13.0/nfty-2.13.0-win-x64-portable.zip",
      "sha256": "b39b0e4e4dae73479927ab4b7e0893cbc0e28786dd3f170861d2ec95c1913425",
      "size": 89462620,
      "folder": "nfty-2.13.0-win-x64-portable"
    }
  },
  "commands": { "nfty": "cli/Nfty.Cli" },
  "shortcuts": { "nfty": "Nfty.Desktop" },
  "keep": [".nfty"]
}
```

| Field |  | What it is |
| --- | --- | --- |
| `downloads` | required | One portable build for each of `win-x64`, `win-arm64`, `linux-x64`, `linux-arm64`, `osx-x64`, `osx-arm64` that it runs on |
| `url`, `sha256`, `size` | required | A `.zip` or `.tar.gz` over https, its hash in lowercase, its bytes |
| `folder` |  | The folder in the archive that holds the product |
| `commands` | one of the two, or both | What people type, and the program it runs, without `.exe` |
| `shortcuts` | one of the two, or both | What appears in the Start menu, and the program it opens |
| `keep` |  | Folders the program writes beside itself. They belong to the product and outlive every version |

#### A version of a library

```json
"packages": [
  { "registry": "nuget", "name": "Vaporsoft.Akira.Windows", "for": "windows" },
  { "registry": "nuget", "name": "Vaporsoft.Akira.Linux", "for": "linux" }
]
```

`registry` is `nuget` or `npm`. `for` is the word people type to choose, and is needed when there is more than one package.

#### A version of a theme

```json
"downloads": {
  "vscode": { "url": "https://…/vaporsoft-themes-1.0.0.vsix", "sha256": "…", "size": 37822 }
}
```

`vscode` is the only editor in format 1.

#### Web apps

They have no version files, because the site always serves the newest. The browser installs a web app and always asks the person. vapor never goes round that question.

### Versions

- Strict Semantic Versioning 2.0.0, in lowercase, with no `+` part and no `v`.
- **Which one people get:** the newest stable version that isn't pulled and has a download for their computer. If there is no stable one, the newest prerelease.
- `--pre` counts prereleases as well. Someone who has a prerelease is also offered newer prereleases.
- An upgrade never goes back by itself, except from a pulled version, and then it asks.
- **A published version file never changes.** A mistake is mended with a new version.

### Several catalogs

- A catalog is read in one request, as the `.tar.gz` of its repository, and again only after a change.
- `nfty` means the one in `vaporsoft`, if there is one. If only one other catalog has it, it means that one. If several do, people write `source/nfty`.
- An installed product stays with the catalog it came from.

### When the format changes

Any field, kind, platform, editor or registry that is added or taken away gets a new `format` number. Old files are never converted, so vapor reads every format there has been. An old vapor skips what it doesn't know and says that a newer one can install it.

What vapor must refuse, and where it does so, is under Checks and sources.

## Checks and sources

The design holds for all six products and for every rule in the standard. The walk-through led to the five clarifications now in the standard. What is still unproven is mostly Windows and macOS, and is listed below.

### The six products

Walked through on paper, with the real release files opened on December 27, 2026. nfty's Linux file was also taken through install, upgrade, rollback and removal by hand on disk, without running the program. Its settings folder survived each step.

| Product | Install or add | Upgrade | Remove | What the walk showed |
| --- | --- | --- | --- | --- |
| **nfty** 2.13.0, Windows and Linux | 89 MB, unpacked 201 MB. The command `nfty`, and a shortcut to the desktop app | Beside the old one. `.nfty` is linked into both | Asks to close it if it is open. `.nfty` stays | Only the desktop app uses `.nfty`, at the top of the product, so one kept folder is right. A copy you unpacked yourself keeps its own settings, and vapor doesn't import them |
| **crispr** 0.1.0, Windows | 154 MB, unpacked 383 MB. The command `crispr` | The same. `crispr-out` is linked into both | `crispr-out` stays | Its zip has names with `\` and no inner folder. The longest path fits well within Windows' limit. On Linux and macOS it is code 3, with "Windows x64 only" |
| **akira** 1.0.0-beta | Asks which of four packages, then runs `dotnet` | `vapor add akira` again | The `dotnet` line to paste | There is no stable version, so people get the beta. The exact version is always passed, so `dotnet` accepts it |
| **design-system** 0.9.0-alpha | In an npm project there is one package and no question. In a .NET project it asks: avalonia, wpf or winui | `vapor add design-system` again | The `npm` or `dotnet` line | A folder with both kinds of project gets one question with all four |
| **themes** 1.0.0 | 38 KB, handed to VS Code | The new file is handed over | VS Code uninstalls it | The extension's id is only inside the file. VS Code may update the extension by itself, so vapor asks VS Code what is there |
| **kata** | The browser asks, and vapor waits for it | Nothing to do | The browser asks | vapor keeps no record. As the standard says, Safari can't be checked |

**On Linux,** nfty's own shortcut file names its window, so the desktop can match the open app to its icon. vapor writes the same line, with the program's file name. nfty also needs a few X11 libraries that a server may lack. Format 1 can't say so, so vapor can't warn.

### Every rule on what to refuse

| The standard says to refuse | Where vapor does it | How it is tested |
| --- | --- | --- |
| An unknown `format` | `Catalog`: read first, on its own | Contract files |
| Unknown, missing or doubled fields, and wrong values | `Catalog`: strict JSON, then the checked types | Contract files. The trial refused each |
| An id, version or web address that doesn't fit its folder, file or site | `Catalog` | Contract files |
| Control characters and characters that turn text round | `Safety`: checked on reading, and again by the one method that prints catalog text | Contract files and screens |
| A version whose hash changed after you installed it | `Plans`: compared with the record | Unit tests |
| Addresses without https, also after a redirect | `Downloads`: each hop is checked | Pretend server |
| Too many bytes, a wrong size or hash | `Downloads`: stops at the first byte too many, and checks before opening | Pretend server |
| Paths that leave the folder, drives, names Windows forbids | `Safety`: `SafePath` | Random and picked paths |
| Links, and names that differ only in capitals | `Unpacking` | Hostile archives |
| More than 4 GB or 100,000 entries | `Unpacking`: counted while writing | Hostile archives, with a lower limit |
| Missing programs, or a kept folder in the archive | `Kinds/App`, before the switch | Hostile archives |
| Running anything from the product | Nothing does. `Process` is banned outside `Tools`, and npm gets `--ignore-scripts` | Banned calls |
| Programs named with `.exe`, `.cmd` and the like | `Catalog` | Contract files |
| A command that is taken, or `vapor` and `vaporsoft` | `Plans`: asked before the download | Unit tests |
| Administrator rights | Every path is in the person's own folders | End to end, as a normal user |
| Web apps without the browser's question | `Kinds/Web` only opens a page | Review |
| Package names through a shell | `Tools`: one class, one argument at a time | Unit tests with awkward names |

The real files of nfty, crispr and the themes pass the archive rules: no links, no doubled or forbidden names, no kept folder inside, and every named program present.

### Not verified

- **Nothing ran on Windows or macOS.** That covers the launcher and Ctrl+C, junctions, the PATH message, shortcuts with an application id, and pins.
- **Nothing was built with .NET 11.** Only the .NET 10 tools were at hand. The C# 15 examples follow Microsoft's documentation and were not compiled.
- **The commands of VS Code were not run.** The npm line was run with another small package, and the `dotnet` line too.
- **Kata in a real browser** is still to try, as the catalog's own notes say.
- **Antivirus.** Small unsigned launchers copied under many names can look suspicious. Try it early, in step 2.
- **SmartScreen** after the PowerShell install line: whether it warns was not seen.
- **The name.** Homebrew's `vapor` is the [Swift web framework's tool](https://formulae.brew.sh/formula/vapor), installed about 2,200 times in the last year. Laravel has [a Vapor command line](https://packagist.org/packages/laravel/vapor-cli) too, which was not looked into further.

### Sources

Pages read on December 27, 2026, some of them as copies stored earlier in the month or autumn.

**.NET**

- [Supported versions and dates](https://dotnet.microsoft.com/en-US/platform/support/policy/dotnet-core), [announcing .NET 11](https://devblogs.microsoft.com/dotnet/announcing-dotnet-11/)
- [New in the .NET 11 libraries](https://learn.microsoft.com/dotnet/core/whats-new/dotnet-11/libraries), [and in the runtime](https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-11/runtime), [breaking changes](https://learn.microsoft.com/en-gb/dotnet/core/compatibility/11)
- [Closed types](https://github.com/dotnet/docs/blob/main/docs/csharp/language-reference/keywords/closed.md), [unions](https://github.com/dotnet/docs/blob/main/docs/csharp/language-reference/builtin-types/union.md), [runtime async](https://github.com/dotnet/docs/blob/main/docs/csharp/asynchronous-programming/runtime-async.md)
- [Native AOT](https://learn.microsoft.com/dotnet/core/deploying/native-aot), [building for other systems](https://github.com/dotnet/docs/blob/main/docs/core/deploying/native-aot/cross-compile.md), [COM source generation](https://github.com/dotnet/docs/blob/main/docs/standard/native-interop/comwrappers-source-generation.md)
- [Working with zip and tar safely](https://github.com/dotnet/docs/blob/main/docs/standard/io/zip-tar-best-practices.md), [using HttpClient](https://github.com/dotnet/docs/blob/main/docs/fundamentals/networking/http/httpclient-guidelines.md), [exceptions](https://github.com/dotnet/docs/blob/main/docs/standard/exceptions/best-practices-for-exceptions.md)
- [Command-line design](https://github.com/dotnet/docs/blob/main/docs/standard/commandline/design-guidance.md), [running commands with System.CommandLine](https://github.com/dotnet/docs/blob/main/docs/standard/commandline/how-to-parse-and-invoke.md), [`dotnet package add`](https://github.com/dotnet/docs/blob/main/docs/core/tools/dotnet-package-add.md)
- [Why .NET's own PATH method is avoided](https://github.com/dotnet/runtime/issues/1442)

**How others do it**

- winget: [commands](https://learn.microsoft.com/en-us/windows/package-manager/winget), [portable programs](https://github.com/microsoft/winget-cli/blob/master/doc/specs/), [their code](https://github.com/microsoft/winget-cli/blob/master/src/AppInstallerCLICore/PortableInstaller.cpp), [the SQLite index](https://github.com/microsoft/winget-cli/blob/master/src/AppInstallerRepositoryCore/Microsoft/README.md)
- Scoop: [the `current` folder](https://github.com/lukesampson/scoop/wiki/The-%27Current%27-Version-Alias), [kept data](https://github.com/ScoopInstaller/Scoop/wiki/Persistent-data)
- Homebrew: [commands](https://github.com/homebrew/brew/blob/main/docs/Manpage.md), [upgrades and old versions](https://github.com/homebrew/brew/blob/main/docs/FAQ.md), [JSON output](https://github.com/homebrew/brew/blob/main/docs/Querying-Brew.md)
- [apt](https://manpages.debian.org/trixie/apt/apt.8.en.html), [Nix profiles](https://nix.dev/manual/nix/2.35/package-management/profiles), [uv's parts](https://github.com/astral-sh/uv/blob/main/crates/README.md), [uv's folders](https://github.com/astral-sh/uv/blob/main/docs/concepts/tools.md), [dotnet tool](https://github.com/dotnet/docs/blob/main/docs/core/tools/global-tools.md)
- Aspire's command line, a .NET tool from Microsoft: [Native AOT](https://devblogs.microsoft.com/dotnet/announcing-aspire-9-4/), [the lock](https://source.dot.net/aspire/Utils/FileLock.cs.html), [links and junctions](https://source.dot.net/aspire/Utils/ReparsePoint.cs.html), [its own update](https://source.dot.net/aspire/Commands/UpdateCommand.cs.html)
- Velopack on [changing program paths](https://docs.velopack.io/migrating/squirrel)

**Libraries and tools**

- [Spectre.Console 0.50](https://spectreconsole.net/blog/2025-04-08-spectre-console-0-50-released), [Spectre.Console.Cli and AOT](https://github.com/spectreconsole/spectre.console.cli/blob/main/_autodocs/api-reference/command-app.md), [Polly](https://github.com/app-vnext/polly/blob/main/AGENTS.md), [xUnit.net and AOT](https://xunit.net/docs/getting-started/v3/native-aot)
- [npm 12 and install scripts](https://github.blog/changelog/2026-06-09-upcoming-breaking-changes-for-npm-v12/), [VS Code's command line](https://code.visualstudio.com/docs/configure/command-line.md)
- [Code signing on Windows](https://learn.microsoft.com/windows/apps/package-and-deploy/code-signing-options), [application ids on the taskbar](https://learn.microsoft.com/windows/win32/shell/appids), [Apple on downloaded programs](https://developer.apple.com/forums/thread/706442)
- GitHub: [build machines](https://docs.github.com/en/actions/reference/runners/github-hosted-runners), [build statements](https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations), [releases that can't change](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/verify-release-integrity)
