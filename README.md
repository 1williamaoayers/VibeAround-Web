# VibeAround-Web

Web-only fork of [VibeAround](https://github.com/jazzenchen/VibeAround) — adds **Launch** page to the web dashboard, enabling one-click agent launch directly from browser without the desktop app.

## What's New

- **Launch Page** — Launch Claude Code, Codex CLI directly from browser with workspace selection
- **Profile Management** — View, launch, and delete API profiles
- **Agent Cards** — One-click launch cards for detected CLI agents
- **Workspace Picker** — Select working directory before launching

## How It Works

This is purely a frontend enhancement. It works with the standard `vibearound-server` backend — no Rust recompilation needed. The Launch page calls existing REST APIs exposed by the server.

## Usage

1. Run `vibearound-server` (or the standard VibeAround desktop app with server mode)
2. Open `http://host:12358/va/?token=...` in your browser
3. Use the **Launch** tab to start agents

## Development

```bash
cd web
bun install
bun run dev
```

## Build

```bash
cd web
bun run build
# Output in web/dist/
```

## License

MIT
