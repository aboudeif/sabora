// Sabora desktop shell (Tauri 2). The whiteboard itself is the web
// frontend in `index.html` + `src/`; boards persist in the webview's
// localStorage under the preserved `sabora-v1` key. The native side
// provides the board export/import file transfer (real save/open
// dialogs instead of webview downloads) and the window geometry:
// Sabora opens like a sticky note — half the screen's work area,
// centred — and then remembers the size and position the user left
// it at, always clamped inside the current screen.

use std::path::PathBuf;

use tauri::{Manager, PhysicalPosition, PhysicalSize, Position, Size, Window, WindowEvent};

/// Label of the only window, as declared in `tauri.conf.json`.
const MAIN_WINDOW_LABEL: &str = "main";
/// First launch (and any launch with no usable saved geometry) opens
/// at 1/2 of the monitor work area in each dimension.
const DEFAULT_SIZE_DIVISOR: u32 = 2;
/// Saved geometry file inside the per-user app config directory.
/// Plain `key=value` lines; deleting it resets to the half-screen
/// default. It holds window geometry only, never board data.
const WINDOW_STATE_FILE: &str = "window-state.txt";

/// Write the exported boards JSON to the path the user picked in the
/// save dialog. The frontend builds and validates the file contents.
#[tauri::command]
fn export_boards(path: String, contents: String) -> Result<(), String> {
    std::fs::write(PathBuf::from(path), contents).map_err(|e| e.to_string())
}

/// Read a boards file the user picked in the open dialog. The frontend
/// parses and validates it before merging anything.
#[tauri::command]
fn import_boards(path: String) -> Result<String, String> {
    std::fs::read_to_string(PathBuf::from(path)).map_err(|e| e.to_string())
}

/// Window geometry in physical pixels, as saved between launches.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct WindowState {
    width: u32,
    height: u32,
    x: i32,
    y: i32,
    maximized: bool,
}

impl WindowState {
    fn serialize(&self) -> String {
        format!(
            "width={}\nheight={}\nx={}\ny={}\nmaximized={}\n",
            self.width,
            self.height,
            self.x,
            self.y,
            if self.maximized { 1 } else { 0 }
        )
    }

    fn parse(text: &str) -> Option<Self> {
        let (mut width, mut height, mut x, mut y, mut maximized) = (None, None, None, None, false);
        for line in text.lines() {
            let Some((key, value)) = line.split_once('=') else {
                continue;
            };
            match key.trim() {
                "width" => width = value.trim().parse().ok(),
                "height" => height = value.trim().parse().ok(),
                "x" => x = value.trim().parse().ok(),
                "y" => y = value.trim().parse().ok(),
                "maximized" => maximized = value.trim() == "1",
                _ => {}
            }
        }
        let state = WindowState {
            width: width?,
            height: height?,
            x: x?,
            y: y?,
            maximized,
        };
        (state.width > 0 && state.height > 0).then_some(state)
    }
}

/// A rectangle of screen space in physical pixels (a monitor work area).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct WorkArea {
    x: i32,
    y: i32,
    width: u32,
    height: u32,
}

/// The sticky-note default: half the work area in each dimension,
/// centred inside it. Never larger than the work area itself.
fn half_screen_state(area: WorkArea) -> WindowState {
    let width = (area.width / DEFAULT_SIZE_DIVISOR).max(1);
    let height = (area.height / DEFAULT_SIZE_DIVISOR).max(1);
    WindowState {
        width,
        height,
        x: area.x + (area.width.saturating_sub(width) / 2) as i32,
        y: area.y + (area.height.saturating_sub(height) / 2) as i32,
        maximized: false,
    }
}

/// Clamp saved geometry inside a work area, so a window remembered on
/// a bigger (or now disconnected) screen can never reopen larger
/// than, or partly outside, the current screen.
fn clamp_to_work_area(state: WindowState, area: WorkArea) -> WindowState {
    let width = state.width.min(area.width).max(1);
    let height = state.height.min(area.height).max(1);
    let max_x = area.x + area.width.saturating_sub(width) as i32;
    let max_y = area.y + area.height.saturating_sub(height) as i32;
    WindowState {
        width,
        height,
        x: state.x.clamp(area.x, max_x),
        y: state.y.clamp(area.y, max_y),
        maximized: state.maximized,
    }
}

fn work_area_of(monitor: &tauri::Monitor) -> WorkArea {
    let rect = monitor.work_area();
    // Some platforms report an empty work area; fall back to the full
    // monitor so the window is still sized from real screen space.
    if rect.size.width == 0 || rect.size.height == 0 {
        WorkArea {
            x: monitor.position().x,
            y: monitor.position().y,
            width: monitor.size().width,
            height: monitor.size().height,
        }
    } else {
        WorkArea {
            x: rect.position.x,
            y: rect.position.y,
            width: rect.size.width,
            height: rect.size.height,
        }
    }
}

/// Pick the monitor a saved position belongs to (the one containing
/// its top-left corner), else the window's current/primary monitor.
fn target_work_area(window: &Window, saved: Option<WindowState>) -> Option<WorkArea> {
    if let Some(state) = saved {
        if let Ok(monitors) = window.available_monitors() {
            for monitor in &monitors {
                let area = work_area_of(monitor);
                let inside_x = state.x >= area.x && state.x < area.x + area.width as i32;
                let inside_y = state.y >= area.y && state.y < area.y + area.height as i32;
                if inside_x && inside_y {
                    return Some(area);
                }
            }
        }
    }
    let monitor = window
        .current_monitor()
        .ok()
        .flatten()
        .or_else(|| window.primary_monitor().ok().flatten())?;
    Some(work_area_of(&monitor))
}

fn window_state_path(window: &Window) -> Option<PathBuf> {
    window
        .app_handle()
        .path()
        .app_config_dir()
        .ok()
        .map(|dir| dir.join(WINDOW_STATE_FILE))
}

fn load_window_state(window: &Window) -> Option<WindowState> {
    let path = window_state_path(window)?;
    WindowState::parse(&std::fs::read_to_string(path).ok()?)
}

fn save_window_state(window: &Window) {
    if window.label() != MAIN_WINDOW_LABEL || window.is_minimized().unwrap_or(false) {
        return;
    }
    let Some(path) = window_state_path(window) else {
        return;
    };
    let maximized = window.is_maximized().unwrap_or(false);
    // While maximised, keep the last un-maximised geometry so
    // un-maximising after a relaunch returns to the user's size.
    let state = if maximized {
        match load_window_state(window) {
            Some(previous) => WindowState {
                maximized: true,
                ..previous
            },
            None => return,
        }
    } else {
        let (Ok(size), Ok(position)) = (window.outer_size(), window.outer_position()) else {
            return;
        };
        if size.width == 0 || size.height == 0 {
            return;
        }
        WindowState {
            width: size.width,
            height: size.height,
            x: position.x,
            y: position.y,
            maximized: false,
        }
    };
    if let Some(dir) = path.parent() {
        let _ = std::fs::create_dir_all(dir);
    }
    let _ = std::fs::write(path, state.serialize());
}

/// Size and place the window before it is shown: the remembered
/// geometry when there is one, otherwise half the screen, centred.
/// Either way the result is clamped inside the work area, so the
/// window can never open larger than the screen.
fn place_window(window: &Window) {
    let saved = load_window_state(window);
    if let Some(area) = target_work_area(window, saved) {
        let state = clamp_to_work_area(saved.unwrap_or_else(|| half_screen_state(area)), area);
        let _ = window.set_size(Size::Physical(PhysicalSize {
            width: state.width,
            height: state.height,
        }));
        let _ = window.set_position(Position::Physical(PhysicalPosition {
            x: state.x,
            y: state.y,
        }));
        if state.maximized {
            let _ = window.maximize();
        }
    }
    // The window starts hidden (tauri.conf.json) so it never flashes
    // at the fallback size; always show it, even if sizing failed.
    let _ = window.show();
    let _ = window.set_focus();
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![export_boards, import_boards])
        .setup(|app| {
            if let Some(webview_window) = app.get_webview_window(MAIN_WINDOW_LABEL) {
                place_window(&webview_window.as_ref().window());
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            if matches!(
                event,
                WindowEvent::Resized(_)
                    | WindowEvent::Moved(_)
                    | WindowEvent::CloseRequested { .. }
            ) {
                save_window_state(window);
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running Sabora");
}

#[cfg(test)]
mod tests {
    use super::*;

    const FULL_HD: WorkArea = WorkArea {
        x: 0,
        y: 0,
        width: 1920,
        height: 1040, // work area with a taskbar
    };

    #[test]
    fn first_launch_opens_at_half_the_work_area_centred() {
        let state = half_screen_state(FULL_HD);
        assert_eq!((state.width, state.height), (960, 520));
        assert_eq!((state.x, state.y), (480, 260));
        assert!(!state.maximized);
    }

    #[test]
    fn half_screen_respects_a_second_monitor_offset() {
        let area = WorkArea {
            x: 1920,
            y: -200,
            width: 1366,
            height: 728,
        };
        let state = half_screen_state(area);
        assert_eq!((state.width, state.height), (683, 364));
        assert_eq!((state.x, state.y), (1920 + 341, -200 + 182));
    }

    #[test]
    fn remembered_geometry_larger_than_the_screen_is_clamped_inside() {
        let saved = WindowState {
            width: 4000,
            height: 3000,
            x: 1500,
            y: 900,
            maximized: false,
        };
        let state = clamp_to_work_area(saved, FULL_HD);
        assert_eq!((state.width, state.height), (1920, 1040));
        assert_eq!((state.x, state.y), (0, 0));
    }

    #[test]
    fn remembered_position_outside_the_screen_is_pulled_back() {
        let saved = WindowState {
            width: 800,
            height: 500,
            x: -5000,
            y: 5000,
            maximized: true,
        };
        let state = clamp_to_work_area(saved, FULL_HD);
        assert_eq!((state.width, state.height), (800, 500));
        assert_eq!((state.x, state.y), (0, 540));
        assert!(state.maximized);
    }

    #[test]
    fn window_state_round_trips_and_rejects_garbage() {
        let state = WindowState {
            width: 960,
            height: 520,
            x: -120,
            y: 40,
            maximized: true,
        };
        assert_eq!(WindowState::parse(&state.serialize()), Some(state));
        assert_eq!(WindowState::parse(""), None);
        assert_eq!(WindowState::parse("width=0\nheight=5\nx=0\ny=0\n"), None);
        assert_eq!(WindowState::parse("width=abc\nheight=5\nx=0\ny=0\n"), None);
    }
}
