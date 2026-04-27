export type TransferDraft = {
  action: string;
  chain: string;
  asset: string;
  amount: string;
  to: `0x${string}` | "";
  executionMode: string;
  requiresApproval: boolean;
};

export function normalizeTransferDraft(value: unknown): TransferDraft {
  const record = isRecord(value) ? value : {};
  const to = getString(record.to);

  return {
    action: getString(record.action),
    chain: getString(record.chain),
    asset: getString(record.asset),
    amount: getString(record.amount),
    to: to.startsWith("0x") ? (to as `0x${string}`) : "",
    executionMode: "draft_only",
    requiresApproval: true,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getString(value: unknown) {
  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number") {
    return String(value);
  }

  return "";
}
