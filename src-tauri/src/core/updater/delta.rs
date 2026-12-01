use super::DownloadEvent;
use crate::utils::dirs;
use anyhow::{Context as _, Result, ensure};
use clash_verge_logging::{Type, logging};
use serde::{Deserialize, Serialize};
use sha2::{Digest as _, Sha256};
use std::{path::PathBuf, time::Duration};
use tauri_plugin_updater::Update;

const MAX_ARCHIVE: usize = 512 * 1024 * 1024;

#[derive(Deserialize, Serialize)]
struct Baseline {
    version: String,
}

#[derive(Deserialize)]
struct Delta {
    from_version: String,
    base_sha256: String,
    patch_sha256: String,
    sha256: String,
    size: usize,
    patch_size: usize,
    url: String,
}

fn baseline_dir() -> Result<PathBuf> {
    Ok(dirs::app_home_dir()?.join("update_baseline"))
}

pub(super) fn save_baseline(bytes: &[u8], version: &str) -> Result<()> {
    let dir = baseline_dir()?;
    std::fs::create_dir_all(&dir)?;
    std::fs::write(dir.join("archive.tmp"), bytes)?;
    std::fs::rename(dir.join("archive.tmp"), dir.join("archive.bin"))?;
    std::fs::write(
        dir.join("version.json"),
        serde_json::to_vec(&Baseline {
            version: version.into(),
        })?,
    )?;
    Ok(())
}

fn hash(bytes: &[u8]) -> String {
    Sha256::digest(bytes).iter().map(|byte| format!("{byte:02x}")).collect()
}

fn reconstruct(base: &[u8], patch: &[u8], delta: &Delta) -> Result<Vec<u8>> {
    ensure!(
        delta.size <= MAX_ARCHIVE && delta.patch_size < delta.size,
        "invalid delta size"
    );
    ensure!(hash(base) == delta.base_sha256, "baseline hash mismatch");
    ensure!(
        patch.len() == delta.patch_size && hash(patch) == delta.patch_sha256,
        "patch hash mismatch"
    );
    let mut decoder = zstd::bulk::Decompressor::with_dictionary(base)?;
    decoder.set_parameter(zstd::zstd_safe::DParameter::WindowLogMax(29))?;
    let bytes = decoder.decompress(patch, delta.size)?;
    ensure!(
        bytes.len() == delta.size && hash(&bytes) == delta.sha256,
        "reconstructed archive mismatch"
    );
    Ok(bytes)
}

pub(super) async fn download(update: &Update, on_event: &impl Fn(DownloadEvent)) -> Result<Option<Vec<u8>>> {
    // Match the exact full-download entry, including the installer suffix when present.
    let delta = update
        .raw_json
        .get("platforms")
        .and_then(|p| p.as_object())
        .and_then(|platforms| {
            platforms
                .values()
                .find(|p| p.get("url").and_then(|v| v.as_str()) == Some(update.download_url.as_str()))
        })
        .and_then(|p| p.get("delta"));
    let Some(delta) = delta else { return Ok(None) };
    let delta: Delta = serde_json::from_value(delta.clone())?;
    if delta.from_version != update.current_version {
        return Ok(None);
    }
    ensure!(
        delta.size <= MAX_ARCHIVE && delta.patch_size < delta.size,
        "invalid delta size"
    );
    let dir = baseline_dir()?;
    let baseline: Baseline = serde_json::from_slice(&std::fs::read(dir.join("version.json"))?)?;
    ensure!(baseline.version == update.current_version, "baseline version mismatch");
    let path = dir.join("archive.bin");
    ensure!(path.metadata()?.len() <= MAX_ARCHIVE as u64, "oversized baseline");
    let base = std::fs::read(path)?;
    ensure!(hash(&base) == delta.base_sha256, "baseline hash mismatch");
    let url: tauri::Url = delta.url.parse()?;
    ensure!(url.scheme() == "https", "delta URL must use HTTPS");
    let mut client = reqwest::Client::builder()
        .timeout(Duration::from_secs(300))
        .https_only(true);
    if let Some(proxy) = &update.proxy {
        client = client.proxy(reqwest::Proxy::all(proxy.as_str())?);
    }
    let mut response = client
        .build()?
        .get(url)
        .headers(update.headers.clone())
        .send()
        .await?
        .error_for_status()?;
    if let Some(length) = response.content_length() {
        ensure!(length <= delta.patch_size as u64, "oversized delta response");
    }
    on_event(DownloadEvent::Started {
        content_length: Some(delta.patch_size as u64),
    });
    let mut patch = Vec::new();
    while let Some(chunk) = response.chunk().await? {
        ensure!(
            patch.len() + chunk.len() <= delta.patch_size,
            "oversized delta response"
        );
        patch.extend_from_slice(&chunk);
        on_event(DownloadEvent::Progress {
            chunk_length: chunk.len(),
        });
    }
    let bytes = tokio::task::spawn_blocking(move || reconstruct(&base, &patch, &delta))
        .await?
        .context("delta reconstruction failed")?;
    // The caller still verifies the release's Ed25519 signature before using these bytes.
    on_event(DownloadEvent::Finished);
    logging!(
        info,
        Type::System,
        "Delta reconstructed signed installer for v{}",
        update.version
    );
    Ok(Some(bytes))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reconstructs_exact_bytes_and_rejects_corruption() {
        let base = b"TunnelMaster signed application baseline ".repeat(1024);
        let mut next = base.clone();
        next.extend_from_slice(b"updated application");
        // Produced by the release publisher's `zstd --patch-from`, not the Rust encoder.
        let patch = vec![
            40, 181, 47, 253, 100, 19, 163, 133, 0, 0, 40, 117, 112, 100, 97, 116, 2, 0, 73, 144, 181, 127, 84, 78, 23,
            65, 115, 134, 188, 250,
        ];
        let delta = Delta {
            from_version: "2.6.0".into(),
            base_sha256: hash(&base),
            patch_sha256: hash(&patch),
            sha256: hash(&next),
            size: next.len(),
            patch_size: patch.len(),
            url: "https://example.com/delta".into(),
        };
        assert_eq!(reconstruct(&base, &patch, &delta).unwrap(), next);
        assert!(reconstruct(b"wrong base", &patch, &delta).is_err());
        let mut corrupt = patch.clone();
        corrupt[0] ^= 1;
        assert!(reconstruct(&base, &corrupt, &delta).is_err());
        let oversized = Delta {
            size: MAX_ARCHIVE + 1,
            ..delta
        };
        assert!(reconstruct(&base, &patch, &oversized).is_err());
    }
}
