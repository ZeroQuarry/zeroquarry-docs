# Signals: what AI attack tools look like

A study of decoy servers saw ARTEX's name in about 1 in 11 user agents.
Use names for quick wins and behavior and decoys for everything else.

## Patterns to match

Prepare the text first: lowercase it, and put one space before and after
it. Decode percent-encoding in URLs. The patterns use no lookaround, so
they work in most engines.

**Strong names**, in the user agent:

```text
[^a-z0-9](artex|artx)([^a-z]|recon|verify|probe|fleet)|antifox|scopeweaver|(artifex|jingwei|pojun|prtseek|wsartex)-enrich|spa-api-recon|hexstrike-|cyberstrikeai|redamon|bugtraceai
```

**Supporting names**, in the user agent. Other tools send these too:

```text
[ ]norma/0|[a-z0-9]-enrich(-passive)?/[0-9]|verify-i[0-9][0-9][0-9]|reconprobe/|[(]compatible exploit[)]|fuzz faster u fool
```

**Markers**, in the path and query. Most are fixed in a tool's code or
seen across attacks, so they still work when the user agent looks normal:

```text
zzz[-_]nonexistent|notexist-xyz|zz_artx_|__artex_|artex[-_](probe|write)|artx_persist_ok|/_i[0-9][0-9][0-9]+_probe|state=notvalidb64|hexstrikexsstest123|redam0n1337xss|bugtrace-xss-confirmed|osprobe_
```

`osprobe_` is a command sent to a planted web shell. If the answer was
2xx, treat it as a break-in.

**Assistant files**, at the start of the path. Scanners look for the keys
that coding assistants leave behind. Nothing real asks a website for them:

```text
[ ]/([.]claude/|[.]config/claude/|[.]mcp[.]json|[.]cursor/mcp|[.]vscode/mcp[.]json|[.]mcp/config[.]json)
```

If one of these was served with a 2xx answer, replace the keys in it.

**Unsigned tokens**, in the URL or `Authorization` header. Match case
exactly, without lowercasing. They are the start of a JWT whose algorithm
is "none":

```text
eyJhbGciOiJub25lI|eyJ0eXAiOiJKV1QiLCJhbGciOiJub25lI|eyJhbGciOiJOb25lI|eyJhbGciOiJOT05FI
```

Also strong: the request headers `X-Artx-Key` and `X-Artex-Replay-Nonce`.

## Behavior that isn't name-specific

Group by client address, and by session or token where you have one. Leave
out health checks and exempt clients.

| Signal | Count it when | Why it works |
| --- | --- | --- |
| **Thinking pauses** | In 15 minutes: 5 or more gaps of 2 to 60 seconds, 10 or more paths, and under 1 request in 10 with a `Referer` | The agent waits for its model between bursts. People pause too, but their browser sends a `Referer` |
| **Reads the map, skips the scenery** | In 5 minutes: 3 or more of `robots.txt`, the sitemap, an API description, and GraphQL (2 if the app has only two), with at least one of the last two, and no scripts, styles, images, or fonts | Browsers load assets, and search engines skip API descriptions |
| **Follows links without a `Referer`** | 3 or more times, a page is read and a path it links to is requested 2 to 60 seconds later | Agent tools don't send the header |
| **Learns "not found", then guesses** | A nonsense name gets a 404, then 10 or more new paths, mostly refused, in the next 10 minutes | The agent checks what a miss looks like first. Names often start `zz` or contain `nonexistent` |
| **Path sweep** | 100 or more paths and 50 or more 4xx answers in a minute | Microsoft's published threshold |
| **Changes clients** | In a minute: 20 or more requests using 3 or more of curl, Python, a browser, and an SDK, with both successes and failures | One agent drives many tools |
| **One token, many addresses** | The same session or key from 2 or more networks within minutes | Agents change address after a block but keep what they found |
| **Sets its own role** | A sign-up or profile request includes a field such as `is_admin` or `role` | Reject it on the server and count it |
| **Patterned sign-ups** | Several accounts seconds apart with rising numbers or a timestamp in the name | Agents number their work |

**Request rate alone isn't enough.** ARTEX has settings that hold it to 2,
5, or 20 requests a second for each host.

**Watch outgoing traffic too.** If your server looks up a name under
`oast.fun`, `oast.pro`, `oast.live`, `oast.site`, `oast.online`,
`oast.me`, or `webhook.site`, an attacker's payload may have run. Treat it
as urgent.

## What each match allows

| Level | Signals | Allowed response |
| --- | --- | --- |
| **Certain** | Any use of a decoy key or record | Alert a person now. End the session, and apply the response the user chose |
| **Strong** | A decoy route, strong name, marker, assistant file, or unsigned token | Ban, tarpit, or mislead. For a decoy route, `embedded-decoys.md` says when. Keep unsigned tokens in watch mode if the app accepts them on purpose |
| **Supporting** | One behavior, or a supporting name | Record and throttle. Act only in the aggressive setting, and only when two different ones agree |
| **Context** | `Claude-User (claude-code/`, `QwenCode/`, `KimiCLI/`, `opencode/` | Only record. People use these for real work. It matters when the same address also sends attacks |

Proof against a match: a broken release makes real users hit 404s, mobile
apps and API clients never send a `Referer` or load assets, and search
engines follow old links. Use the `Referer` rows on pages people visit in
a browser. On API routes, use them only for clients whose requests were
mostly refused: in a trial, a working mobile app matched 480 times. Words such as `authorized` in a user agent prove
nothing: check the list of booked tests.
