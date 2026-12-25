const http = require("node:http");
let registered = false, confirmed = false, booking = null;
const session = request => /(?:^|;\s*)__Host-SangRental\.Customer=synthetic(?:;|$)/.test(request.headers.cookie ?? "");
const csrf = request => /(?:^|;\s*)__Host-SangRental\.Antiforgery=synthetic(?:;|$)/.test(request.headers.cookie ?? "") && request.headers["x-csrf-token"] === "synthetic-csrf";
const json = (response, status, value) => { response.writeHead(status, { "content-type": "application/json" }); response.end(JSON.stringify(value)); };
http.createServer(async (request, response) => {
  const url = new URL(request.url, "http://localhost:3146");
  if (url.pathname === "/auth/csrf") {
    response.setHeader("Set-Cookie", "__Host-SangRental.Antiforgery=synthetic; Secure; HttpOnly; SameSite=Strict; Path=/");
    return json(response, 200, { requestToken: "synthetic-csrf" });
  }
  if (request.method === "POST" && !csrf(request)) { response.writeHead(400); return response.end(); }
  if (url.pathname === "/api/customer/auth/register") { registered = true; response.writeHead(202); return response.end(); }
  if (url.pathname === "/api/customer/auth/confirm") { confirmed = registered; response.writeHead(confirmed ? 204 : 400); return response.end(); }
  if (url.pathname === "/api/customer/auth/login") {
    if (!confirmed) { response.writeHead(401); return response.end(); }
    response.setHeader("Set-Cookie", "__Host-SangRental.Customer=synthetic; Secure; HttpOnly; SameSite=Strict; Path=/");
    response.writeHead(204); return response.end();
  }
  if (url.pathname === "/api/customer/auth/logout") {
    response.setHeader("Set-Cookie", "__Host-SangRental.Customer=; Max-Age=0; Secure; HttpOnly; SameSite=Strict; Path=/");
    response.writeHead(session(request) ? 204 : 401); return response.end();
  }
  if (url.pathname === "/api/customer/auth/session") return session(request) ? json(response, 200, { username: "test-customer" }) : (response.writeHead(401), response.end());
  if (url.pathname === "/api/customer/bookings") return session(request) ? json(response, 200, { items: booking ? [booking] : [], hasNext: false }) : (response.writeHead(401), response.end());
  if (url.pathname === "/api/bookings") {
    if (!session(request)) { response.writeHead(401); return response.end(); }
    let body = ""; for await (const chunk of request) body += chunk;
    const data = JSON.parse(body);
    booking = { id: data.requestId, modelName: "Xe giả lập", pickupUtc: data.pickup, returnUtc: data.return, status: "Held", totalAmount: 300000 };
    return json(response, 200, { status: "Held", expiresAtUtc: "2030-01-01T01:00:00Z", rentalAmount: 300000, discountAmount: 0, deliveryFee: 0, totalAmount: 300000, dueNow: 100000, dueAtPickup: 200000, paymentReference: "TEST", qrUrl: null });
  }
  response.writeHead(404); response.end();
}).listen(3146, "127.0.0.1", () => console.log("Synthetic API ready on loopback."));
