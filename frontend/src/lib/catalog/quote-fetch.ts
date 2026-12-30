export async function fetchQuoteWithSessionFallback(url: string, headers: Headers, hasCustomerCookie: boolean): Promise<Response> {
  const fetchQuote = (requestHeaders: Headers) => fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000), headers: requestHeaders });
  const response = await fetchQuote(headers);
  if (response.status !== 401 || !hasCustomerCookie) return response;
  // Anonymous quotes never receive the expired customer identity.
  return fetchQuote(new Headers({ Accept: "application/json" }));
}
