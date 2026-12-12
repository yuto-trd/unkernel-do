"use client";

import { useState } from "react";

export default function Page() {
  const [cmd, setCmd] = useState("uname -a");
  const [out, setOut] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setOut(`$ ${cmd}\n(実行中…)`);
    try {
      const res = await fetch("/api/exec", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cmd }),
      });
      const data = (await res.json()) as {
        stdout?: string;
        stderr?: string;
        exitCode?: number;
        elapsedMs?: number;
        error?: string;
      };
      if (!res.ok) {
        setOut(`$ ${cmd}\nエラー: ${data.error ?? res.status}`);
        return;
      }
      setOut(
        `$ ${cmd}\n${data.stdout ?? ""}${data.stderr ?? ""}\n[exit ${data.exitCode}, ${data.elapsedMs} ms]`,
      );
    } catch (err) {
      setOut(`$ ${cmd}\nエラー: ${String(err)}`);
    }
  }

  return (
    <main>
      <h1>Linux in a Durable Object</h1>
      <p>
        Cloudflare Durable Object の中で{" "}
        <a href="https://unkernel.dev">unkernel</a>
        （Linux カーネルを WebAssembly 化したもの）が動いています。
      </p>
      <form onSubmit={onSubmit}>
        <input
          value={cmd}
          onChange={(e) => setCmd(e.target.value)}
          size={60}
          autoComplete="off"
        />{" "}
        <button type="submit">実行</button>
      </form>
      <pre
        style={{
          background: "#111",
          color: "#0f0",
          padding: "1em",
          whiteSpace: "pre-wrap",
          minHeight: "8em",
        }}
      >
        {out}
      </pre>
    </main>
  );
}
