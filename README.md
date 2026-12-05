# Voiwd Portfolio

A single-page Unity publisher portfolio built with Vite, TypeScript, Anime.js, and Three.js.

## Preview

```sh
npm ci
npm run dev
```

`npm run build` checks TypeScript and builds the static site in `dist/`. The build uses relative URLs, so it can be hosted either at a domain root or under a repository path such as `/portfolio/`. For GitHub Pages, select GitHub Actions as the publishing source and publish the built `dist/` directory. [Vite's GitHub Pages setup guide](https://vite.dev/guide/static-deploy.html#github-pages)

The development preview shows two sample catalog cards and a dismissible release notice while the real catalog is empty. Reload the development page to reopen the example notice. The production build displays only published entries and configured release notices.

## Use the ASCII cube

The cube rotates on two randomly chosen axes until the first interaction. Drag a visible face to turn a layer. Drag around the cube to orbit the camera. With the cube focused, the arrow keys orbit and `U`, `D`, `L`, `R`, `F`, and `B` turn the named faces. Hold Shift to reverse a turn.

The catalog locomotive adapts the compact train and wheel frames from [Toyoda Masashi's `sl`](https://github.com/mtoyoda/sl). The original notice is in [`public/sl-license.txt`](public/sl-license.txt).

## Edit the site content

All editable content is in [`src/content/`](src/content/).

### Add an asset

1. Copy `src/content/assets/_template.json` to a lowercase, hyphenated filename such as `src/content/assets/interaction-prompt.json`. Asset files beginning with `_` are drafts and stay out of the published build and Git. The template itself is tracked.
2. Edit `title`, `summary`, `description` (one paragraph per entry), `tags` (one label per entry), and `publishedAt` (in `YYYY-MM-DD` format). Each item in `links` takes a `label` and a `url`.
3. To add a banner, put it under `public/media/` and set `"cover": { "src": "./media/interaction-prompt.webp", "alt": "Describe what the banner shows" }`. An empty `src` hides the banner.
4. Run `npm run build` and publish the updated `dist/`. The catalog lists the newest releases first and gives each entry a shareable fragment such as `#asset-interaction-prompt`.

Edit `src/content/catalog-preview.json` to change the sample cards.

### Edit the bio

Edit `bio` in `src/content/profile.json` to change the introduction on the profile card.

### Edit the popup

Edit `src/content/announcement.json` for the public popup, or `src/content/announcement-preview.json` for the local example.

- `label` is the title in the window bar. `title` and `summary` are the main heading and message inside the window.
- `image` accepts an object with `src` and `alt`, using the same path format as a project banner. Set `image` to `null` to hide it.
- `linkLabel` and `linkUrl` set the link text and destination. A `null` URL links to the selected project when one is set. An empty URL hides the link.
- `closeText` is the visible close button text. `closeLabel` is its name for screen readers.
- Set `asset` to a published project's filename without `.json` to inherit its title, summary, and catalog link wherever those fields are set to `null`. With `asset` set to `null`, use `enabled: true` and fill in `title` to show a standalone popup.
- `enabled: false` hides the popup. With `enabled` set to `null`, a valid selected project enables it. Visitors can dismiss the public popup for the current browser session.
