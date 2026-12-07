# Claude-chan · Claude娘 · クロードちゃん

**A desk pet for VS Code that reacts to what Claude Code is doing.** She types while Claude works, gets flustered when Claude is waiting for your approval, brings tea when the task is done, and dozes off when nothing happens.

English · [中文](#中文) · [日本語](#日本語)

<img src="docs/demo.gif" alt="Claude-chan: working, waiting for approval, done, dozing" width="420">

![Claude-chan states](docs/states.png)

## Why

When Claude Code runs a long task, I switch to something else and miss the moment it stops to ask for permission. Claude-chan sits in the corner of VS Code and makes that impossible to miss — and makes the waiting a bit nicer.

## Features

**Reacts to Claude Code** (reads local session logs under `~/.claude/projects`, read-only, no network)
- Working → typing on a tablet / thinking · Waiting for approval → surprised, says which tool is waiting, click her to jump to that window · Done → serves tea · Idle → blinks, then dozes off
- Context warning: reminds you to wrap up / compact at 200k and 350k tokens (configurable)
- Reasoning effort *max* → she switches to a grown-up form at a desk
- macOS notification when Claude finishes or waits while VS Code is in the background (re-reminds after 2 and 5 minutes)

**Companion stuff**
- Affection levels (5 levels, lines get warmer), poke her, feed her tea and cookies from the hover buttons, daily check-in streak
- Outfits: maid, pajamas (auto at night), Christmas, Lunar New Year, Halloween, Thanksgiving, birthday — holiday outfits switch on during the holiday; wearing them any other time unlocks with affection level
- Little diary (how long you worked together yesterday, how many tasks Claude finished), weekly report, anniversaries and birthdays you set
- Care reminders: break after an hour of continuous work, mealtimes, late-night "go to sleep"
- Optional weather (umbrella in rain, snow by the window) via Open-Meteo — only the city name you enter is sent
- Touch Bar version for MacBook Pros that have one
- English, Chinese and Japanese dialogue (follows VS Code's display language by default)

## Install

1. Download the latest `.vsix` from [Releases](https://github.com/Tomo000000/claude-chan-pet/releases).
2. `code --install-extension claude-chan-pet-*.vsix`
3. **Reload the window twice** (Command Palette → *Developer: Reload Window*). The first reload writes the script, the second one loads it.

Settings are under `claudeChan.*` (Settings → search "Claude娘"). Language: `claudeChan.language` = `auto` (default, follows VS Code's display language) / `en` / `zh` / `ja`, or run the command "Claude娘: switch language".

### Please read before installing

- **She is drawn by patching VS Code's `workbench.html`.** VS Code has no API for floating UI over the editor, so the extension adds one `<script>` line (between `claude-chan-start/end` markers) to the installed workbench. VS Code will therefore say **"Your installation appears to be corrupt"** — choose *Don't show again*. After a VS Code update the patch is gone and the extension re-applies it on start. Uninstalling the extension removes it.
- Developed and used daily on **macOS**. Notifications, mail and WeChat features are macOS-only; other platforms are untested.
- **Off by default, opt-in:**
  - `mailReminder` — reads Mail.app's local index to announce new mail (needs Full Disk Access for VS Code).
  - `wechatReminder` — reads macOS Notification Center's database for WeChat notifications (needs Full Disk Access).
  - `fable` — shows the API cost of Claude Fable sessions from your local logs.
  - `ledger`, `trioFloat` — integrations with other tools of mine that aren't published; leave them off.
- Nothing is uploaded anywhere except the optional weather query.

## Build from source

```bash
npm test                      # headless Chrome renders a fake VS Code page and checks clicks / self-test
node test/shot.js demo --bridge "state=waiting|wait=other:Bash" --at 2026-12-24T22:00
npx @vscode/vsce package      # → claude-chan-pet-<version>.vsix
```

Character art was generated with Seedream (an image model) from my own reference image; `art/` has the prompts and the cut-out scripts (`SEEDREAM_EP` must be set to your own endpoint).

## Not affiliated with Anthropic

This is a fan-made, unofficial project. "Claude" and "Claude Code" are trademarks of Anthropic; Claude-chan is not endorsed by or connected to Anthropic.

## License

MIT for the code. The character artwork in `media/` and `art/src/` is included for use with this extension; please don't redistribute it as a standalone character asset.

---

## 中文

**VS Code 里的 Claude 娘桌宠，跟着 Claude Code 的工作状态做反应。** Claude 干活时她在平板上打字，等你批准时她会慌张地提醒你（点她直接跳到那个窗口），做完了给你端茶，很久没动静就打瞌睡。

<img src="docs/demo-zh.gif" alt="Claude娘：干活、等确认、做完、打瞌睡" width="420">

- 读本机 `~/.claude/projects` 的会话记录判断状态，只读、不联网
- 上下文到 20 万 / 35 万 token 时提醒你收尾；推理强度 max 时变成大人版
- 亲密度 5 级、戳她、喂红茶和曲奇、每日签到；女仆装、睡衣（深夜自动）、圣诞、春节、万圣节、感恩节、生日装
- 小日记、周报、纪念日和生日；作息关怀（连续工作 1 小时、饭点、深夜）；可选天气（只发送你填的城市名）
- VS Code 不在前台时，Claude 做完或等确认会弹 macOS 通知

**安装**：在 [Releases](https://github.com/Tomo000000/claude-chan-pet/releases) 下载 `.vsix`，`code --install-extension claude-chan-pet-*.vsix`，然后**重载窗口两次**。

**注意**：她是通过修改 VS Code 安装目录里的 `workbench.html` 显示出来的，所以 VS Code 会提示「安装似乎已损坏」，选「不再显示」即可；卸载扩展会自动还原。邮件提醒、微信提醒需要给 VS Code「完全磁盘访问」权限，默认关闭。只在 macOS 上用过。

本项目为同人作品，与 Anthropic 无关。

## 日本語

**Claude Code の動きに合わせて反応する、VS Code のデスクトップマスコットです。** Claude が作業中はタブレットで入力、承認待ちになると慌てて知らせてくれて（クリックでそのウィンドウへ）、完了すると紅茶を出してくれます。

<img src="docs/demo-ja.gif" alt="クロードちゃん：作業中・承認待ち・完了・居眠り" width="420">

インストール：[Releases](https://github.com/Tomo000000/claude-chan-pet/releases) から `.vsix` をダウンロードし、`code --install-extension claude-chan-pet-*.vsix` のあと**ウィンドウを2回リロード**してください。VS Code の表示言語が日本語ならセリフも自動で日本語になります（`claudeChan.language` で `ja` / `en` / `zh` を指定することもできます）。

VS Code の `workbench.html` に1行追加して表示するため、「インストールが壊れている可能性があります」と表示されます（アンインストールで元に戻ります）。macOS でのみ動作確認しています。Anthropic とは関係のないファンメイド作品です。
