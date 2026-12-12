/// <reference types="@cloudflare/workers-types" />
import { DurableObject } from "cloudflare:workers";
import { createKernel } from "unkernel/web";
import kernelModule from "unkernel/unkernel.wasm";

export interface ExecResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  elapsedMs: number;
  bootedAt: number;
}

/**
 * Durable Object の中で unkernel（Linux カーネルを WebAssembly 化したもの）を
 * 起動し、コマンドを実行する。同じインスタンスが生きている間は同じ Linux
 * マシンを使い続ける（ディスクはメモリ上のみで、再起動で消える）。
 */
export class LinuxBox extends DurableObject {
  private vmPromise: Promise<any> | null = null;
  private bootedAt = 0;

  private boot(): Promise<any> {
    if (!this.vmPromise) {
      this.vmPromise = (async () => {
        const vm = await createKernel({
          kernel: kernelModule,
          memoryMiB: 128,
          // Workers では動的 Wasm コンパイルが許可されないため JIT は無効。
          jit: false,
        });
        this.bootedAt = Date.now();
        return vm;
      })();
    }
    return this.vmPromise;
  }

  async exec(cmd: string): Promise<ExecResult> {
    const t0 = Date.now();
    try {
      const vm = await this.boot();
      const r = await vm.exec("sh", ["-c", cmd]);
      return {
        stdout: r.stdout,
        stderr: r.stderr,
        exitCode: r.exitCode,
        elapsedMs: Date.now() - t0,
        bootedAt: this.bootedAt,
      };
    } catch (e) {
      this.vmPromise = null;
      throw e;
    }
  }
}
