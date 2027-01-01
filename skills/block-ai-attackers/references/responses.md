# Ban, tarpit, and throttle

You know how to configure the user's proxy, CDN, or framework. This file
has what usually goes wrong. Use the product's current documentation for
syntax, and begin in its count, log, or simulate mode.

## Put each response in the right place

| Response | Best place | Avoid |
| --- | --- | --- |
| Throttle | The edge for addresses, the app for accounts and tokens | Address limits alone |
| Ban | The CDN or WAF, then the proxy, then a shared store the app checks | The server's firewall when a CDN is in front: it would block the CDN |
| Tarpit | An event-driven server or a separate small service | App workers or threads, and anything behind a CDN |
| Mislead | The decoy routes in the app | Real routes |

## The client's address

- Trust only the address set by the user's own proxy. Attack tools change
  `X-Forwarded-For`, `X-Real-IP`, `CF-Connecting-IP`, and `True-Client-IP`
  on purpose.
- Before any ban, prove that two people on different networks show up as
  different addresses. If not, one ban blocks everyone.
- For IPv6, count and ban the /64 network, not one address.
- If the server also answers on its own address, attackers can go around the
  CDN.

## Ban

- Every ban expires, and returns cost more: double it each time, up to the
  limit the user chose.
- Ban the session and token along with the address. Agents change address
  within minutes and keep the rest. A customer's API key is different:
  banning it cuts off the whole customer, so alert a person instead.
- **Another site can send your visitors to a bad address** with a link or a
  hidden image, and get them banned. When `Sec-Fetch-Site` is `cross-site`,
  record and alert, but don't count that request toward a ban. Attackers can
  send the header too, so their other requests still count.
- **Keep the visitor's text out of anything that decides a ban.** If a tool
  such as fail2ban reads a log line that contains the path or user agent,
  an attacker can write a line that bans someone else. Give it a separate
  log with only the time, address, signal, and status.
- Check exemptions first. Tests have an end date. Permanent ones have a
  review date that reminds the owner and never starts blocking by itself.
- Never lock an account because of failed sign-ins. Attackers use that to
  lock real people out.
- Know whether bans survive a restart and reach every worker process, and
  test both unban and off.
- A ban at the proxy may not affect connections that are already open.

## Tarpit

The aim is to cost the agent more than it costs you. Slow answers waste
its time. Endless consistent content also uses up its model budget, which
is why a good decoy beats a slow connection.

- **Slow answers:** send a few bytes every second or two. ARTEX's page
  reader gives up after 30 seconds and PentAGI's commands after 120, so
  waiting longer gains little.
- **Prove the cap.** In a test environment, fill the tarpit and check that
  normal pages are as fast as before.
- Use it only for clients you would otherwise ban. Never for search
  engines or a supporting signal.
- Behind a CDN, the CDN waits while your server pays. Use its block,
  challenge, or own decoy feature.

## Throttle

- Limit by account, token, and session as well as address. Cover every
  route, because agents blocked at one sign-in page try another.
- Add tighter limits for sign-in, sign-up, password reset, search, export,
  and anything that sends email or calls a paid AI model.
- Keep counters in a shared store with an expiry. Counters in memory reset
  at each deployment and differ between servers.
- For repeated sign-ins, answer early tries with 429 and `Retry-After`
  after a growing delay. Don't sleep in the request.
- Look at the user's own logs to set limits: start above the busiest real
  client, not at a number from a guide.

## Challenges

They stop simple scripts and break API clients. Use them on pages for
people only. Agents with a browser may pass.

## Give attackers less to learn from

- Return one plain error to outsiders and keep details in the logs. Agents
  use error text to fix their next try.
- Answer the same way whether or not an account exists.
- Remove source maps and internal API descriptions from public sites,
  unless one is a decoy.
- For a signed-in customer, ask for MFA again or pause exports before
  ending the session.
