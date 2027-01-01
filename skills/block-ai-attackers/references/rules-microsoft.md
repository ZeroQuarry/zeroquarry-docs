# Rules for Microsoft Sentinel

Written in KQL for the IIS table. For App Service use
`AppServiceHTTPLogs`, where the fields are `CIp`, `CsUriStem`, `CsUriQuery`,
`ScStatus`, `UserAgent`, and `Referer`. Create each as a scheduled rule only
after it has run cleanly over past logs.

## Events from the application

Start here. These come from the events in `observability.md`, sent to a
custom table.

```kusto
Deception_CL
| where level == "certain" or (level == "strong" and isempty(exempt))
| summarize touches = count(), decoys = dcount(decoy_id), routes = make_set(route, 20),
    first_seen = min(TimeGenerated) by client_ip, level
| order by level asc, touches desc
```

## Names and markers in web logs

IIS writes `+` for a space in the user agent. Watch `answered`: those
requests got a 2xx answer.

```kusto
W3CIISLog
| where TimeGenerated > ago(30d)
| extend raw_url = url_decode(strcat(csUriStem, "?", csUriQuery))
| extend ua = strcat(" ", tolower(replace_string(csUserAgent, "+", " ")), " "),
    url = strcat(" ", tolower(raw_url), " ")
| extend signal = case(
    ua contains "artex-detector", "",
    ua matches regex @"[^a-z0-9](artex|artx)([^a-z]|recon|verify|probe|fleet)|antifox|scopeweaver|(artifex|jingwei|pojun|prtseek|wsartex)-enrich|spa-api-recon|hexstrike-|cyberstrikeai|redamon|bugtraceai", "strong_name",
    url matches regex @"zzz[-_]nonexistent|notexist-xyz|zz_artx_|__artex_|artex[-_](probe|write)|artx_persist_ok|/_i[0-9][0-9][0-9]+_probe|state=notvalidb64|hexstrikexsstest123|redam0n1337xss|bugtrace-xss-confirmed|osprobe_", "marker",
    url matches regex @"[ ]/([.]claude/|[.]config/claude/|[.]mcp[.]json|[.]cursor/mcp|[.]vscode/mcp[.]json|[.]mcp/config[.]json)", "assistant_file",
    raw_url matches regex @"eyJhbGciOiJub25lI|eyJ0eXAiOiJKV1QiLCJhbGciOiJub25lI|eyJhbGciOiJOb25lI|eyJhbGciOiJOT05FI", "unsigned_token",
    ua matches regex @"[ ]norma/0|[a-z0-9]-enrich(-passive)?/[0-9]|verify-i[0-9][0-9][0-9]|reconprobe/|[(]compatible exploit[)]|fuzz faster u fool", "supporting_name",
    "")
| where isnotempty(signal)
| summarize requests = count(), answered = countif(toint(scStatus) between (200 .. 299)),
    signals = make_set(signal), agents = make_set(csUserAgent, 10), last_seen = max(TimeGenerated) by cIP
| order by answered desc, requests desc
```

## Thinking pauses

Exempt known clients first. On API routes, keep only clients that got
mostly 4xx answers.

```kusto
W3CIISLog
| where TimeGenerated > ago(7d)
| sort by cIP asc, TimeGenerated asc
| extend gap = iff(prev(cIP) == cIP, datetime_diff("millisecond", TimeGenerated, prev(TimeGenerated)) / 1000.0, real(null))
| summarize requests = count(), paths = dcount(csUriStem), pauses = countif(gap between (2.0 .. 60.0)),
    referers = countif(isnotempty(csReferer) and csReferer != "-") by cIP, slot = bin(TimeGenerated, 15m)
| where pauses >= 5 and paths >= 10 and referers * 10 < requests
```

## Path sweep

```kusto
W3CIISLog
| where TimeGenerated > ago(1d)
| summarize paths = dcount(csUriStem), errors = countif(toint(scStatus) between (400 .. 499))
    by cIP, slot = bin(TimeGenerated, 1m)
| where paths >= 100 and errors >= 50
```
