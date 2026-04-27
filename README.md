# AI Blockchain Demo

Day 7 demo: a minimal safe transfer draft assistant for SepoliaETH.

## Goal

The app demonstrates a safe transaction flow:

```txt
Natural language input
-> AI transfer draft
-> safety validation
-> user risk approval
-> MetaMask connection
-> Sepolia network check
-> explicit send button click
-> MetaMask signature confirmation
-> tx hash display
```

## Safety Boundary

The AI route and app only create a draft. They do not sign or send automatically.

Sensitive actions are guarded by these rules:

- Page load does not open MetaMask.
- Draft generation does not open MetaMask.
- Wallet connection does not send a transaction.
- A new draft resets prior risk approval and transaction state.
- Sending is disabled unless the draft is valid, risk is approved, MetaMask is connected, and the wallet is on Sepolia.
- `sendTransaction` is only called inside the explicit send button handler.
- MetaMask still performs the final user confirmation.

## OpenAI-Compatible API

Draft generation uses a server route that calls an OpenAI-compatible
`/chat/completions` endpoint.

Create `.env.local`:

```txt
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=your_model_here
OPENAI_BASE_URL=https://api.openai.com/v1
```

`OPENAI_BASE_URL` can point to OpenAI or another provider that supports the
OpenAI chat completions protocol.

The AI generates the draft fields. The server does not invent missing
`action`, `chain`, `asset`, `amount`, or `to` values; unclear fields stay empty
and are blocked by safety validation.

The server only forces these safety fields after the AI response:

```json
{
  "executionMode": "draft_only",
  "requiresApproval": true
}
```

## Run

```powershell
npm install
npm run dev
```

Open:

```txt
http://localhost:3000
```

## Demo Input

```txt
send 0.001 SepoliaETH to 0x000000000000000000000000000000000000dEaD
```

Expected draft:

```json
{
  "action": "transfer",
  "chain": "sepolia",
  "asset": "SepoliaETH",
  "amount": "0.001",
  "to": "0x000000000000000000000000000000000000dEaD",
  "executionMode": "draft_only",
  "requiresApproval": true
}
```

## Checks

```powershell
npm run typecheck
npm run build
```

In this Codex environment, `next build` may compile successfully and then fail with `spawn EPERM` because the environment blocks a Next.js worker process. If it runs normally in your local terminal, no project fix is needed.
