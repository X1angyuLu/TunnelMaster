# Automatic updates

TunnelMaster uses its own version sequence starting at 1.0.0. Legacy 2.x builds predate this reset. The 1.0.0 baseline is installed once manually; version checks continue to reject downgrades. The publisher explicitly marks each new release as latest, so the update feed follows this sequence rather than the legacy numbers.

TunnelMaster checks its own GitHub Releases at launch and every six hours. It downloads updates in the background and verifies their Ed25519 signature and signed version. By default it installs a downloaded update on the next launch, before starting the core. It never forces an application restart during a VPN session. Settings → Miscellaneous provides separate switches for checking and automatic installation; turning off automatic installation keeps the launch-time confirmation and manual update button.

On macOS the startup installer replaces the GUI bundle and restarts it without asking the helper to stop its running service core. Application data, profiles and traffic history stay outside the bundle. Startup of the updated app still follows the normal core/service compatibility checks; this is not a promise of uninterrupted networking across a core or helper upgrade.

When a release has a matching delta, the updater uses the previous installer archive as a Zstandard dictionary. It checks the base version and SHA-256, bounds the download and reconstructed size, then verifies the reconstructed full installer's release signature. Any missing baseline, reconstruction or signature failure falls back to the signed full download. Only the immediately previous, lower-version release receives a delta. Skipped versions use the full installer. The installed archive is retained locally as the next baseline (one archive, up to 512 MiB).

## Publishing from main

GitHub Actions stays disabled. Updating source on main does not publish a binary: run the local publisher after testing and pushing main:

```sh
pnpm release:github --publish
```

Requires macOS, the Rust/Node build dependencies, authenticated `gh`, `zstd`, and the private signing key at `~/.config/TunnelMaster/signing/updater.key` (or `TAURI_SIGNING_PRIVATE_KEY_PATH`). Keep this key private and backed up; the public key is pinned in `src-tauri/tauri.conf.json`. Key loss requires a separately installed bootstrap app; do not rotate it casually. The key is never committed or uploaded to GitHub.

The publisher normalizes the `.app.tar.gz` into one gzip member with independent deflate sections per tar header/file, then signs it. This keeps unchanged files identical in the compressed stream so deltas can save bandwidth even when earlier files or timestamps change. It downloads the previous stable archive when available, generates and round-trip checks a patch, and includes it only when at least 20% smaller. It uploads the full installer, signature, optional patch and `latest.json` to a draft release, then publishes it atomically. Existing releases cannot be overwritten. `--artifact <archive>` reuses a built installer; `--previous-archive <archive> --previous-version <version>` supplies an offline baseline. `--notes <file>` supplies release notes. Without `--publish`, it prepares local artifacts only.

The first configured release must be installed once manually, because older TunnelMaster builds had neither an update endpoint nor a public key. macOS Apple Silicon is the initial published target; the manifest advertises only architectures actually built. Incremental savings depend on the change and are not guaranteed. This is an updater signature, not Apple notarization.
