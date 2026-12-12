# unkernel-do

Cloudflare Durable Object の中で [unkernel](https://unkernel.dev)（Linux カーネルを
WebAssembly 化したもの）を動かすデモです。[Arkor](https://www.arkor.dev) 上の
Next.js アプリとしてデプロイします（Arkor では fetch ハンドラー形式の
Durable Object 公開が非対応のため）。

- `GET /` : コマンド実行フォーム
- `POST /api/exec` : `{"cmd": "uname -a"}` を送ると、DO 内の Linux で実行して
  `{stdout, stderr, exitCode, elapsedMs, bootedAt}` を返します

Durable Object（`src/objects/linux-box.ts` の `LinuxBox`）がカーネルを起動し、
同じインスタンスが生きている間は同じ Linux マシンを使い続けます
（ディスクはメモリ上のみで、再起動で消えます）。

## Arkor の設定

- Bindings に Durable Object namespace `LINUX_BOX` を登録し、
  Module path `src/objects/linux-box.ts`、Exported class `LinuxBox` を指定します。
- Next.js 側は `@stayingupwind/sdk` の `durableObject<LinuxBox>('LINUX_BOX')`
  で namespace を取得します。

## ローカルで動かす

```sh
npm install
UPWIND_DURABLE_OBJECTS='[{"name":"LINUX_BOX","module":"src/objects/linux-box.ts","className":"LinuxBox"}]' npx upwind dev
curl -X POST localhost:3000/api/exec -H 'content-type: application/json' -d '{"cmd":"uname -a"}'
```

## メモ

- カーネル本体は `unkernel/unkernel.wasm` を静的モジュールとして直接渡しています。
- unkernel の web エントリーは読み込み時に `import.meta.url` から未使用
  アセットの URL を組み立て、workerd ではエラーになるため、
  `scripts/patch-unkernel.mjs`（postinstall）で無害な URL に差し替えています。
  あわせて、GL レンダラーの動的 import（Arkor のビルド監査で拒否される）も
  同スクリプトで無効化しています。
- カーネルのメモリは 128MiB、kwemu の JIT は無効（Workers では動的 Wasm
  コンパイルが許可されないため）です。
