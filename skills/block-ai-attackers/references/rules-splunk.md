# Rules for Splunk

Written for web logs with the `access_combined` source type. Change the
index, source type, and field names to the user's own. Save each search as
an alert only after it has run cleanly over past logs.

## Events from the application

Start here. These come from the events in `observability.md`.

```spl
index=app sourcetype=deception (level="certain" OR (level="strong" NOT exempt=*))
| stats count AS touches dc(decoy_id) AS decoys values(route) AS routes min(_time) AS first_seen BY client_ip level
| convert ctime(first_seen)
| sort level - touches
```

## Names and markers in web logs

Watch `answered`: those requests got a 2xx answer.

```spl
index=web sourcetype=access_combined earliest=-30d
| eval ua=" ".lower(coalesce(useragent, ""))." ", url=" ".lower(urldecode(coalesce(uri, "")))." "
| eval signal=case(
    match(ua, "artex-detector"), null(),
    match(ua, "[^a-z0-9](artex|artx)([^a-z]|recon|verify|probe|fleet)|antifox|scopeweaver|(artifex|jingwei|pojun|prtseek|wsartex)-enrich|spa-api-recon|hexstrike-|cyberstrikeai|redamon|bugtraceai"), "strong_name",
    match(url, "zzz[-_]nonexistent|notexist-xyz|zz_artx_|__artex_|artex[-_](probe|write)|artx_persist_ok|/_i[0-9][0-9][0-9]+_probe|state=notvalidb64|hexstrikexsstest123|redam0n1337xss|bugtrace-xss-confirmed|osprobe_"), "marker",
    match(url, "[ ]/([.]claude/|[.]config/claude/|[.]mcp[.]json|[.]cursor/mcp|[.]vscode/mcp[.]json|[.]mcp/config[.]json)"), "assistant_file",
    match(uri, "eyJhbGciOiJub25lI|eyJ0eXAiOiJKV1QiLCJhbGciOiJub25lI|eyJhbGciOiJOb25lI|eyJhbGciOiJOT05FI"), "unsigned_token",
    match(ua, "[ ]norma/0|[a-z0-9]-enrich(-passive)?/[0-9]|verify-i[0-9][0-9][0-9]|reconprobe/|[(]compatible exploit[)]|fuzz faster u fool"), "supporting_name")
| where isnotnull(signal)
| stats count AS requests sum(eval(if(status>=200 AND status<300, 1, 0))) AS answered values(signal) AS signals values(useragent) AS agents max(_time) AS last_seen BY clientip
| convert ctime(last_seen)
| sort - answered - requests
```

## Thinking pauses

Exempt known clients first. On API routes, keep only clients that got
mostly 4xx answers.

```spl
index=web sourcetype=access_combined earliest=-7d
| sort 0 clientip _time
| streamstats current=f window=1 last(_time) AS previous BY clientip
| eval gap=_time-previous, pause=if(gap>=2 AND gap<=60, 1, 0), referred=if(isnull(referer) OR referer="-" OR referer="", 0, 1)
| bin _time span=15m
| stats count AS requests dc(uri_path) AS paths sum(pause) AS pauses sum(referred) AS referers BY clientip _time
| where pauses>=5 AND paths>=10 AND referers*10<requests
```

## Path sweep

```spl
index=web sourcetype=access_combined earliest=-24h
| bin _time span=1m
| stats dc(uri_path) AS paths sum(eval(if(status>=400 AND status<500, 1, 0))) AS errors BY clientip _time
| where paths>=100 AND errors>=50
```
