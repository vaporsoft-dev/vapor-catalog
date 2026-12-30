# Decisions

JSON was settled first, on December 27, 2026. The rest started as a proposal that day. Trying it on the real releases showed where it fell short, and this is what changed.

| The proposal | Now | Why |
| --- | --- | --- |
| Only `catalog.json` has the format version | Every file has `format` | Published files never change, so old and new formats will stand side by side |
| One schema for all version files | One for each kind: `app`, `library`, `theme` | Each says exactly what belongs in it, and an editor's hints fit |
| A download is `url` and `sha256` | Also `size` and `folder` | nfty's archives have everything in one inner folder and crispr's zip has none. The size stops a download that never ends |
| `.exe` is not mentioned | It is never written and always added | `Nfty.Desktop` looks like it has an extension already, so a program can't tell by itself |
| `keep` for nfty's `.nfty` | Also crispr's `crispr-out`, and folders only | crispr writes its PNGs beside itself unless told otherwise, so an upgrade or removal would have lost them. Windows links folders without administrator rights, but not files |
| `packages` by operating system | A list, each with a `for` | The design system has one package each for the web, Avalonia, WPF and WinUI. And the computer you build on doesn't say where the app will run |
| Every product has version files | `web` has none | Kata is served from its site, so there is only ever one version |
| `web` opens a page | It installs the web app when there is one, with `pwa` | Kata can be installed, so `vapor install kata` should do that. The browser does the installing and always asks, so vapor takes you to its question and checks the result. See [web-apps.md](web-apps.md) |
| Pulled is a mark | It has a reason | People who have the version need to know what is wrong with it |
| Newest stable, else newest prerelease | The same, and only versions for your platform. A prerelease can move to a newer prerelease | crispr is Windows only. Someone on `1.1.0-beta` would never have got `1.1.0-beta.2` |
| Strict SemVer | Also lowercase and no `+` part | Windows sees `1.0.0-Beta.json` and `1.0.0-beta.json` as one file |
| Yours wins when names clash | The same, and an installed product stays with its source | Otherwise a product with the same name in another catalog could replace it in an upgrade |

New in the standard:

- **How a catalog is read:** as one archive of the repository. GitHub allows only 60 questions an hour without a sign-in, too few to ask for each file, and this way any repository with these folders is a catalog, with nothing to build or host.
- **What a client must refuse:** the proposal left this open.
- **Two homes:** the catalog is in the `vaporsoft-dev` organization, like nfty's community gallery, and the code of `vapor` in the personal account, like nfty itself. The catalog's address is built into every `vapor`, so it is the one that has to stay. Settled on December 28, 2026. On December 30, 2026, the code of `vapor` and the products moved to the organization too, so everything now has one owner.
- **No token from the products:** one that may tell the catalog about a release could also change it. The catalog looks for itself. See [releases.md](releases.md).
- **Themes for more than one program:** VS Code and Zed from the start. Zed gets one JSON file in its own folder and not an extension, because Zed has no command that installs one. Adding a program no longer needs a new format number: the three fields are always the same, so an old client can skip what it doesn't know and still update the rest.
- **A theme is never code:** a VS Code extension can run anything, so one that holds more than themes is refused.
- **Five clarifications, from working out vapor's commands:** npm's install scripts stay off, `.cmd` files on Windows get only plain arguments, a catalog's archive has limits, only this catalog may list `vapor`, and vapor's own files stay on format 1. No JSON file changed.

## What the products showed

Checked on December 27, 2026, against the released files and registries.

- **nfty:** main says 3.0.2, but the newest release is 2.13.0. Both portable archives hold the desktop app and the command line.
- **crispr:** the names in its zip have backslashes, so a client has to read them as slashes before it checks a path.
- **Akira:** its changelog has a 1.0.0-beta.2 that isn't released. 1.0.0-beta is the newest on NuGet.
- **Kata:** the app is at kata.vaporsoft.dev, and it can be installed: its manifest has a name, a fixed id, a window of its own and an icon, and a service worker keeps it for use offline. The github.io address in its README is an old one: that deployment was dropped in September.
- **Themes:** release 1.0.0 holds the VS Code extension only. The Zed theme came after it and isn't released. To add it, a release needs one Zed theme file, a `.json` with the whole family in it, beside the `.vsix`. Whether the extension is on the VS Code Marketplace couldn't be checked.
- **Not listed:** Zen, which has no release yet.
