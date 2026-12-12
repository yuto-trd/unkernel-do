import { durableObject } from "@stayingupwind/sdk";
import type { LinuxBox } from "../../../src/objects/linux-box";

export async function POST(request: Request) {
  const { cmd } = (await request.json().catch(() => ({}))) as {
    cmd?: unknown;
  };
  if (typeof cmd !== "string" || cmd.length === 0 || cmd.length > 500) {
    return Response.json(
      { error: "cmd is required (<=500 chars)" },
      { status: 400 },
    );
  }

  const boxes = durableObject<LinuxBox>("LINUX_BOX");
  if (boxes === undefined) {
    return Response.json({ error: "Binding unavailable" }, { status: 503 });
  }

  try {
    const result = await boxes.getByName("main").exec(cmd);
    return Response.json(result);
  } catch (e) {
    return Response.json(
      { error: String(e instanceof Error ? e.message : e) },
      { status: 500 },
    );
  }
}
