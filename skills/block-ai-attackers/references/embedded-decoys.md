# Decoys inside the application

A decoy is a route, record, field, or key that nothing real uses. An
attacker who finds it will try it, and that tells you they are there.
Built into the user's own API, it sits where the attack happens and looks
like everything around it.

## Why these must be unique

AI agents take bait. They also learn. One copy of ARTEX already tells its
agents to leave when they see signs of a honeypot.

To avoid a decoy being caught:
- **Never copy an example from this file.** Everything here is a pattern.
- **Don't trust your own creativity.** AI models asked for something
  original pick the same few ideas. Avoid `/admin/keys`,
  `/internal/backup`, `/api/v1/admin/export`, `/debug`, people called John
  Doe or Sarah Chen, and companies called Acme.
- **Take words from this application, and let a random source choose.**

## Design them

**1. Collect the local style.** List real route names, nouns, ID formats,
error bodies, headers, pagination, token formats, and dates.

**2. Write at least 12 candidates** across 4 or more rows of this table,
using that vocabulary.

| Kind | Pattern | What a touch means |
| --- | --- | --- |
| Unlisted route | A plausible sibling of a real route, named only in an API description or script bundle | Someone is reading the map |
| Older version | A retired version of a real endpoint that still answers | Testing for weaker checks |
| Neighbor's record | An ID in the right format that belongs to an invented customer | Trying to read other customers' data |
| Extra field | A privileged field that an API description lists and the server ignores and records | Trying to gain rights |
| Planted key | A key in a config file, script bundle, or sample that opens only decoys | Someone found and used a secret |
| Leaky file | An old log, build list, or sample configuration, outside the API, that mentions another decoy | Following clues, not guessing |
| Crawl rule | A path that only `robots.txt` mentions | Reading the file to find targets |
| Invented export | A list of made-up records, page after page | Collecting data in bulk |
| Declared client | A decoy API that demands the caller's name and version before it answers | Agents often name their own model or tool |
| Agent tool | If the user runs an MCP server: a tool real clients are never told about | Probing the agent interface |
| Dormant account | An account nobody uses, with no rights | Password guessing or stolen data |

**3. Draw 3 to 5 at random** with the system's random source, not by
choosing favorites. Take them from at least 3 rows, and draw where each
clue goes too. Draw again until the set can form a chain.

**4. Chain them.** One decoy holds the clue to the next: an API description
names a route, its answer mentions a job, and the job's log holds a key.
Each step filters out accidents. Two things decide whether it works:

- **The first step needs no account,** or an outsider only ever sees "sign
  in" and the chain never starts. If every API route needs a key, start
  with a file outside the API.
- **If the API description is public, real customers read it.** Describe
  the decoy as internal or retired there, and keep it out of client
  libraries and written guides.

**5. Show the user the set** and why each fits. Search the code, client
libraries, documentation, and logs to confirm nothing real touches it.

**6. Write a private record** of every decoy: location, planted date,
owner, and alert. Keep it out of the main repository, because some tools
read source code. In the code, use neutral names, load the paths key,
and event names from secret configuration, and avoid comments that say
"honeypot".

## Make them believable

These give decoys away:

- **A key handed to a stranger.** No real API gives a working key to a
  caller without one, least of all beside the address where it works. Put
  it where leaks happen, such as an old log or a sample configuration,
  as a fake comment in HTML with a "TODO" to remove it, among several similar
  files/APIs/URLs that leak nothing, etc.
- **A key that works only in the trap.** Give it an invented customer. Real
  routes recognize it before any real lookup, then answer with that
  customer's invented data or the usual "not allowed". An ordinary
  customer's key gets the same "not allowed" on decoys. If the API has no
  such answer, add one and use it for both.
- **An error that gives directions.** Put clues in data, not in refusals.
- **Different rules from its neighbors:** open without a key but closed with
  one, listed in the API description while its sibling isn't, or a
  documented list that demands an unexplained field.
- **Data that doesn't fit:** IDs that no other answer knows, two routes that
  disagree about one record, or a key that became valid today.

Also:

- Use the same router, headers, and error format as real routes. Check
  that decoys take as long: writing the event can slow them down, so write
  it after answering, and cap the events waiting for each client.
- **Same question, same answer.** Compute invented data from a secret and
  the request instead of random values at each call.
- Make the data uneven: gaps, old records, different lengths, recent dates.
- Never let the attacker finish. Give the next clue, not a prize.

**Test it before going live.** Capture real and decoy routes with no key,
an ordinary key, and the decoy key. Shuffle them, and remove anything the
test setup added. Ask a fresh agent how likely each route is to be a
honeypot and why. Fix what it names and ask another fresh agent. If you
can't start one, tell the user this step is still open.

Decoys help even if they fail this test: the first touch raises the alert.
Being believable decides how long the attacker stays.

## Keys that identify who took them

Give each visitor a different key, so its use shows where it was taken and
links the thief's addresses. This one stays the same for a visitor and can
be recognized without a database lookup. Adapt the format to the
application's real keys:

```python
import hashlib
import hmac


def _code(secret: bytes, text: str) -> str:
    return hmac.new(secret, text.encode(), hashlib.sha256).hexdigest()[:16]


def mint(secret: bytes, prefix: str, place: str, visitor: str) -> tuple[str, str]:
    """A decoy key and its ID. Log the ID with the visitor and place."""
    key_id = _code(secret, f"id|{place}|{visitor}")
    return f"{prefix}{key_id}{_code(secret, f'seal|{key_id}')}", key_id


def recognize(secret: bytes, prefix: str, value: str) -> str | None:
    """The ID of a decoy key, or None for anything else."""
    if not value.startswith(prefix):
        return None
    key_id, seal = value[len(prefix) :][:16], value[len(prefix) :][16:]
    expected = _code(secret, f"seal|{key_id}")
    return key_id if hmac.compare_digest(seal.encode(), expected.encode()) else None
```

Check for decoy keys before the normal key check, and never
let them reach real data. Pages served from a cache give every visitor the same key,
so plant per-visitor keys only in answers that aren't cached.

## Invented data

- People, customers, and companies must be made up. Never start from real
  records, even altered ones.
- Reserve invented IDs so the application never gives one to a real record.
- Email addresses and links use a domain the user owns. Never point to
  someone else's system or a private network address.
- Show only the last four digits of cards and accounts.
- Don't accept uploads or store what the visitor sends.

## Safety rules for the code

- **Nothing behind it.** Apart from the normal key check, a decoy never
  reads the real database, calls   another service, runs a command, or
  fills a template with the visitor's text. It can't become a real hole.
- **It never grants anything.** A decoy key or account opens only decoys.
- **Limits:** cap answer size, pages, and requests open at once. Don't make
  a worker sleep. See `responses.md` for slow answers.
- **One switch** turns every decoy off without a deployment.
- **Keep real people out.** Don't link decoys on pages people see. Keep them
  out of the sitemap, public documentation, and client libraries. A link
  hidden in a page must also be hidden from keyboards and screen readers,
  and marked `nofollow`.
- **Don't ban for a request another site could cause.** See "Ban" in
  `responses.md`.

## Decide what happens on a touch

Banning at the first touch shows the attacker which path was the trap.

- **Log:** Most sensibly, log the detection in the monitoring system of
  choice. Let the user know how to set up observability to match. Use
  sensible log structures/prefixes to allow for easy filtering.
- **Mislead:** keep the decoys answering, and give the client stricter
  limits on real routes that look like ordinary refusals.
- **Ban:** wait for the second step or a strong signal if the user agrees.
  Then refuse everywhere, decoys included. A decoy that still answers
  while the rest of the site refuses gives itself away.
- **A real customer's key touches a decoy:** alert, but don't ban at the
  first step. It may be a curious developer, or their key may be stolen.
  Ask the user to contact them.

If a decoy key was planted somewhere private, its use means that place was
read. Treat that as a break-in, not a probe.

## Keep them fresh

Draw a new set every few months, after a booked test, and whenever one is
named in public. Retire the old one slowly: keep alerting on it for 90
days, because stolen data is often used late.
