# AI Web3 Transaction Draft Demo

A small Next.js demo built around one rule:

> AI can help draft a transaction, but it should not be allowed to sign or send it.

The app takes a natural language request, asks an OpenAI-compatible model to turn it into a transfer draft, validates the result, and only then lets the user open MetaMask manually.

## What it does

Flow:

```txt
User prompt
-> AI-generated transfer draft
-> safety checks
-> user risk confirmation
-> MetaMask connection
-> Sepolia network check
-> explicit send button
-> MetaMask confirmation
-> tx hash
```

The important part is the boundary: AI returns structured data, not execution.

## Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- wagmi
- viem
- TanStack Query
- MetaMask
- Sepolia
- OpenAI-compatible Chat Completions API

## AI draft generation

The draft API lives here:

```txt
app/api/draft/route.ts
```

The model extracts:

```txt
action
chain
asset
amount
to
```

The server does not fill in missing transaction details. If the prompt is unclear, the field stays empty and the safety layer blocks the draft.

The server does force two safety fields:

```json
{
  "executionMode": "draft_only",
  "requiresApproval": true
}
```

## Safety rules

This demo is intentionally conservative:

- Loading the page does not open MetaMask.
- Generating a draft does not open MetaMask.
- Connecting a wallet does not send anything.
- Creating a new draft clears the previous approval and transaction state.
- The send button stays disabled until the draft is valid, the user confirms risk, MetaMask is connected, and the wallet is on Sepolia.
- `sendTransaction` is only called from the explicit send button handler.
- MetaMask still asks the user for final confirmation.

## Run locally

Create `.env.local`:

```txt
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=your_model_here
OPENAI_BASE_URL=https://api.openai.com/v1
```

```powershell
npm install
npm run dev
```

Then open:

```txt
http://localhost:3000
```

Try this prompt:

```txt
send 0.001 SepoliaETH to 0x000000000000000000000000000000000000dEaD
```

## Useful commands

```powershell
npm run typecheck
npm run build
```

If `next build` works locally, the app is ready to deploy.
