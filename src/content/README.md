# Portfolio content

## What each file controls

- [`profile.json`](profile.json) contains the `bio` shown on the introduction card.
- [`announcement.json`](announcement.json) controls the public popup. [`announcement-template.json`](announcement-template.json) controls the local example.
- [`asset-template.json`](asset-template.json) is the blank model to copy when creating a project.
- [`assets/`](assets/) contains one JSON file per catalog card.

## Naming catalog files

- `assets/<name>.json` is a public asset. Use lowercase, hyphenated names such as `interaction-prompt.json`. The name becomes part of the card link, such as `#asset-interaction-prompt`.
- `assets/<name>-template.json` is an example card shown only in the development preview while the public catalog is empty. Keep its `slug` field when renaming the file to preserve its link.
- `assets/_<name>.json` is a local draft. Git and the site build exclude these files. When the project is ready for the public catalog, remove the leading underscore from its filename.

## Add or edit a project

Copy [`asset-template.json`](asset-template.json) into `assets/` and give it a draft or public filename. Edit `title`, `summary`, `description` (one paragraph per entry), `tags` (one label per entry), and `publishedAt` (in `YYYY-MM-DD` format). Each entry in `links` takes a `label` and a `url`. The catalog sorts public entries by release date, newest first.

For a banner, place the image in `public/media/` and set `cover` to an object with `src` and `alt`. Use a path such as `./media/interaction-prompt.webp`. An empty `src` hides the banner.

## Edit the popup

- `label` controls the window bar. `title` and `summary` control the heading and message inside.
- `image` takes `src` and `alt`, just like a project banner. Set it to `null` to hide the image.
- `linkLabel` and `linkUrl` control the link text and URL. A `null` URL links to the selected card, and an empty URL hides the link.
- `closeText` is the visible text on the close button. `closeLabel` is its accessible name.
- `asset` is the public asset's filename without `.json`. The example popup uses the example card's `slug`. A selected card supplies the default title, summary, and destination when those fields are set to `null`.
- `enabled: false` hides the popup. With `enabled: null`, it appears when a valid card is selected. For a standalone popup, use `enabled: true`, set `asset` to `null`, and fill in `title`.

Run `npm run dev` to review edits locally. When the content is ready to publish, run `npm run build` and publish the updated `dist/`.
