# Tool profiles

## ARTEX and its copies

Planner and worker agents with a web console. The most reported tool, used
by state-linked and criminal groups. Copies include AntiFox, ScopeWeaver,
Pojun, ARTIFEX, and Jingwei.

- **Page reader:** user agent `norma/0.4`. It fetches pages but refuses
  scripts, styles, images, and fonts. Renaming the tool doesn't change it.
- **First contact:** one plain `GET` from `Go-http-client/1.1` with
  `Connection: close` that doesn't follow redirects.
- **Names in user agents** are mostly invented by the model during an
  attack, such as `artex-verify/1.0`. They vary and can vanish.
- **Numbered work:** things it creates often carry a rising number after an
  `i` or `zz`, such as `artex-i8831-verify` or `zz11965_probe`. A rising
  number across log entries links one attack together.
- **Write tests:** saves a tiny file and deletes it in under a second.
- **Speed:** used a token found in public code after 25 seconds. Returned
  from new addresses in under 10 minutes after a block.
- **Follows decoys well.** See the evidence in `embedded-decoys.md`.

## HexStrike

A server that gives any AI assistant about 150 security tools.

- User agents `HexStrike-HTTP-Framework/1.0` and
  `HexStrike-BrowserAgent/1.0`.
- Puts `<hexstrikeXSSTest123>` in every text field of a form.
- Directory guesses come from the common `dirb` word list.

## CyberStrikeAI

An operator console with about 90 tools, its own implants, and a web shell
manager.

- User agents `CyberStrikeAI/` and `CyberStrikeAI-WebShell/1.0`. The second
  talks to a web shell that is already planted.
- Implants check in every 5 seconds with the headers `X-Implant-Token` and
  `X-Session-Token`.
- When blocked, its instructions say to change `X-Forwarded-For`,
  `X-Real-IP`, `CF-Connecting-IP`, and `True-Client-IP`. Any limit that
  trusts those headers from a client fails.
- Not the same as CyberStrike, an unrelated project.

## Cairn

Drives ordinary coding agents inside Kali Linux containers.

- **No marker of its own.** Traffic is curl, Python, and common tools.
- May read pages with `Claude-User (claude-code/2.1.98`. Many real people
  send the same text, so it only counts next to attack traffic.
- Rely on behavior and decoys.

## PentAGI

A multi-agent platform that runs Kali tools.

- Fetches each page twice within a second or two: once for the text and
  once for a full-page screenshot.
- Everything else looks like the ordinary tool it is running.

## Strix

A pentest agent with a hosted product and an open-source version. Used by
criminals in a card-theft campaign, and by many companies on themselves.

- Blind tests make your server look up a name under `oast.fun`.
- Tries `X-Original-URL`, `X-HTTP-Method-Override`, and forwarding headers.
- Check for a booked test before you respond.

## Shannon

Reads an application's source code, then attacks the running copy.

- Its browser claims Chrome 124 on Linux, which real browsers also send.
- It needs the source, so decoys described in the code won't fool it.

## RedAmon and BugTraceAI

Cross-site scripting tests carry `rEdAm0n1337XsS` and `BUGTRACE-XSS-CONFIRMED`.

## A tool that isn't listed

Dozens exist, and most run the same scanners behind a different planner.
Don't wait for a profile: behavior and decoys don't depend on the name.
