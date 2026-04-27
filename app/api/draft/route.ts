import { NextResponse } from "next/server";
import { normalizeTransferDraft, type TransferDraft } from "@/lib/draft";

type DraftResponse =
  | {
      ok: true;
      draft: TransferDraft;
      source: "ai";
    }
  | {
      ok: false;
      error: string;
    };

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
  };
};

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const input = typeof body?.input === "string" ? body.input.trim() : "";

  if (!input) {
    return json<DraftResponse>(
      { ok: false, error: "Missing input" },
      { status: 400 },
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  const baseUrl = normalizeBaseUrl(
    process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1",
  );

  if (!apiKey || !model) {
    return json<DraftResponse>(
      {
        ok: false,
        error:
          "Missing OPENAI_API_KEY or OPENAI_MODEL. Configure them in .env.local.",
      },
      { status: 500 },
    );
  }

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: [
            "You extract a Web3 transaction draft from the user's natural language request.",
            "Return JSON only.",
            "Do not invent missing values.",
            "If a field is missing or unclear, use an empty string for that field.",
            "Infer action, chain, asset, amount, and to from the user input.",
            "For action, use values like transfer, swap, approve, or an empty string if unclear.",
            "For chain, use normalized lowercase names like sepolia, ethereum, polygon, or an empty string if unclear.",
            "For asset, preserve the requested asset symbol or name, such as SepoliaETH, ETH, USDC, or an empty string if unclear.",
            "For amount, return only the numeric amount as a string, with no token symbol.",
            "For to, return only an EVM 0x address if one is present, otherwise an empty string.",
            "Never say that a transaction was sent, signed, or approved.",
            "Never include private keys or wallet actions.",
            "Required JSON keys: action, chain, asset, amount, to, executionMode, requiresApproval.",
            "Set executionMode to draft_only.",
            "Set requiresApproval to true.",
          ].join(" "),
        },
        {
          role: "user",
          content: input,
        },
      ],
    }),
  });

  const data = (await response.json().catch(() => null)) as
    | ChatCompletionResponse
    | null;

  if (!response.ok) {
    return json<DraftResponse>(
      {
        ok: false,
        error:
          data?.error?.message ??
          `OpenAI-compatible API request failed with ${response.status}`,
      },
      { status: 502 },
    );
  }

  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    return json<DraftResponse>(
      { ok: false, error: "AI response did not include draft content" },
      { status: 502 },
    );
  }

  const parsed = parseJsonObject(content);
  if (!parsed) {
    return json<DraftResponse>(
      { ok: false, error: "AI response was not valid JSON" },
      { status: 502 },
    );
  }

  return json<DraftResponse>({
    ok: true,
    draft: normalizeTransferDraft(parsed),
    source: "ai",
  });
}

function normalizeBaseUrl(baseUrl: string) {
  return baseUrl.replace(/\/+$/, "");
}

function parseJsonObject(content: string): unknown | null {
  try {
    return JSON.parse(content);
  } catch {
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) return null;

    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

function json<T>(body: T, init?: ResponseInit) {
  return NextResponse.json(body, init);
}
