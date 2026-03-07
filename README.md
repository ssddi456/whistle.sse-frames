# whistle.sse-frames

A Whistle plugin that parses **Server-Sent Events** (`Content-Type: text/event-stream`) into **Frames** so you can inspect each SSE event in Whistle's **Inspectors / Frames** view.

## Install

```bash
npm i -g whistle whistle.sse-frames
```

## Enable plugin

In Whistle web UI -> Plugins, enable `sse-frames`.

## What it does

- Detects SSE responses (`text/event-stream`)
- Enables frames mode (custom parser)
- Splits the stream by SSE event boundary (blank line)
- Pushes each event as a text frame

## SSE test server

This repository includes a local SSE server for plugin testing.

### Start server

```bash
npm run test:sse-server
```

Default address: `http://127.0.0.1:19090`

### Test endpoints

- `GET /sse` basic periodic events
- `GET /sse/multiline` multiline `data:` events + `retry`
- `GET /sse/raw` fragmented raw chunks to test parser robustness
- `GET /health` health check

### Quick check

```bash
curl -N http://127.0.0.1:19090/sse
```

On Windows PowerShell, use:

```powershell
curl.exe -N http://127.0.0.1:19090/sse
```

