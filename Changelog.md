<!-- Release-notes skeleton. Entries accumulate in ./Changelog.md as PRs land;
     before publishing a release, distill them:
     - user-visible changes only — no dev tooling, CI fixes, or refactors whose
       effect is already covered by another entry
     - describe outcomes, not internals: no internal module names, IPC or
       protocol details, or implementation mechanics — write what the user
       observes, not how the code achieves it
     - one line per theme: merge entries that share a root cause
     - each entry fits a single readable line (about 60 CJK characters); if it
       overflows, it is packing multiple themes or detail that belongs in the
       linked issue/PR — split it or drop the detail
     - line grammar: open with a verb (修复/新增/优化), with the platform
       first (Windows/macOS/Linux) when the change is platform-specific;
       merge sub-symptoms as 主题：症状、症状; full-width punctuation,
       「」 for UI labels, backticks for config keys and commands
     - platform entries sit under their platform heading (bold, emoji
       prefixed, ordered Windows/macOS/Linux, combined for pairs like
       macOS/Linux) at the end of their section;
       scripts-workflow/group_platforms.sh regroups, --check verifies
     HTML comments are stripped by the update dialog's sanitizer and hidden on
     GitHub, so they never reach users. -->
## v1.0.1

- 新增 TunnelMaster 分类设置页：集中管理连接、菜单栏、统计和更新，支持搜索与快捷入口。

## v1.0.0

- 启用 TunnelMaster 独立版本编号，从 1.0.0 开始。

## v2.6.1

- 新增 GitHub Release 自动更新：支持签名验证、增量下载和下次启动自动安装。

## v2.5.10

<details>
<summary><strong> 🐞 修复问题 </strong></summary>

- 修复全局模式缺少 `GLOBAL` 策略组，无法单独选择全局出口
- 修复服务模式下，SSH 节点的 `private-key` 使用私钥文件时内核无法启动
- 修复服务模式下，内核更新的 GEO 数据库不会同步回应用目录，导致使用新分类的规则无法通过校验
- 修复订阅的 DNS 配置变化后，「DNS 覆写」实际已关闭但开关仍显示开启且没有提示

**🖥️ Windows**

- Windows：修复安装程序重新安装或覆盖时未提示退出运行中应用，导致卸载报错或覆盖失败

**🍎 macOS**

- Fix the system-proxy switch after restarting the app with a running service core.
- Distinguish disconnected status with a high-contrast slashed globe in the menu bar.
- Fix the sidebar title being pushed outside its column and restore the collapsed globe.
- Fix the connected menu-bar globe contrast with a system monochrome icon; keep the disconnected globe gray.

</details>

<details>
<summary><strong> ✨ 新增功能 </strong></summary>

**🍎 macOS**

- Add connection controls, hot mode switching and live transfer rates to the menu panel.
- Add a home shortcut to the globe and app name at the top of the menu panel.
</details>

<details>
<summary><strong> 🚀 优化改进 </strong></summary>

- Refresh the application and menu-bar identity with a custom orbital gateway mark.

**🍎 macOS**

- Prioritize traffic usage in a compact menu panel with a frosted glass background.
</details>
