# unkernel-do

Cloudflare Durable Object の中で [unkernel](https://unkernel.dev)（Linux カーネルを
WebAssembly 化したもの）を動かすデモです。

- `GET /` : コマンド実行フォーム
- `POST /exec` : `{"cmd": "uname -a"}` を送ると、DO 内の Linux で実行して
  `{stdout, stderr, exitCode, elapsedMs}` を返します

Durable Object がカーネルを起動し、同じインスタンスが生きている間は
同じ Linux マシンを使い続けます（ディスクはメモリ上のみで、再起動で消えます）。

## ローカルで動かす

```sh
npm install
npx wrangler dev
curl -X POST localhost:8787/exec -H 'content-type: application/json' -d '{"cmd":"uname -a"}'
```

## メモ

- `wrangler.jsonc` の `define` で `import.meta.url` を差し替えているのは、
  unkernel の web エントリーが未使用アセットの URL を `import.meta.url` から
  組み立てるためです（Workers ではそのままではエラーになります）。
  カーネル本体は `unkernel/unkernel.wasm` を CompiledWasm として直接渡しています。
- カーネルのメモリは 128MiB、kwemu の JIT は無効（Workers では動的 Wasm
  コンパイルが許可されないため）です。
