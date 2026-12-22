# 12. A server, on the loop the app already runs

`Http.Server` is a listener in the process: a form can be open while it answers,
and a console project stays alive while one is running. It is for a local API, a
webhook receiver, a small dashboard — not for being the public face of a service
(that is Caddy's job, below).

```js
const srv = Http.Server({ Host: "local", Port: 0 });  // 0 is ephemeral
srv.Request = (req) => {
    if (req.Path === "/health") { req.Answer(200, "ok"); return; }
    req.Answer(404, "not here");
};
srv.Start();
Console.WriteLine(srv.Url);        // http://127.0.0.1:<port>/
```

`Port: 0` asks the system for one; read `Url` (or `Port`) back after `Start`.
`Host: "local"` is loopback only and the default; `"any"` is an explicit word,
because opening a port to the network is something somebody typed. A console
project with a server does not exit on its own; `Stop()` is how it ends.

## A page and a live socket on one port

`Request` runs first for every request, including an upgrade. Answer it — `401`,
`404`, the page — or **return without answering** and an `Upgrade: websocket`
goes to the `WebSocket` handler. Any other unanswered request is a `500`. A
Bintana client refused that way gets `OnError` with `Kind: "Handshake"` and the
answer in `Status` (`401`, `404`…), so it can tell a gate from a server that is
not there (`"Refused"`, `Status` `0`).

```js
const srv = Http.Server({ Host: "local", Port: 0 });
const TOKEN = Random.Bytes(16).ToHex();

srv.Request = (req) => {
    if (String(req.Headers["upgrade"] || "").toLowerCase().includes("websocket")) {
        if (req.Path.indexOf("/live/") === 0) return;   // hand it to WebSocket
        req.Answer(404, "no socket here");
        return;
    }
    if (req.Path === "/") { req.Answer(200, page, { ContentType: "text/html" }); return; }
    req.Answer(404, "not here");
};

srv.WebSocket = (ws) => {
    if (!ws.Url.endsWith("/" + TOKEN)) { ws.Close(1008, "forbidden"); return; }
    ws.OnMessage = (bytes, isText) => ws.Send(bytes, isText);
};
srv.Start();
```

Only the `websocket` token is handed off. `h2c` and custom upgrades are ordinary
requests this server cannot switch; answer them or let the `Request` handler
refuse them. A browser's `WebSocket` constructor cannot set an `Authorization`
header, so the token goes in the path, written into the page: another site's
page cannot read ours, so it cannot open the socket. **It is not a login** —
whoever can load the page has it; put `Auth` on the server, or a proxy in
front, for that. On the server side the socket also carries the handshake's
`Headers`, `Query` and `Origin`, and `Protocol` is the selected subprotocol:

```js
srv.WebSocketOrigin = "https://dash.example.com";   // read at Start
srv.WebSocketProtocols = ["chat"];                  // read at Start
srv.WebSocketKeepalive = 30;                        // seconds, 0 off
srv.WebSocket = (ws) => {
    if (ws.Query.token !== TOKEN && ws.Headers["x-token"] !== TOKEN) {
        ws.Close(1008, "forbidden");
        return;
    }
    ws.OnMessage = (bytes, isText) => ws.Send(bytes, isText);
};
```

`WebSocketOrigin` and `WebSocketProtocols` are fixed at `Start`; assigning them
while running is refused. `WebSocketKeepalive` applies to connections made after
the assignment and keeps a quiet dashboard alive through a proxy.

## TLS, client certificates, and a Unix socket

`Tls: { Cert, Key }` turns the server into `https`/`wss`. `ClientCA` asks for a
client certificate and verifies its chain against that CA;
`RequireClientCert` makes one mandatory and needs the CA. The Bintana client
presents one with `Tls: { ClientCert }` — a PEM with the certificate **and its
private key**; `Ca`/`Cert` remain what the server is trusted against.

```js
srv.Tls = { Cert: "certs/server.crt", Key: "certs/server.key",
            ClientCA: "certs/clients.crt", RequireClientCert: true };
```

`SocketPath` listens on a Unix socket instead of `Host`/`Port`, and `Url` reads
`unix:<path>`; `Stop` removes the file, and a file a crash left behind is
cleared at the next `Start` (a live server's socket, or a file that is not a
socket, is refused). It is Unix only: `Start` refuses it on Windows. A client
reaches it with the same option — the URL still names the request:

```js
const local = Http.Client({ SocketPath: "/run/myapp/http.sock" });
local.Get("http://localhost/health", (r) => Console.WriteLine(r.Status));
```

The same client speaks to any HTTP service on a socket, Docker's
`/var/run/docker.sock` among them. A path is at most 107 bytes; a longer one
is refused rather than cut.

## What this server is not

It is HTTP/1.1 and WebSocket over it. For a public origin, HTTP/2 and HTTP/3,
compression, rate limits, static files, or a protocol upgrade this server does
not implement, put Caddy or nginx in front and bind the app to loopback. The
proxy terminates TLS and the new protocols; the app keeps answering h1 and the
socket. A single JS loop is what it is: keep handlers short, use `req.Hold()`
for something that has to wait, and do not put a slow `…Wait` inside a handler —
it freezes the loop the server answers on.

`Allow` takes exact addresses or CIDR blocks; `Auth` is Basic over the whole
server; `MaxBody` is the request ceiling (1 MiB unless told). Those are the
edges of the embedded server; the application still owns its routes, its
tokens and its permissions.

## An agent's port: the `mcp` library

When the client is a coding agent rather than a browser, the protocol is MCP,
and the `mcp` library speaks it over this same server. The application names
`"mcp"` in `uses` and publishes **its own functions** as tools; nothing else
of it is reachable:

```js
if (Application.Arguments.includes("--mcp")) {      // when to listen is the app's
    const token = Random.Bytes(16).ToHex();
    this.mcp = new McpServer({ Name: "notes", Version: Application.Version, Token: token });
    this.mcp.Tool("notes_add", "Adds a note and shows it",
        { type: "object", required: ["title"], properties: { title: { type: "string" } } },
        (args) => this.add(args.title),
        { Title: "Add a note", Destructive: false });
    this.mcp.Start(0);
    Logger.Info(`MCP: ${this.mcp.Url}, Authorization: Bearer ${token}`);
}
```

The arguments are checked against the schema before the handler runs, and a
call that does not fit is an error naming the argument; the fifth argument
says what kind of tool it is (`ReadOnly`, `Destructive`, `Title` ...), which a
client uses to decide what to ask the person first. What a handler returns is the answer, and what it throws is an error the model
reads, so throw a sentence that says what to send instead. A plain object returned
is also `structuredContent`, and `McpServer.Image(bytes)` answers a picture. It runs on the loop
like any handler here, so a tool that has to wait holds its call, as `req.Hold()`
does above: the handler's second argument is an `McpCall`, `call.Hold()` lets it
return, and `call.Answer(value)` or `call.Fail(error)` answers from the
callback -- an `Exec.Run`'s `onExit`, a `Task`'s `Done`. A held call gives up
after 30 s unless `Hold(ms)` says otherwise.

A request from a web page (`Origin`) or through a name
that is not loopback is refused before the token is read, which is what makes
a loopback port safe from the person's own browser. The library stops there:
when to listen, the port, where a token is kept and what the person is shown
are the application's to decide. Listen only when asked, and give a token
whenever the tools change data. A **console tool** (a `main`) is launched by the client as a command instead,
and `server.Serve()` is its transport: one message a line on stdin, one
answer a line on stdout, until stdin ends -- so nothing else may go to stdout,
and a tool answers by returning. The page is
[`llm/mcp.md`](https://github.com/getbintana/bintana-docs/blob/main/docs/llm/mcp.md)
in `bintana-docs`.
