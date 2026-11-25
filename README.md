# astro-server-island-html-changes-every-build

Minimal reproduction: a prerendered Astro page that contains a server island (`server:defer`) produces different HTML on every build of the same source.

## Run

```sh
npm install
sh repro.sh
```

`repro.sh` fixes `ASTRO_KEY`, builds twice, and diffs `dist/client/index.html`. It prints `NG: ...` and exits with 1 when the two outputs differ.

## Setup

* `astro` 7.4.13 with `@astrojs/node` 11.1.14, `output: "static"`
* `src/pages/index.astro` renders `<Greeting server:defer />` with no props

## Observed

Two values change between builds:

* `e=` in the `/_server-islands/Greeting?...` URL: `encryptString()` uses a random IV per call
* `data-island-id` and the `replaceServerIsland()` argument: `crypto.randomUUID()`

## Expected

Building the same source twice gives byte-identical prerendered HTML.
