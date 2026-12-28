# Changelog

Versions count the standard, the schemas and the checks. Adding a product or a new version of one doesn't raise them.

## 0.1.0-alpha

The first standard, format 1.

- **SPEC.md:** the layout, every field, the four kinds, how web apps are installed, which version people get, bad versions, several catalogs, what a client must refuse, and how the format changes.
- **Themes** can be for VS Code, Zed or both, and a later program needs no new format.
- **Schemas** for `catalog.json`, `about.json` and the version files of apps, libraries and themes, with hints for editors.
- **The first six products:** nfty, crispr, Akira, the design system, the themes and Kata.
- **Checks:** the files, that a theme holds nothing but themes, that published versions never change, and that downloads, packages and web apps are what the files say. CI runs them on every pull request, and all downloads once a week.
- **docs/design.md:** the design of `vapor` itself, its commands and its code. Nothing of it is built yet.

## 0.0.0-alpha

- An empty repository.
