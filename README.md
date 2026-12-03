# astro-server-island-html-changes-every-build

Minimal reproduction: a prerendered Astro page that contains a server island (`server:defer`) produces different HTML on every build of the same source, **even when both builds use the same `ASTRO_KEY`**.

## Run

```sh
npm install
sh repro.sh
```

`repro.sh` does the following:

1. Creates one key with `astro create-key` (or uses `ASTRO_KEY` if it is already set), exports it as `ASTRO_KEY`, and prints it.
2. Builds twice with that key and diffs `dist/client/index.html`.
3. If the files differ, runs `inspect.mjs` to show which values differ. It decrypts `e=` from both builds with the printed key. AES-GCM decryption succeeds only with the key used to encrypt, so this shows that both builds used the same key.
4. Prints `NG: ...` and exits with 1.

## Setup

* `astro` 7.4.13 with `@astrojs/node` 11.1.14, `output: "static"`
* `src/pages/index.astro` renders `<Greeting server:defer />` with no props

## Observed

Output of `inspect.mjs` from one run:

```text
1. e= (the encrypted component export), shown as IV | ciphertext
   build A: BFECA441DCE1906DB6128A54 | /qSbCbxvf6BvVb4ZnJrlTUImbH/MkWA=
   build B: E116B7A76F82EBC197B27A0D | pnEtd7VB9hUa/f3XPy/ahZU5o0Zje0A=
   IV:         DIFFERENT (encryptString() draws a random IV on every call)
   ciphertext: DIFFERENT (follows from the IV)
   Both decrypt with the ASTRO_KEY above, so both builds used that key:
   build A: "default"
   build B: "default"
   plaintext:  same

2. data-island-id and the replaceServerIsland() argument
   build A: ecc8d63f-96d2-4614-998e-d6e771f14ba2
   build B: be5cefd0-ae60-47ba-b8b2-b4907174a1f5
   DIFFERENT (crypto.randomUUID(); the key is not involved)
```

Two values change between builds, and neither one comes from the key:

* `e=` in the `/_server-islands/Greeting?...` URL (and `p=` and `s=` when the island has props or slots): `encryptString()` in `@astrojs/runtime` calls `crypto.getRandomValues()` for a new IV on every call. The key and the plaintext are the same in both builds.
* `data-island-id` and the `replaceServerIsland()` argument: `crypto.randomUUID()`.

Fixing `ASTRO_KEY` is necessary, because without it Astro creates a new key for every build. It is not enough to make the output reproducible.

## Expected

Building the same source twice gives byte-identical prerendered HTML.
