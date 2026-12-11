import { DurableObject } from "cloudflare:workers";
import { createKernel } from "unkernel/web";
import kernelModule from "unkernel/unkernel.wasm";

interface Env {
  LINUX_BOX: DurableObjectNamespace<LinuxBox>;
}

const PAGE = `<!doctype html>
<html lang="ja">
<head><meta charset="utf-8"><title>unkernel in a Durable Object</title></head>
<body style="font-family:monospace;max-width:720px;margin:2em auto;padding:0 1em">
<h1>Linux in a Durable Object</h1>
<p>Cloudflare Durable Object の中で <a href="https://unkernel.dev">unkernel</a>
(Linux カーネルを WebAssembly 化したもの) が動いています。</p>
<form id="f">
  <input id="cmd" size="60" value="uname -a" autocomplete="off">
  <button>実行</button>
</form>
<pre id="out" style="background:#111;color:#0f0;padding:1em;white-space:pre-wrap;min-height:8em"></pre>
<script>
const out = document.getElementById("out");
document.getElementById("f").addEventListener("submit", async (e) => {
  e.preventDefault();
  const cmd = document.getElementById("cmd").value;
  out.textContent = "$ " + cmd + "\\n(実行中…)";
  const res = await fetch("/exec", { method: "POST", headers: {"content-type":"application/json"}, body: JSON.stringify({cmd}) });
  const data = await res.json();
  out.textContent = "$ " + cmd + "\\n" + (data.stdout || "") + (data.stderr || "") + "\\n[exit " + data.exitCode + ", " + data.elapsedMs + " ms]";
});
</script>
</body>
</html>`;

export class LinuxBox extends DurableObject<Env> {
  private vmPromise: Promise<any> | null = null;
  private bootedAt = 0;

  private boot(): Promise<any> {
    if (!this.vmPromise) {
      this.vmPromise = (async () => {
        const vm = await createKernel({
          kernel: kernelModule,
          memoryMiB: 128,
          jit: false,
        });
        this.bootedAt = Date.now();
        return vm;
      })();
    }
    return this.vmPromise;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "POST" && url.pathname === "/exec") {
      const { cmd } = (await request.json()) as { cmd?: string };
      if (!cmd || typeof cmd !== "string" || cmd.length > 500) {
        return Response.json({ error: "cmd is required (<=500 chars)" }, { status: 400 });
      }
      const t0 = Date.now();
      try {
        const vm = await this.boot();
        const r = await vm.exec("sh", ["-c", cmd]);
        return Response.json({
          stdout: r.stdout,
          stderr: r.stderr,
          exitCode: r.exitCode,
          elapsedMs: Date.now() - t0,
          bootedAt: this.bootedAt,
        });
      } catch (e: any) {
        this.vmPromise = null;
        return Response.json({ error: String(e?.message ?? e), elapsedMs: Date.now() - t0 }, { status: 500 });
      }
    }
    return new Response(PAGE, { headers: { "content-type": "text/html; charset=utf-8" } });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const stub = env.LINUX_BOX.get(env.LINUX_BOX.idFromName("main"));
    return stub.fetch(request);
  },
};
