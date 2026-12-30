# The catalog standard, format 1

A catalog is a folder of JSON files that says what `vapor` can install and where each file comes from. `vapor`, vaporsoft.dev and the release workflows all read the same files. This page is the standard for them: what goes in each file, and what a program that reads them must do.

"A client" is any program that installs from a catalog, `vapor` first of all.

Vaporsoft's own catalog is <https://github.com/vaporsoft-dev/vapor-catalog>, this repository. It belongs to the organization, and its address is built into every `vapor`, so it never changes. The code of `vapor` is somewhere else: <https://github.com/vaporsoft-dev/vapor>.

## Layout

```text
catalog.json                    what the catalog is called
packages/
  nfty/                         one folder per product, named after its id
    about.json                  what the product is; edited whenever you like
    2.13.0.json                 one file per released version; never edited
  akira/
    about.json
    1.0.0-beta.json
schema/                         what each file may hold, for editors and checks
```

Nothing else belongs in `packages/`.

Every file is JSON in UTF-8 with no byte order mark, two spaces of indent, LF line ends and one line end at the end. `npm run format` lays a file out that way. Comments and trailing commas are not allowed, and neither is a name that is there twice.

The schemas are part of the standard. They hold the exact lengths and patterns, and a client keeps to the same ones.

Every file starts with the same two fields:

| Field | | What it is |
| --- | --- | --- |
| `$schema` | required in this repository | The path to its schema, so an editor shows hints and marks mistakes. A client ignores it. |
| `format` | required | `1`. See [When the format changes](#when-the-format-changes). |

## catalog.json

| Field | | What it is |
| --- | --- | --- |
| `name` | required | What people type in front of a product, as in `vaporsoft/nfty`. Lowercase letters, numbers and hyphens, at most 40 characters. |
| `title` | required | The name as people read it. |
| `homepage` | | The website of whoever runs the catalog. |

## about.json

| Field | | What it is |
| --- | --- | --- |
| `id` | required | What people type. The same as the folder name, in lowercase letters, numbers and hyphens, at most 40 characters. It never changes, because installed copies are known by it. |
| `kind` | required | `app`, `library`, `theme` or `web`. See [Kinds](#kinds). |
| `name` | required | The name as people read it. |
| `summary` | required | What it is, in one line of at most 100 characters, with no full stop. |
| `publisher` | required | Who makes it. |
| `license` | required | An [SPDX expression](https://spdx.org/licenses/) such as `MIT`, or `Proprietary`. |
| `repo` | | Where the source is. |
| `homepage` | | Where to read more. |
| `url` | `web` only, required there | The page that opens. |
| `pwa` | `web` only | The site can be installed as an app. See [Web apps](#web-apps). |
| `pulled` | not for `web` | Bad versions, each with the reason. See [Pulling a bad version](#pulling-a-bad-version). |

## Kinds

| Kind | What `vapor` does with it | Its version files hold |
| --- | --- | --- |
| `app` | Downloads it and puts it in the person's own folder | `downloads` for each platform, `commands`, `shortcuts`, `keep` |
| `library` | Adds it to the project you are in, through `dotnet` or `npm` | `packages` |
| `theme` | Puts it into the programs it is for that are on the computer | `downloads` for each program |
| `web` | Has the browser install it as an app, or opens its page if it can't be installed | It has none: the site always has the newest |

A product has one kind. Something that is both an app and a library gets two ids.

## Version files

The file is named after the version: `2.13.0.json`. Each has `version`, which is the same as the file name.

**A version file never changes once it is on main.** It isn't renamed or deleted either. A mistake in one is mended with a new version. That way the hash you read today is the hash everyone got.

### Apps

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
  "commands": {
    "nfty": "cli/Nfty.Cli"
  },
  "shortcuts": {
    "nfty": "Nfty.Desktop"
  },
  "keep": [
    ".nfty"
  ]
}
```

| Field | | What it is |
| --- | --- | --- |
| `downloads` | required | One download for each platform it runs on: `win-x64`, `win-arm64`, `linux-x64`, `linux-arm64`, `osx-x64`, `osx-arm64`. The names are those of .NET. |
| `commands` | this, `shortcuts` or both | What people type, and the program it runs. |
| `shortcuts` | this, `commands` or both | What appears in the Start menu or app launcher, and the program it opens. |
| `keep` | | Folders the program writes to beside itself. |

A download has these fields:

| Field | | What it is |
| --- | --- | --- |
| `url` | required | The file itself, over https, ending in `.zip` or `.tar.gz`. |
| `sha256` | required | Its SHA-256, in lowercase. |
| `size` | required | Its size in bytes. |
| `folder` | | The folder inside the archive that holds the product. Left out when the product is at the top. |

- **The portable build:** each platform has one download, the one that needs nothing else installed. If a product ships several shapes, list the portable one.
- **Paths:** they start at the top of the product, which is `folder` when there is one, and use `/`. They are the same on every platform.
- **`.exe`:** never write it. On Windows a client always adds `.exe` to the path as written, also when the name has a dot: `Nfty.Desktop` is `Nfty.Desktop.exe`.
- **`keep`:** a kept folder belongs to the product and not to one version. It isn't in the archive.
  - A client holds it once, outside the version folders, and links it into each version it installs, with a junction on Windows and a symbolic link elsewhere.
  - An upgrade or a rollback finds it as it was.
  - If the version before had a real folder there, a client moves it to that one place first.
  - Removing the product leaves it, says where it is, and deletes it only when asked.
- **Windows on Arm:** when there is no `win-arm64`, a client takes `win-x64` and says so. No other platform stands in for another.

### Libraries

```json
"packages": [
  { "registry": "nuget", "name": "Vaporsoft.Akira.Windows", "for": "windows" },
  { "registry": "nuget", "name": "Vaporsoft.Akira.Linux", "for": "linux" }
]
```

| Field | | What it is |
| --- | --- | --- |
| `registry` | required | `nuget` or `npm`. |
| `name` | required | The package's name there. |
| `for` | required when there is more than one | What the package is for, in a word people can type. Each is used once. |

The packages are on the registry under the same version as the file. The registry keeps its own hashes, so there are none here.

A client looks at the project it is in: a .NET project takes `nuget`, a `package.json` takes `npm`. If one package is left, it adds that one. If several are, it asks which, by their `for`, and takes more than one. It never picks by the computer it runs on, because an app built on Windows may run on Linux. It adds the exact version that the catalog names.

A client calls `npm` with `--ignore-scripts`. npm before version 12 runs packages' install scripts by default, and nothing from a product may run during an install.

### Themes

```json
"downloads": {
  "vscode": { "url": "https://…/vaporsoft-themes-1.1.0.vsix", "sha256": "…", "size": 37822 },
  "zed": { "url": "https://…/vaporsoft-themes-zed-1.1.0.json", "sha256": "…", "size": 61204 }
}
```

The key is the program. Every program's download has the same three fields, `url`, `sha256` and `size`, and is one file:

| Key | The file | How it gets in |
| --- | --- | --- |
| `vscode` | `.vsix`, an extension that holds only themes | A client hands it to the program's own command: VS Code, and its preview, Insiders |
| `zed` | `.json`, at most 10 MB, one theme family as in [Zed's theme schema](https://zed.dev/schema/themes/v0.2.0.json) | A client puts it in Zed's own `themes` folder, under a name of the client's own |

- **Every program on its own:** a client looks for all of them, installs into those it finds, and says which it did. One that fails doesn't stop the others.
- **Which version:** each program gets the newest version that has a file for it, by the same rules as a platform does. A version may leave a program out.
- **A program it doesn't know:** a client skips that key, says that a newer client may know it, and uses the rest of the file. This is the one place where an unknown name is not a mistake, and it is safe because a program added later has the same three fields. The schema here still refuses such a key, so that a typing mistake is caught before it is published.
- **Never more than the theme:** a client doesn't switch the program to the theme and never writes to its settings. It says where to choose it.
- **Taking it out:** a client removes only what it put there. If the person has changed the file since, it asks before it replaces or deletes it.

### Web apps

A `web` product has no version files. Its site always serves the newest, and everything about it is in `about.json`. One that can be installed as an app says so with `pwa`:

```json
"url": "https://kata.vaporsoft.dev/",
"pwa": {
  "manifest": "https://kata.vaporsoft.dev/manifest.webmanifest",
  "id": "https://kata.vaporsoft.dev/"
}
```

| Field | | What it is |
| --- | --- | --- |
| `manifest` | required | The address of its web app manifest, which answers there without sending the browser on. |
| `id` | required | What the browser knows the app by: the manifest's `id` as a whole address, or its `start_url` when it has none, without a `#` part. It never changes, or browsers see another app. |

Both are on the same site as `url`. Without `pwa`, a client opens `url` and that is all.

**The browser installs a web app, and always asks the person first.** No browser lets another program skip that, other than through administrator policy, which this standard rules out. So a client gets the person to the browser's own question:

1. **Is it there already?** Then say in which browser, and stop.
2. **Pick the browser.** The person's own, if it can install web apps: Chrome, Edge and others built on Chromium, or Safari 17 or later on a Mac. If it can't, offer one on the computer that can. If there is none, open `url`, and say that it was opened and not installed.
3. **Open `url` there** and print what to press, in the words of that browser. Instead, a client may open a page of its own that has the browser's `<install>` button, with `manifest` and `id` in it.
4. **Wait** until the app shows up on the computer, and only then say that it is installed. If it doesn't, say so and fail.

With nobody at a screen, as over SSH or in a build, a client refuses.

| | What it means for an installed web app |
| --- | --- |
| list | Shows it as a web app with its browser, and no version. The person can remove it in the browser at any time, so a client looks on the computer each time and keeps no record of its own. Where it can't tell, as with Safari, it says so. |
| upgrade | Nothing to do: the site and the browser keep it up to date. Asking for one version, or to roll back, is refused. |
| remove | The browser removes it, and asks first. On Windows a client starts the browser's own uninstall entry; elsewhere it says where to press. The browser asks whether the app's data goes too. A client never deletes the browser's files itself. |

A client never makes a shortcut of its own and calls that installed. [docs/web-apps.md](docs/web-apps.md) has what each browser does, and how to tell whether an app is there.

## Versions

Versions follow [Semantic Versioning 2.0.0](https://semver.org), with two limits: letters are lowercase, because Windows sees `1.0.0-Beta.json` and `1.0.0-beta.json` as one file, and there is no `+` part, because two versions that differ only there have no order. The whole text must match:

```text
^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(-(0|[1-9][0-9]*|[0-9]*[a-z-][0-9a-z-]*)(\.(0|[1-9][0-9]*|[0-9]*[a-z-][0-9a-z-]*))*)?$
```

There is no `v` in a file or in what people type. The release's tag has it: `2.13.0` is the release `v2.13.0`.

A version is at most 64 characters. Its numbers can be larger than a computer's own whole numbers, so a client compares them by length first and then digit by digit.

The order is that of Semantic Versioning: `1.0.0-alpha`, `1.0.0-alpha.2`, `1.0.0-beta`, `1.0.0-rc`, `1.0.0`. Vaporsoft's own products use only `alpha`, `beta` and `rc`; others may use other labels.

### Which version people get

1. Leave out versions that are pulled, that are in a format the client doesn't know, or that have no download for this platform. For a theme, the program it goes into takes the place of the platform.
2. If any stable version is left, take the newest of those.
3. Otherwise take the newest prerelease.

`vapor install nfty@2.12.0` asks for exactly that version, and `--pre` counts prereleases as well in step 2.

An upgrade does the same, with two additions. Someone who has a prerelease is also offered newer prereleases. An upgrade never goes to an older version by itself.

| In the catalog | Installed | They get |
| --- | --- | --- |
| `1.0.0`, `1.1.0-beta` | nothing | `1.0.0` |
| `0.8.0-alpha`, `0.9.0-alpha` | nothing | `0.9.0-alpha` |
| `1.0.0`, `1.1.0-beta`, `1.1.0-beta.2` | `1.1.0-beta` | `1.1.0-beta.2` |
| `1.9.0`, `1.10.0` | `1.9.0` | `1.10.0` |
| `2.0.0`, and `2.1.0` pulled | `2.1.0` | the reason, and an offer to go back to `2.0.0` |
| `2.0.0` for Linux, `3.0.0` for Windows only | `2.0.0` on Linux | nothing new |

### Pulling a bad version

Add it to `pulled` in `about.json`, with the reason:

```json
"pulled": {
  "2.12.0": "Loses the palette when a CookBook is saved twice"
}
```

The version file stays. From then on:

- Nobody new gets the version, not even by asking for it. A client gives the reason instead.
- People who have it are told the reason, and offered the newest version that isn't pulled, even when that is an older one.
- A rollback to it asks first.

Never use the number again. Taking an entry out of `pulled` makes the version available again.

## Several catalogs

`vapor` comes with this catalog, `vaporsoft`. People add others with `vapor source add owner/repo`.

A client reads a catalog in one request, as a `.tar.gz` of its folder. `owner/repo` means `https://github.com/<owner>/<repo>/archive/HEAD.tar.gz`, the archive that GitHub makes of the repository's default branch, and any other https address of a `.tar.gz` works too. GitHub sends that address on to another one, which gives the `ETag`. The client keeps it, so it downloads the archive again only after a change.

The catalog is where `catalog.json` is: at the top of the archive, or in the one folder that everything is in, as GitHub makes it. The client reads `catalog.json` and `packages/*/*.json` there and ignores the rest, also the record that git puts at the start of its archives.

A catalog is public. A client never signs in to read one, so a private repository can't be added.

The archive has limits too, because a catalog can come from anyone: 64 MB unpacked and 20,000 entries, counted as they are read. The files a client takes from it follow the same rules on paths and links as a product's: see [What a client must refuse](#what-a-client-must-refuse).

- **Names:** each source goes by the `name` in its `catalog.json`. When that name is taken, the person picks another one while adding it. No other source can be called `vaporsoft`.
- **vapor itself:** only the `vaporsoft` catalog may list a product with the id `vapor` or `vaporsoft`. A client leaves it out of any other.
- **Clashes:** `nfty` means the one in `vaporsoft`, if there is one. If only one other source has it, it means that one. If several do, a client asks for `source/nfty`, which always works.
- **Staying put:** an installed product remembers its source, and upgrades only ever come from there. A product with the same name that turns up elsewhere never replaces it.

## What a client must refuse

A catalog can come from anyone, so a client never trusts that somebody else has checked it. It leaves out the file, or stops the install, and says why.

**In the files**
- A `format` it doesn't know, a field it doesn't know, other than a program under a theme's `downloads`, a required field that is missing, a name that is there twice, or a value that the schema doesn't allow.
- An `id` that isn't its folder, a `version` that isn't its file name, or a `pwa` on another site than `url`.
- Control characters and characters that turn text around, in anything it prints. They can repaint a terminal. An address holds plain ASCII only.
- A version it already has whose file now holds another hash. A published version never changes, so this is a warning sign, and a client says so.

**While downloading**
- An address, or any address it is sent on to, without https.
- More bytes than `size`, or a different size or SHA-256 at the end. It checks before it opens the file.

**While unpacking**
- An entry with an absolute path, a drive, `..`, or a character or name that Windows doesn't allow. It reads `\` as `/` before it looks, because Windows PowerShell writes zips that way, crispr's among them.
- Links of any kind, and two files whose paths differ only in capitals.
- More than 4 GB or 100,000 entries. It counts what it really unpacks and not what the archive says.
- An archive without the programs that `commands` and `shortcuts` name, or with a `keep` folder in it.

**In a theme**
- A `.vsix` that is more than a theme. Its `extension/package.json` must have the version of the file that names it, and may add only `themes`, `iconThemes` and `productIconThemes` under `contributes`, and at least one of them. It has no `main`, no `browser`, no `vscode:uninstall` script, and nothing in `extensionDependencies` or `extensionPack`, because those run code or bring in other extensions. Its entries follow the rules above.
- A `.json` for Zed that isn't a theme family: `name`, `author` and at least one theme, each with a `name`, an `appearance` of `light` or `dark`, and a `style`. Zed only notes a bad file in its log, so without this check a client would say that it is installed when it isn't.

A client unpacks beside the version that is in use and switches over only when all of this has passed, so a failed upgrade changes nothing.

**On the computer**
- Running anything from a product during an install, an upgrade or a removal. There are no install scripts, and no field that could name one.
- A program that ends in `.exe`, `.com`, `.cmd`, `.bat`, `.ps1`, `.vbs`, `.js` or `.sh`, in any capitals.
- A command that another product already has, or that would hide one that is already on the computer, until the person says yes. `vapor` and `vaporsoft` are never given away.
- Asking for administrator rights.
- Installing a web app by any way that skips the browser's question: administrator policy, a debugging connection, or writing the browser's files.
- Handing a package name to `dotnet`, `npm` or an editor through a shell. Each goes as its own argument. On Windows, `npm` and `code` are `.cmd` files, which Windows always runs through its shell, so a client gives a `.cmd` file only arguments made of letters, digits and `@ / . _ -`, and refuses any other.

In .NET 10 and later, `JsonSerializerOptions.Strict` refuses unknown fields, missing ones and names that are there twice. With source generation, set its options one by one.

### What this protects against

The hashes catch a file that was swapped or damaged after it was listed. They don't protect against someone who can change the catalog itself, so who can merge here is what everything rests on. Files are not signed in format 1.

## When the format changes

`format` is a whole number, and each file has its own. The schemas carry it in their names: `app.v1.json`.

- **A new number:** any field, kind, platform or registry that is added, taken away or means something else. A client that doesn't know a field can't know whether it matters: one that skipped `keep` would lose people's settings.
- **The same number:** a program that themes can go into, which an old client skips by the rule under [Themes](#themes). Also better hints, clearer words, and corrections that don't change which files are good.
- **Old files stay as they are.** Published version files are never converted, so a client reads every format there has been.
- **An old client** leaves out what it doesn't know and keeps working. It skips a version in a newer format and says that a newer `vapor` can install it. It skips a product whose `about.json` is newer. If `catalog.json` is newer, it stops and asks for an update.
- **`about.json` and `catalog.json`** stay on the lowest number that can say what they say, so old clients keep seeing the product.
- **The files of `vapor` itself** stay on format 1 for good, its version files too. An old `vapor` skips a format it doesn't know, so in a newer one it could never find its own update.

## Left out of format 1

None of today's products needs these, and each can come with a later number:

- Products that need another product, or something else on the computer, first.
- Paths that differ between platforms, and macOS `.app` bundles.
- Icons for shortcuts. On Windows the program's own icon shows; on Linux a shortcut has none.
- Signatures.
- Themes for other programs than VS Code and Zed. Each can come without a new format number.
