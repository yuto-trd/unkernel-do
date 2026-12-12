// unkernel を Cloudflare Workers (workerd) 上の Durable Object で動かすための
// パッチ。postinstall で node_modules 内の unkernel に適用する。
//
// 1. web エントリー (dist/web.mjs) は、モジュール読み込み時に未使用アセット
//    (GL/Vulkan 用 wasm など) の URL を
//    `new URL("./unkernel.wasm", import.meta.url)` の形で組み立てる。
//    workerd では import.meta.url が有効な URL でないため
//    `TypeError: Invalid URL string` で落ちる。カーネル本体は
//    `unkernel/unkernel.wasm` を静的モジュールとして直接渡しており、
//    これらの URL は使わないので、無害なベース URL に差し替える。
//
// 2. core チャンク (dist/_chunks/core.mjs) の GL レンダラー読み込み
//    (loadGlCore) は `import(/* @vite-ignore */ url)` という、バンドラーが
//    追跡できない動的 import を含む。Arkor (upwind adapter) のビルド監査が
//    これを「実行できない Function」として拒否する。DO 内では画面表示を
//    使わないため、この読み込み自体を無効化する。
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "node_modules", "unkernel", "dist");

function patch(file, replacements, alreadyMarker) {
  const target = join(dist, file);
  if (!existsSync(target)) {
    console.warn(`[patch-unkernel] ${file} が見つかりません。スキップします。`);
    return;
  }
  const before = readFileSync(target, "utf8");
  let after = before;
  for (const [pattern, replacement] of replacements) {
    after = after.replace(pattern, replacement);
  }
  if (after === before) {
    if (before.includes(alreadyMarker)) {
      console.log(`[patch-unkernel] ${file}: 適用済みです。`);
    } else {
      console.warn(
        `[patch-unkernel] ${file}: 対象パターンが見つかりません。unkernel のバージョンを確認してください。`,
      );
    }
    return;
  }
  writeFileSync(target, after);
  console.log(`[patch-unkernel] ${file}: パッチを適用しました。`);
}

patch(
  "web.mjs",
  [
    [
      /new URL\("(\.\/[^"]+)", import\.meta\.url\)/g,
      'new URL("$1", "https://unkernel.invalid/")',
    ],
  ],
  "https://unkernel.invalid/",
);

patch(
  join("_chunks", "core.mjs"),
  [
    [
      /await import\(\s*\/\* @vite-ignore \*\/\s*url\s*\)/,
      'await Promise.reject(new Error("GL module loading is disabled in this build"))',
    ],
  ],
  "GL module loading is disabled in this build",
);
