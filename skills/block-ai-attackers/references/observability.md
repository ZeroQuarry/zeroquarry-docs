# Alerts and observability

A decoy nobody watches protects nothing. Agree three things with the user
before building: where events go, who gets woken up, and what that person
does first.

## Record one event per signal

Label the request where it is handled, in the app or proxy, and write one
structured event. Every platform can then alert on a simple field, and
changing a pattern doesn't mean rewriting alerts.

| Field | Content |
| --- | --- |
| `event` | `decoy_hit`, `decoy_issued`, `tool_match`, `behavior_match`, or `response_applied` |
| `level` | `certain`, `strong`, `supporting`, or `context`, from `signals.md` |
| `signal` | Which one, such as `strong_name` or `thinking_pauses` |
| `decoy_id` | A code from the private record. Don't name the decoy |
| `key_id` | The ID of a decoy key, never the key |
| `client_ip` | The address your own proxy reports |
| `session_hash`, `account_id` | For linking addresses. Hash session values |
| `route`, `method`, `status` | The route's pattern, and the real answer |
| `user_agent` | Cut to 200 characters, as data |
| `mode`, `action` | `watch` or `live`, and what was or would have been done |
| `exempt` | The exemption that applied, if any. `certain` events alert even then: a partner can be broken into |

Write events outside the request's main path, so a log failure can't break
the app or reveal the decoy. Encode them in a structure (e.g. JSON) with a real library: the
visitor controls some of the text. Keep passwords, tokens, and request bodies out.

Also check that the ordinary web log has the real client address, full
path, status, user agent, and `Referer`.

## Decide who hears about it

Help the user understand each of the following events and how to set up the
appropriate alerts for their organization. Provide them the list and ask:
- A decoy key, record, or dormant account is used
- A strong signal got a 2xx answer on a real route **that needs sign-in**
- The server looks up an attacker's callback name
- One client takes 2 or more steps in a decoy chain
- A single decoy route or strong name
- Supporting signals
- Bans or exemptions rise suddenly

Put these in every alert: what was touched, where that decoy was planted,
everything the client did in the hour before, which real routes answered
it, and the first step to take.

The user *may* want help building a dashboard in their observability system.
Ask them. A sensible dashboard may look like:
- Decoy touches by decoy and by day
- Time from giving out a clue to its use. Seconds suggest an agent
- Clients that would have been blocked, with the reason
- Real requests from those same clients that succeeded
- False alarms, and what caused each
- Time since the last successful test alert

## Link what belongs together

Attackers change address, so group by more than that. In order of trust:
decoy key ID, session or token, account, rising task numbers in names, then
address. A decoy key given to one address and used from another links both.

Then ask the question that matters: **what did this client reach before we
noticed?** Search the 24 hours before the first alert for successful
requests on real routes.

## Load the rules for their platform

| Platform | Load |
| --- | --- |
| Elastic | `references/rules-elastic.md` |
| Splunk | `references/rules-splunk.md` |
| Microsoft Sentinel or Defender | `references/rules-microsoft.md` |
| Cloudflare, AWS WAF, or another WAF | `references/rules-waf.md` |
| Datadog, CloudWatch, Grafana, Sigma, a database, or nothing yet | `references/rules-other.md` |

Run each rule over past logs before it alerts anyone. Field names differ
between setups, so check them against a real event first. Tell the user if
a rule returned nothing because a field was missing.
