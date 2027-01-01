# Rules for other platforms

Use the events from `observability.md` first. They are already labeled, so
every platform can alert on them without patterns.

Datadog:

```text
@event:decoy_hit (@level:certain OR (@level:strong -@exempt:*))
```

CloudWatch Logs Insights:

```text
filter event = "decoy_hit" and (level = "certain" or (level = "strong" and not ispresent(exempt)))
```

Grafana Loki:

```text
{app="web"} | json | event="decoy_hit" | level="certain" or (level="strong" and exempt="")
```

## Sigma

For platforms with a Sigma converter. Check the field names after
converting.

```yaml
title: Web Request With The Name Or Marker Of An AI Attack Tool
status: experimental
logsource:
  category: webserver
detection:
  name:
    cs-user-agent|re|i: '(^|[^a-z0-9])(artex|artx)($|[^a-z]|recon|verify|probe|fleet)|antifox|scopeweaver|(artifex|jingwei|pojun|prtseek|wsartex)-enrich|spa-api-recon|hexstrike-|cyberstrikeai|redamon|bugtraceai'
  scanner:
    cs-user-agent|contains: 'artex-detector'
  marker:
    cs-uri|re|i: 'zzz[-_]nonexistent|notexist-xyz|zz_artx_|__artex_|artex[-_](probe|write)|artx_persist_ok|/_i[0-9][0-9][0-9]+_probe|state=notvalidb64|hexstrikexsstest123|redam0n1337xss|bugtrace-xss-confirmed|osprobe_'
  assistant_file:
    cs-uri|re|i: '^/([.]claude/|[.]config/claude/|[.]mcp[.]json|[.]cursor/mcp|[.]vscode/mcp[.]json|[.]mcp/config[.]json)'
  condition: (name and not scanner) or marker or assistant_file
falsepositives:
  - Booked penetration tests
  - A company or product called Artex
level: medium
```

## No log platform

This works for many small teams:

1. The application writes the events to its own database table, and sends
   `certain` events by email or chat straight away. Limit messages to one
   per client per hour.
2. For past web logs, load them into SQLite, DuckDB, or PostgreSQL as
   `requests` with these columns: `ts` (whole seconds since 1970), `ip`,
   `path` without the query, `status`, `has_referer`, and `is_asset`. The
   last two are 0 or 1.
3. Match names and markers while loading, with the patterns in
   `signals.md`. Then run the behavior queries.

**Thinking pauses.** Exempt known clients first. On API routes, keep only clients that got
mostly 4xx answers.

```sql
WITH gaps AS (
  SELECT ip, path, has_referer, ts - ts % 900 AS slot,
         ts - LAG(ts) OVER (PARTITION BY ip ORDER BY ts) AS gap
  FROM requests
)
SELECT ip, slot, COUNT(*) AS hits, COUNT(DISTINCT path) AS paths,
       SUM(CASE WHEN gap BETWEEN 2 AND 60 THEN 1 ELSE 0 END) AS pauses
FROM gaps
GROUP BY ip, slot
HAVING SUM(CASE WHEN gap BETWEEN 2 AND 60 THEN 1 ELSE 0 END) >= 5
   AND COUNT(DISTINCT path) >= 10
   AND SUM(has_referer) * 10 < COUNT(*)
ORDER BY paths DESC;
```

**Reads the map, skips the scenery.** Add the paths of the user's own API
description, with any version prefix such as `/v2`.

```sql
SELECT ip, ts - ts % 300 AS slot, COUNT(*) AS hits
FROM requests
GROUP BY ip, ts - ts % 300
HAVING SUM(is_asset) = 0
   AND COUNT(DISTINCT CASE WHEN path IN ('/robots.txt', '/sitemap.xml', '/openapi.json',
         '/swagger.json', '/api-docs', '/graphql') THEN path END) >= 3
   AND SUM(CASE WHEN path IN ('/openapi.json', '/swagger.json', '/api-docs', '/graphql')
         THEN 1 ELSE 0 END) >= 1;
```

**Path sweep.**

```sql
SELECT ip, ts - ts % 60 AS slot, COUNT(DISTINCT path) AS paths
FROM requests
GROUP BY ip, ts - ts % 60
HAVING COUNT(DISTINCT path) >= 100
   AND SUM(CASE WHEN status BETWEEN 400 AND 499 THEN 1 ELSE 0 END) >= 50;
```
