# Kiyori

Kiyori is a small Discord bot for anime roleplay GIFs. Most of her old features now live in [Shiori](https://github.com/newtox/shiori), and `/about` points servers there.

## Features

- `/roleplay action user`: hug, pat, cuddle, kiss or slap someone with an anime GIF from [nekos.best](https://nekos.best). The footer shows which anime the GIF is from.
- `/about`: what happened to Kiyori, with a button to invite Shiori.

Both commands follow the user's Discord language: English, German, French, Spanish, Russian and Japanese.

## Running it

Kiyori runs as a Docker image that GitHub Actions builds on every push to `main`: `ghcr.io/newtox/kiyori:latest`.

```
cp .env.example .env
docker compose up -d
```

`.env`:

| Variable | Description |
| --- | --- |
| `TOKEN` | Bot token from the Discord Developer Portal |
| `SHIORI_URL` | Link behind the invite button, defaults to Shiori's Top.gg page |
| `LOG_CHANNEL` | Channel that gets a message for every command and every server Kiyori joins or leaves, empty to turn it off |

The commands are registered globally whenever the bot starts.

## Development

Needs Node.js 22 or newer.

```
npm install
npm run build
TOKEN=... npm start
```

`npm run export-guilds` logs in once and prints every server as CSV (join date, member count, ID, name) plus the joins per month, then exits.

## Contributing

Bug reports and ideas are welcome as issues. If you want to change something yourself:

1. Fork the repository
2. Create a branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'Add your feature'`
4. Push the branch: `git push origin feature/your-feature`
5. Open a pull request

How to run it locally is described under [Development](#development). For bigger changes, please open an issue first so we can talk about it.

## License

This project is licensed under the **Creative Commons Attribution-NonCommercial-ShareAlike (CC BY-NC-SA)** License.

- **License**: [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)

By contributing, you agree that your contributions will be licensed under the same license.

## Contact

Have questions or found a bug?
- Open an issue on GitHub
- Or reach out to me at [justin.lys26@gmail.com](mailto:justin.lys26@gmail.com)
