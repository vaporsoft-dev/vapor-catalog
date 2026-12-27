# Installing web apps

What a terminal tool can do to install a web app (a PWA), for whoever builds `vapor`. From browser documentation, read on December 27, 2026. Nothing here was tried on a real desktop: see [Still to try](#still-to-try).

## The short version

A tool can't install a web app by itself. The browser does it, and the person always confirms in the browser. A tool can open the right page, say what to press, see when the app has arrived, and start the browser's own removal on Windows.

## The ways there are

| Way | A real install? | The person confirms? | Used |
| --- | --- | --- | --- |
| Open the site, and press the browser's install button | Yes | Yes | Yes, this is the standard way |
| Open a page with the `<install>` button, or `navigator.install()` | Yes | Yes | Allowed |
| The policy `WebAppInstallForceList` | Yes | No | Never |
| The browser's debugging connection (`PWA.install`) | Yes, but not in the person's own profile | No | Never |
| `--app=<address>` with a shortcut that vapor makes | No, it only looks like one | | Never |

**The browser's button.** Edge shows "App available" in the address bar and Chrome an install icon; press it, then Install ([Edge](https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/ux)). Safari has File > Add to Dock from version 17. That makes two presses.

**`<install>` and `navigator.install()`** are on by default in Chrome and Edge 158 and later, on Windows, macOS and Linux ([Microsoft, December 10, 2026](https://blogs.windows.com/msedgedev/2026/12/10/making-the-web-a-better-place-to-discover-and-install-apps/)). A page can offer an app of another site by its manifest, so vapor or vaporsoft.dev could show one plain button in place of an icon to look for. The browser still asks. `navigator.install()` for another site asks for a permission as well, so use `<install>`. WebKit is against the feature and Mozilla has not said ([intent to ship](http://www.mail-archive.com/blink-dev@chromium.org/msg17504.html)).

**The policy** installs silently, but writing it takes administrator rights: a person can only read `HKCU\Software\Policies` ([Johannes Passing](https://jpassing.com/2021/08/09/using-registry-based-group-policies-in-applications/)), and on Linux it is a file in `/etc`. The person then can't remove the app ([Google](https://support.google.com/chrome/a/answer/9367354?hl=en)). It is made for companies that manage their computers.

**The debugging connection** has not worked on the person's own profile since Chrome 136, because thieves used it to steal cookies ([Chrome](https://developer.chrome.com/blog/remote-debugging-port)). An app installed into another profile would be of no use.

**`--app=`** opens a site in a window without tabs. With a shortcut it looks like an app, but the browser doesn't know it as one, so it isn't among the browser's apps and can't be removed there. It also needs Chrome or Edge, and those can do the real thing.

## Seeing whether it is there

Browsers built on Chromium name each web app by 32 letters that come from its `id`, the same on every computer:

1. Take the SHA-256 of the `id`, and the SHA-256 of those 32 bytes.
2. Take the first 16 bytes in hexadecimal and turn each digit `0` to `f` into the letter `a` to `p`.

This gives the known names of YouTube, Gmail, Google Docs and Google Drive. `https://kata.vaporsoft.dev/` gives `gnedhfkkbceckkaejjkhacgaebdpopnf`.

| System | Where the name turns up |
| --- | --- |
| Windows | `HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall`: an entry whose `UninstallString` starts the browser with `--uninstall-app-id=<name>` |
| Linux | `~/.local/share/applications`: a file such as `chrome-<name>-Default.desktop` |
| macOS | `~/Applications/Chrome Apps.localized`, and a folder like it for other browsers: a small `.app` for each web app |

Safari puts its web apps in `~/Applications` and doesn't use these names, so vapor can't be sure there. Each browser, and each profile in it, has its own copy of an app with its own data.

These places are the browsers' own business and can change. When vapor finds nothing, it says that it can't see the app, not that there is none.

## Removing it

- **Windows:** start the program and options in `UninstallString`, not through a shell. The browser asks the person; there is no silent way.
- **macOS and Linux:** say where to press: the menu of the app's window, then Uninstall. Deleting the `.app` in Finder doesn't remove the app from the browser.

## Kata

Checked on the live site on December 27, 2026: the manifest has the name Kata, `id` and `start_url` `/`, `display` `standalone` and an SVG icon for any size and purpose. The page opens, and its service worker keeps the page itself for use offline. The type that the manifest is sent as could not be seen; `npm run check:downloads` looks at it, and only the `<install>` button depends on it.

## Still to try

On a real computer, before `vapor` relies on it:

- The whole of `vapor install kata` in Edge and Chrome on Windows, in Chrome and Safari on a Mac, and in Chrome on Linux.
- That Edge writes the same kind of uninstall entry as Chrome. The sources show Chrome's.
- How a `.app` on macOS holds the name, and Chrome from Snap or Flatpak on Linux, which may not write to these places.
- Whether `<install>` works on a page that vapor serves from the computer itself.
- Firefox on Windows, from version 143, can add a site to the taskbar in a window of its own. Whether vapor can take the person there is not known, so for now it counts as a browser that can't install.
