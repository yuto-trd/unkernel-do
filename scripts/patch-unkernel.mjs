// unkernel の web エントリー (dist/web.mjs) は、モジュール読み込み時に
// 未使用アセット (GL/Vulkan 用 wasm など) の URL を
// `new URL("./unkernel.wasm", import.meta.url)` の形で組み立てる。
// Cloudflare Workers (workerd) では import.meta.url が有効な URL でないため
// `TypeError: Invalid URL string` で落ちる。カーネル本体は
// `unkernel/unkernel.wasm` を静的モジュールとして直接渡しており、
// これらの URL は使わないので、無害なベース URL に差し替える。
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, "node_modules", "unkernel", "dist", "web.mjs");

if (!existsSync(target)) {
  console.warn("[patch-unkernel] unkernel が見つかりません。スキップします。");
  process.exit(0);
}

const before = readFileSync(target, "utf8");
const after = before.replace(
  /new URL\("(\.\/[^"]+)", import\.meta\.url\)/g,
  'new URL("$1", "https://unkernel.invalid/")',
);

if (after === before) {
  if (before.includes("https://unkernel.invalid/")) {
    console.log("[patch-unkernel] 適用済みです。");
  } else {
    console.warn(
      "[patch-unkernel] 対象パターンが見つかりません。unkernel のバージョンを確認してください。",
    );
  }
  process.exit(0);
}

writeFileSync(target, after);
console.log("[patch-unkernel] import.meta.url の参照を差し替えました。");
