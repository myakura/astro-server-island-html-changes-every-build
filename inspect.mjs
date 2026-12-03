// Explain how two prerendered HTML files from repro.sh differ.
// Usage: ASTRO_KEY=... node inspect.mjs out-a/index.html out-b/index.html
import { readFileSync } from "node:fs";

const IV_HEX_LENGTH = 24;

const [fileA, fileB] = process.argv.slice(2);
const encodedKey = process.env.ASTRO_KEY;
if (!fileA || !fileB || !encodedKey) {
	console.error("Usage: ASTRO_KEY=... node inspect.mjs <a.html> <b.html>");
	process.exit(2);
}

// Same import as decodeKey() in @astrojs/runtime.
const key = await crypto.subtle.importKey(
	"raw",
	Buffer.from(encodedKey, "base64"),
	"AES-GCM",
	false,
	["decrypt"],
);

function readIsland(file) {
	const html = readFileSync(file, "utf8");
	const url = html.match(/href="(\/_server-islands\/[^"]+)"/)?.[1];
	const id = html.match(/<script[^>]*\sdata-island-id="([^"]+)"/)?.[1];
	if (!url || !id) {
		throw new Error(`No server island found in ${file}`);
	}
	const { pathname, searchParams } = new URL(url.replaceAll("&amp;", "&"), "http://localhost");
	const componentId = pathname.split("/").pop();
	const e = searchParams.get("e");
	return { componentId, e, id };
}

// Same steps as decryptString() in @astrojs/runtime.
async function decrypt(encoded, additionalData) {
	const plaintext = await crypto.subtle.decrypt(
		{
			name: "AES-GCM",
			iv: Buffer.from(encoded.slice(0, IV_HEX_LENGTH), "hex"),
			additionalData: new TextEncoder().encode(additionalData),
		},
		key,
		Buffer.from(encoded.slice(IV_HEX_LENGTH), "base64"),
	);
	return new TextDecoder().decode(plaintext);
}

const a = readIsland(fileA);
const b = readIsland(fileB);
const context = `export:${a.componentId}`;
const plainA = await decrypt(a.e, context);
const plainB = await decrypt(b.e, context);
const same = (x, y) => (x === y ? "same" : "DIFFERENT");

console.log(`
What differs between the two builds:

1. e= (the encrypted component export), shown as IV | ciphertext
   build A: ${a.e.slice(0, IV_HEX_LENGTH)} | ${a.e.slice(IV_HEX_LENGTH)}
   build B: ${b.e.slice(0, IV_HEX_LENGTH)} | ${b.e.slice(IV_HEX_LENGTH)}
   IV:         ${same(a.e.slice(0, IV_HEX_LENGTH), b.e.slice(0, IV_HEX_LENGTH))} (encryptString() draws a random IV on every call)
   ciphertext: ${same(a.e.slice(IV_HEX_LENGTH), b.e.slice(IV_HEX_LENGTH))} (follows from the IV)
   Both decrypt with the ASTRO_KEY above, so both builds used that key:
   build A: ${JSON.stringify(plainA)}
   build B: ${JSON.stringify(plainB)}
   plaintext:  ${same(plainA, plainB)}

2. data-island-id and the replaceServerIsland() argument
   build A: ${a.id}
   build B: ${b.id}
   ${same(a.id, b.id)} (crypto.randomUUID(); the key is not involved)`);
