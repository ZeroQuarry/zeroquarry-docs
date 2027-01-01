# Rules for Elastic

Written for ES|QL and the web server integrations, which use ECS fields.
Change the index names to the user's own. Create each as an ES|QL rule
only after it has run cleanly over past logs.

## Events from the application

Start here. These come from the events in `observability.md`.

```esql
FROM logs-deception-*
| WHERE level == "certain" OR (level == "strong" AND exempt IS NULL)
| STATS touches = COUNT(*), decoys = COUNT_DISTINCT(decoy_id), routes = VALUES(route),
    first_seen = MIN(@timestamp) BY client_ip, level
| SORT level, touches DESC
```

## Names and markers in web logs

`RLIKE` must match the whole value, which is why each pattern is wrapped
in `.*`. Watch `answered`: those requests got a 2xx answer.

```esql
FROM logs-nginx.access-*, logs-apache.access-*, logs-iis.access-*
| WHERE @timestamp > NOW() - 30 days
| EVAL ua = CONCAT(" ", TO_LOWER(COALESCE(user_agent.original, "")), " "),
    url = CONCAT(" ", TO_LOWER(COALESCE(url.original, "")), " ")
| EVAL signal = CASE(
    ua LIKE "*artex-detector*", NULL,
    ua RLIKE """.*([^a-z0-9](artex|artx)([^a-z]|recon|verify|probe|fleet)|antifox|scopeweaver|(artifex|jingwei|pojun|prtseek|wsartex)-enrich|spa-api-recon|hexstrike-|cyberstrikeai|redamon|bugtraceai).*""", "strong_name",
    url RLIKE """.*(zzz[-_]nonexistent|notexist-xyz|zz_artx_|__artex_|artex[-_](probe|write)|artx_persist_ok|/_i[0-9][0-9][0-9]+_probe|state=notvalidb64|hexstrikexsstest123|redam0n1337xss|bugtrace-xss-confirmed|osprobe_).*""", "marker",
    url RLIKE """.*([ ]/([.]claude/|[.]config/claude/|[.]mcp[.]json|[.]cursor/mcp|[.]vscode/mcp[.]json|[.]mcp/config[.]json)).*""", "assistant_file",
    COALESCE(url.original, "") RLIKE """.*(eyJhbGciOiJub25lI|eyJ0eXAiOiJKV1QiLCJhbGciOiJub25lI|eyJhbGciOiJOb25lI|eyJhbGciOiJOT05FI).*""", "unsigned_token",
    ua RLIKE """.*([ ]norma/0|[a-z0-9]-enrich(-passive)?/[0-9]|verify-i[0-9][0-9][0-9]|reconprobe/|[(]compatible exploit[)]|fuzz faster u fool).*""", "supporting_name",
    NULL)
| WHERE signal IS NOT NULL
| EVAL ok = CASE(http.response.status_code >= 200 AND http.response.status_code < 300, 1, 0)
| STATS requests = COUNT(*), answered = SUM(ok), signals = VALUES(signal),
    agents = VALUES(user_agent.original), last_seen = MAX(@timestamp) BY source.ip
| SORT answered DESC, requests DESC
```

If encoded paths are common, decode them in an ingest pipeline first.

## Agent-like browsing

ES|QL can't measure the gap between two rows, so this uses what agents
leave out: assets and the `Referer`. It is a supporting signal. Exempt
known clients first. On API routes, keep only clients that got mostly 4xx
answers.

```esql
FROM logs-nginx.access-*, logs-apache.access-*, logs-iis.access-*
| WHERE @timestamp > NOW() - 7 days
| EVAL path = TO_LOWER(COALESCE(url.path, url.original, ""))
| EVAL asset = CASE(path RLIKE """.*[.](js|mjs|css|png|jpe?g|gif|svg|ico|webp|woff2?|ttf|map)""", 1, 0),
    referred = CASE(http.request.referrer IS NOT NULL AND http.request.referrer != "-", 1, 0)
| STATS requests = COUNT(*), paths = COUNT_DISTINCT(path), assets = SUM(asset),
    referers = SUM(referred), started = MIN(@timestamp), ended = MAX(@timestamp)
    BY source.ip, slot = DATE_TRUNC(15 minutes, @timestamp)
| EVAL seconds = DATE_DIFF("seconds", started, ended)
| WHERE paths >= 10 AND assets == 0 AND referers * 10 < requests AND seconds >= 60
| SORT paths DESC
```

## Path sweep

```esql
FROM logs-nginx.access-*, logs-apache.access-*, logs-iis.access-*
| WHERE @timestamp > NOW() - 1 day
| EVAL client_error = CASE(http.response.status_code >= 400 AND http.response.status_code < 500, 1, 0)
| STATS paths = COUNT_DISTINCT(url.original), errors = SUM(client_error)
    BY source.ip, slot = DATE_TRUNC(1 minute, @timestamp)
| WHERE paths >= 100 AND errors >= 50
```

Elastic also ships its own rules for these tools. In the prebuilt rules,
search for the tag `Threat: Agentic Offensive Frameworks`.
