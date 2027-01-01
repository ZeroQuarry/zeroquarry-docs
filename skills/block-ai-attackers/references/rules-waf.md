# Rules for a CDN or WAF

A WAF is the best place to ban, and a weak place to detect: it sees names
and markers, not behavior. Start every rule in count, log, or simulate
mode. Put the exemption for booked tests above these rules, with an end
date, and skip only these rules.

Keep the provider's managed rules and bot protection on. These tools run
ordinary scanners, and managed rules already know those.

## Cloudflare

Regular expressions need a Business plan or higher, so this uses plain
text. Use Managed Challenge on pages for people and Block on API routes.
Add the user's decoy paths as their own rule, with a limit on how long it
blocks.

```text
(
  (lower(http.user_agent) contains "artex" and not lower(http.user_agent) contains "artex-detector")
  or lower(http.user_agent) contains "antifox"
  or lower(http.user_agent) contains "scopeweaver"
  or lower(http.user_agent) contains "spa-api-recon"
  or lower(http.user_agent) contains "hexstrike-"
  or lower(http.user_agent) contains "cyberstrikeai"
  or lower(http.user_agent) contains "redamon"
  or lower(http.user_agent) contains "bugtraceai"
  or lower(http.request.uri) contains "zzz-nonexistent"
  or lower(http.request.uri) contains "zzz_nonexistent"
  or lower(http.request.uri) contains "hexstrikexsstest123"
  or lower(http.request.uri) contains "osprobe_"
  or starts_with(http.request.uri.path, "/.claude/")
  or starts_with(http.request.uri.path, "/.cursor/mcp")
  or http.request.uri.path eq "/.mcp.json"
)
```

`contains "artex"` also matches longer words such as `smartex` and the Artex
coatings brand, so check what it matched before blocking.

## AWS WAF

Each regular expression can have up to 200 characters, so the names and
markers are split. Use them as `RegexMatchStatement` values. Apply `LOWERCASE`
to the user agent, and `URL_DECODE` then `LOWERCASE` to the URI and query
string. Exclude `artex-detector` with a `NotStatement`.

User agent:

```text
(^|[^a-z0-9])(artex|artx)($|[^a-z]|recon|verify|probe|fleet)
antifox|scopeweaver|(artifex|jingwei|pojun|prtseek|wsartex)-enrich|spa-api-recon|hexstrike-|cyberstrikeai|redamon|bugtraceai
```

Query string and URI path:

```text
zzz[-_]nonexistent|notexist-xyz|zz_artx_|__artex_|artex[-_](probe|write)|artx_persist_ok
/_i[0-9][0-9][0-9]+_probe|state=notvalidb64|hexstrikexsstest123|redam0n1337xss|bugtrace-xss-confirmed|osprobe_
```

URI path only:

```text
^/([.]claude/|[.]config/claude/|[.]mcp[.]json|[.]cursor/mcp|[.]vscode/mcp[.]json|[.]mcp/config[.]json)
```

Use a rate-based rule for throttling. AWS WAF can't ban by itself for a
set time after one match: send matches to a function that adds the address
to an IP set and removes it later.

## Other products

Use the patterns in `signals.md` and keep them in the provider's count or
log mode until Step 4 is done. Check three things in its documentation:
whether it lowercases and decodes before matching, whether it can block for
a set time, and whether it sees the visitor's real address.
