use crate::cmd::{CmdResult, CommandFailure};
use crate::utils::window_manager::WindowManager;
use tauri::{AppHandle, Manager as _};

#[cfg(target_os = "macos")]
mod native;
#[cfg(target_os = "macos")]
pub(crate) use native::{observe_pointer, toggle};

#[cfg(all(target_os = "macos", feature = "usage-window-smoke"))]
mod smoke;
#[cfg(all(target_os = "macos", feature = "usage-window-smoke"))]
pub use smoke::run_window_smoke;

const LABEL: &str = "usage-tray";

#[tauri::command]
#[specta::specta]
pub async fn open_tunnelmaster_usage(app: AppHandle, page: Option<String>) -> CmdResult<()> {
    let page = page.as_deref().unwrap_or("/usage");
    if !matches!(
        page,
        "/" | "/usage" | "/settings" | "/rules" | "/connections" | "/profile"
    ) {
        return Err(CommandFailure::plain("Unsupported TunnelMaster page"));
    }
    if let Some(panel) = app.get_webview_window(LABEL) {
        let _ = panel.hide();
    }

    WindowManager::show_main_window().await;
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| CommandFailure::plain("Main window is unavailable"))?;
    let url = window
        .url()
        .map_err(CommandFailure::plain)?
        .join(page)
        .map_err(CommandFailure::plain)?;
    window.navigate(url).map_err(CommandFailure::plain)
}

#[cfg(target_os = "macos")]
pub(crate) async fn install_settings_menu(app: &AppHandle) -> anyhow::Result<()> {
    use tauri::menu::{Menu, MenuItem};
    let menu = match app.menu() {
        Some(menu) => menu,
        None => Menu::default(app)?,
    };
    let items = menu.items()?;
    if let Some(application) = items.first().and_then(|item| item.as_submenu()) {
        let config = crate::config::Config::verge().await.latest_arc();
        let label = match config.language.as_deref() {
            Some("zh") => "设置…",
            Some("zhtw") => "設定…",
            _ => "Settings…",
        };
        let settings = MenuItem::with_id(app, "tunnelmaster-settings", label, true, Some("CmdOrCtrl+,"))?;
        application.insert(&settings, 2)?;
        app.set_menu(menu)?;
        app.on_menu_event(|app, event| {
            if event.id().as_ref() == "tunnelmaster-settings" {
                let app = app.clone();
                crate::process::AsyncHandler::spawn(move || async move {
                    if let Err(error) = open_tunnelmaster_usage(app, Some("/settings".into())).await {
                        clash_verge_logging::logging!(
                            warn,
                            clash_verge_logging::Type::Window,
                            "Could not open settings: {error}"
                        );
                    }
                });
            }
        });
    }
    Ok(())
}
