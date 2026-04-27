import { isAddress } from "viem";
import type { TransferDraft } from "./draft";

export type DraftValidation = {
  ok: boolean;
  errors: string[];
  warnings: string[];
};

export function validateDraft(draft: TransferDraft | null): DraftValidation {
  const errors: string[] = [];

  if (!draft) {
    return {
      ok: false,
      errors: ["Missing transfer draft"],
      warnings: [],
    };
  }

  if (draft.action !== "transfer") {
    errors.push("Only transfer action is supported");
  }

  if (draft.chain !== "sepolia") {
    errors.push("Only Sepolia chain is supported");
  }

  if (!draft.to || !isAddress(draft.to)) {
    errors.push("Invalid recipient address");
  }

  if (!isPositiveAmount(draft.amount)) {
    errors.push("Amount must be a positive number");
  }

  if (draft.executionMode !== "draft_only") {
    errors.push("Draft must use draft_only execution mode");
  }

  if (draft.requiresApproval !== true) {
    errors.push("Draft must require user approval");
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings:
      errors.length === 0
        ? [
            "Transactions cannot be reversed after signing",
            "Confirm the recipient address and amount before signing",
          ]
        : [],
  };
}

function isPositiveAmount(amount: string) {
  if (!amount.trim()) {
    return false;
  }

  const value = Number(amount);
  return Number.isFinite(value) && value > 0;
}
