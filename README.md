# ConnectX

Drop a piece into a column and connect a line before your opponent does. Play on the same screen, practice against a bot, or run the separate multiplayer service.

[![CI](https://img.shields.io/github/actions/workflow/status/supermarsx/connectx/ci.yml?style=flat-square&label=CI)](https://github.com/supermarsx/connectx/actions/workflows/ci.yml) [![License](https://img.shields.io/badge/license-MIT-bca9ff?style=flat-square)](license.md)

**[Player guide](https://supermarsx.github.io/connectx/)** · **[Web releases](https://github.com/supermarsx/connectx/releases)** · **[Game specification](spec.md)**

![A local Classic match in ConnectX](docs/assets/classic.png)

## Play locally

With Node.js 24 and npm installed, run these from the repository root:

```sh
npm ci
npm run dev
```

Open the local address Vite prints. Choose **Play Local → Start Game** for a classic two-player match. For solo play, change the second player from **Human** to **Bot** in the lobby.

## Make the board yours

Adjust the board size, connection length and round rules in the lobby. Settings includes high contrast, patterned pieces, reduced motion and text size. Online play requires a running server; the static web client does not host matchmaking.

## Development

The [guide](docs/index.html) covers play, hosting and the release contents. The [game spec](spec.md) and [visual spec](spec-visual-design.md) describe design goals, not a platform certification. Licensed under [MIT](license.md).
