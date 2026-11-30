use crate::{
    config::{Config, IVerge, MixedPort},
    core::{CoreManager, handle::Handle},
    utils::server,
};
use anyhow::{Result, ensure};
use clash_verge_service_ipc::{
    MacosProxyConfig,
    proxy_ownership::{auto_discovery_enabled, owns_snapshot},
};
use parking_lot::Mutex;

static LAST_PROXY: Mutex<Option<MacosProxyConfig>> = Mutex::new(None);

pub fn forget_proxy() {
    *LAST_PROXY.lock() = None;
}

pub async fn note_enabled_proxy(verge: &IVerge) -> Result<()> {
    *LAST_PROXY.lock() = Some(proxy_target(verge, MixedPort::desired().await)?);
    Ok(())
}

fn proxy_target(verge: &IVerge, port: u16) -> Result<MacosProxyConfig> {
    Ok(if verge.proxy_auto_config.unwrap_or_default() {
        MacosProxyConfig::Pac {
            url: format!("http://127.0.0.1:{}/commands/pac", server::embedded_server_port()?),
        }
    } else {
        MacosProxyConfig::Global {
            host: verge.proxy_host.as_deref().unwrap_or("127.0.0.1").to_owned(),
            port,
            bypass: String::new(),
        }
    })
}

async fn running_proxy_candidate() -> Option<MacosProxyConfig> {
    let manager = CoreManager::global();
    let generation = manager.current_core_readiness_generation()?;
    let config = Handle::mihomo().get_base_config().await.ok()?;
    if manager.current_core_readiness_generation() != Some(generation) {
        return None;
    }
    let verge = Config::verge().await.latest_arc();
    proxy_target(&verge, config.mixed_port).ok()
}

fn matching_owner(
    snapshot: &sysproxy::ProxySnapshot,
    discovery: bool,
    previous: Option<&MacosProxyConfig>,
    running: Option<&MacosProxyConfig>,
) -> Option<MacosProxyConfig> {
    if discovery {
        return None;
    }
    previous
        .into_iter()
        .chain(running)
        .find(|candidate| owns_snapshot(snapshot, candidate))
        .cloned()
}

pub async fn check_proxy(enable: bool) -> Result<bool> {
    // The OS proxy and service core can outlive the app's in-memory ownership record.
    let running = running_proxy_candidate().await;
    tokio::task::spawn_blocking(move || {
        let snapshot = match sysproxy::Sysproxy::snapshot() {
            Ok(snapshot) => snapshot,
            Err(sysproxy::Error::NoActiveNetworkService | sysproxy::Error::NetworkInterface) => return Ok(enable),
            Err(error) => return Err(error.into()),
        };
        let discovery = auto_discovery_enabled()?;
        let mut last = LAST_PROXY.lock();
        let owner = matching_owner(&snapshot, discovery, last.as_ref(), running.as_ref());
        let own = owner.is_some();
        *last = owner;
        drop(last);
        if !enable {
            return Ok(own);
        }
        ensure!(
            own || (!discovery && snapshot.is_all_disabled()),
            "Another application controls the macOS system proxy"
        );
        Ok(true)
    })
    .await?
}

pub async fn check_tun() -> Result<()> {
    // TUN can otherwise capture the old application's socket and break its route.
    check_proxy(true).await?;
    for (family, target) in [
        ("-inet", "1.1.1.1"),
        ("-inet", "9.9.9.9"),
        ("-inet6", "2606:4700:4700::1111"),
    ] {
        ensure!(
            !route_interface(family, target)
                .await?
                .is_some_and(|name| name.starts_with("utun")),
            "Another VPN already controls the default internet route"
        );
    }
    Ok(())
}

pub async fn route_interface(family: &str, target: &str) -> Result<Option<String>> {
    let output = tokio::time::timeout(
        std::time::Duration::from_secs(2),
        tokio::process::Command::new("/sbin/route")
            .args(["-n", "get", family, target])
            .kill_on_drop(true)
            .output(),
    )
    .await??;
    if !output.status.success() {
        return Ok(None);
    }
    let route = String::from_utf8_lossy(&output.stdout);
    Ok(route.lines().find_map(|line| {
        line.trim_start()
            .strip_prefix("interface:")
            .map(|name| name.trim().to_owned())
    }))
}

#[cfg(test)]
mod tests {
    use super::*;
    use sysproxy::{ProxyEndpoint, ProxySnapshot};

    fn target(port: u16) -> MacosProxyConfig {
        MacosProxyConfig::Global {
            host: "127.0.0.1".into(),
            port,
            bypass: String::new(),
        }
    }

    fn enabled_snapshot() -> ProxySnapshot {
        let endpoint = ProxyEndpoint {
            host: "127.0.0.1".into(),
            port: 17897,
            enable: true,
            switched_on: true,
        };
        ProxySnapshot {
            http: endpoint.clone(),
            https: endpoint.clone(),
            socks: endpoint,
            ..ProxySnapshot::default()
        }
    }

    #[test]
    fn a_running_core_recovers_ownership_after_app_restart() {
        let snapshot = enabled_snapshot();
        let running = target(17897);
        assert_eq!(
            matching_owner(&snapshot, false, None, Some(&running)),
            Some(running.clone())
        );
        assert_eq!(matching_owner(&snapshot, false, Some(&running), None), Some(running));
    }

    #[test]
    fn recovery_does_not_claim_foreign_or_mixed_proxies() {
        let mut snapshot = enabled_snapshot();
        let running = target(17897);
        assert_eq!(matching_owner(&snapshot, false, None, None), None);
        assert_eq!(matching_owner(&snapshot, false, None, Some(&target(7897))), None);
        assert_eq!(matching_owner(&snapshot, true, None, Some(&running)), None);
        snapshot.https.port = 7897;
        assert_eq!(matching_owner(&snapshot, false, None, Some(&running)), None);
    }
}
