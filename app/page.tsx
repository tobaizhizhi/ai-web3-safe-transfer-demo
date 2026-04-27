"use client";

import { useEffect, useState, type ReactNode } from "react";
import { parseEther } from "viem";
import {
  useConnect,
  useConnection,
  useConnectors,
  useDisconnect,
  useSendTransaction,
} from "wagmi";
import { sepolia } from "wagmi/chains";
import type { TransferDraft } from "@/lib/draft";
import { validateDraft, type DraftValidation } from "@/lib/safety";

export default function HomePage() {
  const [userInput, setUserInput] = useState("");
  const [draft, setDraft] = useState<TransferDraft | null>(null);
  const [validation, setValidation] = useState<DraftValidation | null>(null);
  const [approved, setApproved] = useState(false);
  const [txHash, setTxHash] = useState<`0x${string}` | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [isDraftPending, setIsDraftPending] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);

  const { address, chainId, isConnected } = useConnection();
  const connectors = useConnectors();
  const {
    mutate: connect,
    error: connectError,
    isPending: isConnectPending,
  } = useConnect();
  const { mutate: disconnect } = useDisconnect();
  const { mutateAsync: sendTransaction, isPending: isSendPending } =
    useSendTransaction();

  const injectedConnector = connectors[0];
  const walletConnected = isMounted && isConnected;
  const walletOnSepolia = isMounted && chainId === sepolia.id;
  const canSend =
    isMounted &&
    Boolean(draft) &&
    validation?.ok === true &&
    approved &&
    walletConnected &&
    walletOnSepolia;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  async function handleGenerateDraft() {
    setIsDraftPending(true);
    setDraftError(null);
    setDraft(null);
    setValidation(null);
    setApproved(false);
    setTxHash(null);
    setSendError(null);

    try {
      const response = await fetch("/api/draft", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ input: userInput }),
      });
      const result = (await response.json()) as
        | { ok: true; draft: TransferDraft; source: "ai" }
        | { ok: false; error: string };

      if (!response.ok || !result.ok) {
        throw new Error(result.ok ? "Draft request failed" : result.error);
      }

      setDraft(result.draft);
      setValidation(validateDraft(result.draft));
    } catch (error) {
      setDraftError(
        error instanceof Error ? error.message : "Failed to generate draft",
      );
    } finally {
      setIsDraftPending(false);
    }
  }

  async function handleSendTransaction() {
    if (!draft || !canSend) return;

    setTxHash(null);
    setSendError(null);

    try {
      const hash = await sendTransaction({
        to: draft.to as `0x${string}`,
        value: parseEther(draft.amount),
      });
      setTxHash(hash);
    } catch (error) {
      setSendError(getTransactionErrorMessage(error));
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f7fb] px-5 py-8 text-slate-950">
      <section className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-600">
              Day 7 Demo
            </p>
            <h1 className="mt-3 text-4xl font-bold leading-tight tracking-normal text-slate-950">
              Safe Transfer Draft Assistant
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
              AI creates a transaction draft. Code validates it. The user and
              MetaMask remain the final execution boundary.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-white p-2 text-center shadow-sm">
            <StepBadge label="Draft" active={Boolean(draft)} />
            <StepBadge label="Approve" active={approved} />
            <StepBadge label="Wallet" active={walletConnected} />
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(380px,0.95fr)]">
          <div className="space-y-6">
            <Panel
              title="Request"
              eyebrow="AI Draft"
              description="Describe the transfer. The server calls an OpenAI-compatible chat completions endpoint and returns a draft only."
            >
              <textarea
                id="transfer-prompt"
                value={userInput}
                onChange={(event) => setUserInput(event.target.value)}
                placeholder="Example: send 0.001 SepoliaETH to 0x000000000000000000000000000000000000dEaD"
                className="min-h-40 w-full resize-y rounded-lg border border-slate-300 bg-white px-4 py-3 text-base leading-7 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleGenerateDraft}
                  disabled={!userInput.trim() || isDraftPending}
                  className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                >
                  {isDraftPending ? "Generating..." : "Generate AI draft"}
                </button>
                <span className="text-sm text-slate-500">
                  No wallet call happens in this step.
                </span>
              </div>

              {draftError ? <Alert tone="danger">{draftError}</Alert> : null}
            </Panel>

            <Panel
              title="Human Approval"
              eyebrow="Risk Gate"
              description="Approval is separate from validation. A new draft resets this checkbox."
            >
              {validation?.ok ? (
                <label className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <input
                    type="checkbox"
                    checked={approved}
                    onChange={(event) => setApproved(event.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm leading-6 text-slate-700">
                    I confirmed the recipient, amount, Sepolia network, and the
                    irreversible nature of a signed transaction.
                  </span>
                </label>
              ) : (
                <EmptyState>
                  Generate a valid draft before user approval is available.
                </EmptyState>
              )}
            </Panel>

            <Panel
              title="Wallet"
              eyebrow="MetaMask"
              description="Connecting a wallet never sends a transaction. It only reveals account and network state."
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <StatusPill
                    ok={walletConnected}
                    label={walletConnected ? "Connected" : "Not connected"}
                  />
                </div>

                {!isMounted ? (
                  <button
                    type="button"
                    disabled
                    className="rounded-lg bg-slate-300 px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    Loading wallet...
                  </button>
                ) : walletConnected ? (
                  <button
                    type="button"
                    onClick={() => disconnect()}
                    className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Disconnect
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (injectedConnector)
                        connect({ connector: injectedConnector });
                    }}
                    disabled={!injectedConnector || isConnectPending}
                    className="rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                  >
                    {isConnectPending ? "Connecting..." : "Connect MetaMask"}
                  </button>
                )}
              </div>

              <div className="mt-5 grid gap-3">
                <InfoRow label="address" value={isMounted ? (address ?? "Not connected") : "Loading"} />
                <InfoRow label="chainId" value={walletConnected ? String(chainId) : "Not connected"} />
                <InfoRow label="required chain" value={`${sepolia.name} (${sepolia.id})`} />
              </div>

              {walletConnected && !walletOnSepolia ? (
                <Alert tone="warning">
                  The connected wallet is not on Sepolia. Sending stays disabled.
                </Alert>
              ) : null}

              {connectError ? (
                <Alert tone="danger">{connectError.message}</Alert>
              ) : null}
            </Panel>
          </div>

          <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
            <Panel title="Transfer Draft" eyebrow="AI Output">
              {draft ? (
                <div className="grid gap-3">
                  {Object.entries(draft).map(([key, value]) => (
                    <InfoRow
                      key={key}
                      label={key}
                      value={typeof value === "boolean" ? String(value) : value}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState>AI draft output will appear here.</EmptyState>
              )}
            </Panel>

            <Panel title="Safety Check" eyebrow="Validation">
              {validation ? (
                <div>
                  <StatusPill
                    ok={validation.ok}
                    label={validation.ok ? "OK" : "Blocked"}
                  />

                  {validation.errors.length > 0 ? (
                    <MessageList
                      title="Errors"
                      tone="danger"
                      items={validation.errors}
                    />
                  ) : null}

                  {validation.warnings.length > 0 ? (
                    <MessageList
                      title="Warnings"
                      tone="warning"
                      items={validation.warnings}
                    />
                  ) : null}
                </div>
              ) : (
                <EmptyState>Validation runs after draft generation.</EmptyState>
              )}
            </Panel>

            <Panel
              title="Send Transaction"
              eyebrow="Execution Boundary"
              description="MetaMask opens only after this explicit button click."
            >
              <button
                type="button"
                onClick={handleSendTransaction}
                disabled={!canSend || isSendPending}
                className="w-full rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
              >
                {isSendPending ? "Waiting for MetaMask..." : "Confirm and open MetaMask"}
              </button>

              <div className="mt-5 grid gap-2">
                <CheckRow label="Draft exists" ok={Boolean(draft)} />
                <CheckRow label="Validation passed" ok={validation?.ok === true} />
                <CheckRow label="Risk approved" ok={approved} />
                <CheckRow label="Wallet connected" ok={walletConnected} />
                <CheckRow label="Wallet on Sepolia" ok={walletOnSepolia} />
              </div>

              {txHash ? (
                <Alert tone="success">
                  <span className="font-semibold">Transaction submitted</span>
                  <span className="mt-1 block break-words">tx hash: {txHash}</span>
                  <a
                    href={`${sepolia.blockExplorers.default.url}/tx/${txHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-block font-semibold underline underline-offset-4"
                  >
                    View on Sepolia Etherscan
                  </a>
                </Alert>
              ) : null}

              {sendError ? <Alert tone="danger">{sendError}</Alert> : null}
            </Panel>
          </aside>
        </div>
      </section>
    </main>
  );
}

function Panel({
  title,
  eyebrow,
  description,
  children,
}: {
  title: string;
  eyebrow?: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="mt-1 text-lg font-bold text-slate-950">{title}</h2>
        {description ? (
          <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid gap-1 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-[140px_1fr]">
      <dt className="font-semibold text-slate-500">{label}</dt>
      <dd className="break-words font-medium text-slate-800">{value || "-"}</dd>
    </div>
  );
}

function CheckRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      <span
        className={
          ok
            ? "font-semibold text-emerald-700"
            : "font-semibold text-slate-400"
        }
      >
        {String(ok)}
      </span>
    </div>
  );
}

function StatusPill({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={
        ok
          ? "inline-flex rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700"
          : "inline-flex rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-500"
      }
    >
      {label}
    </span>
  );
}

function MessageList({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "danger" | "warning";
}) {
  const textClass = tone === "danger" ? "text-red-700" : "text-amber-700";

  return (
    <div className="mt-4">
      <h3 className={`text-sm font-semibold ${textClass}`}>{title}</h3>
      <ul className={`mt-2 list-disc space-y-1 pl-5 text-sm leading-6 ${textClass}`}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function Alert({
  tone,
  children,
}: {
  tone: "danger" | "warning" | "success";
  children: ReactNode;
}) {
  const className =
    tone === "danger"
      ? "border-red-200 bg-red-50 text-red-700"
      : tone === "warning"
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-emerald-200 bg-emerald-50 text-emerald-700";

  return (
    <div className={`mt-4 rounded-lg border p-3 text-sm leading-6 ${className}`}>
      {children}
    </div>
  );
}

function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-sm leading-6 text-slate-500">
      {children}
    </div>
  );
}

function StepBadge({ label, active }: { label: string; active: boolean }) {
  return (
    <div
      className={
        active
          ? "rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white"
          : "rounded-md bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500"
      }
    >
      {label}
    </div>
  );
}

function getTransactionErrorMessage(error: unknown) {
  const message =
    error instanceof Error ? error.message : "Transaction request failed";
  const lowerMessage = message.toLowerCase();

  if (
    lowerMessage.includes("user rejected") ||
    lowerMessage.includes("user denied") ||
    lowerMessage.includes("rejected the request") ||
    lowerMessage.includes("4001")
  ) {
    return "User rejected the MetaMask signature request. No transaction was sent.";
  }

  if (
    lowerMessage.includes("insufficient funds") ||
    lowerMessage.includes("exceeds the balance")
  ) {
    return "Insufficient funds for the transfer amount or gas. Check your SepoliaETH balance.";
  }

  if (
    lowerMessage.includes("network") ||
    lowerMessage.includes("chain") ||
    lowerMessage.includes("switch")
  ) {
    return "Network error. Confirm MetaMask is connected to Sepolia and try again.";
  }

  return message;
}
