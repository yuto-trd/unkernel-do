import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "unkernel in a Durable Object",
  description:
    "Cloudflare Durable Object の中で unkernel（Linux カーネルを WebAssembly 化したもの）が動くデモ",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body
        style={{
          fontFamily: "monospace",
          maxWidth: 720,
          margin: "2em auto",
          padding: "0 1em",
        }}
      >
        {children}
      </body>
    </html>
  );
}
