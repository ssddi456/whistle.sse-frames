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

