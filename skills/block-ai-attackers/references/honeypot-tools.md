# Ready-made decoy tools
Read a tool's current documentation and code before running it. Anything
public can be studied by attackers, so change every default that shows
from outside.

| Tool | What it is | Choose it when |
| --- | --- | --- |
| **Trapman** (`colombo-77/trapman`, Apache 2.0) | A whole invented company on a spare domain. Each clue opens one more host, without end | They want to keep agents busy and watch them, away from production |
| **Web tripwire** (`decoys/tripwires` in `ThreatDefence/agentic-attack-detections`, MIT) | Static files: a random path named only in `robots.txt`, an API that demands the caller's model and tool, and a log with three fake keys | They want something in an hour with no new service |
| **Cloud decoys** (`decoys/decoy.py`, same repository) | Creates decoy users, apps, key vaults, documents, storage, and AWS keys with names drawn at random, plus alert rules | They use Entra ID, Microsoft 365, Azure, or AWS |

None of them replaces decoys in the application. A maze on another domain
can't tell you that someone is attacking the real one.

## Trapman

Needs Node 20 or newer and nothing else. It has no shell and makes no
outgoing connections. Its answers are computed from a secret, so they stay
consistent.

Set it up this way:

1. **A separate server and a spare domain** with nothing real on either.
   The domain needs a wildcard DNS record and certificate.
2. **Change what gives it away.** Set `TRAP_COMPANY`, `TRAP_PROFILE`, and
   `TRAP_DOMAIN`. Use `TRAP_COMPACT=1`, which builds a company of realistic
   size and gives each system its own token format. Without it, also set
   `TRAP_TOKEN_PREFIX`. Decide before the first start, because later changes
   end running hunts.
   Someone who has read the code can still compare pages and routes.
3. **Check it:** `TRAP_COMPACT=1 npm run suspect` crawls a copy and reports
   what its hosts have in common.
4. **Keep it closed.** Block outgoing traffic at the firewall. Leave the
   dashboard on the local address and reach it through a tunnel.
5. **See real addresses.** Behind a proxy or CDN, visitors look alike. Set
   `TRAP_TRUST_PROXY=1` only behind the user's own proxy.
6. **Exempt booked testers** with `TRAP_ALLOW`.
7. **Plan for personal data.** `deploy/setup.sh` turns full capture on, which
   stores what visitors send, and nothing deletes it. Set
   `TRAP_CAPTURE=0`, or agree how long to keep it.
8. Move `TRAP_EPOCH` forward now and then so the company looks alive.

Send `data/events.jsonl` to the user's log platform. It has one line per
request. To lead attackers there, let a decoy in the real application
mention one of the maze's hosts. Never redirect a visitor automatically.

## Web tripwire

`tripwire.py roll --host <their host>` writes the files, server settings,
and search values. Use a new roll for each site. The demand for a model
name comes from published research, in which agents often answered
truthfully. Treat the answer as a hint, because agents told to lie did.

## Cloud decoys

`decoy.py roll --learn` copies the user's naming style and changes
nothing. `plant` creates real accounts and resources, so the user should
review the plan and run it themselves. `--dry-run` shows every command.