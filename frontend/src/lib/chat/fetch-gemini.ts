export async function fetchGemini(url: string, init: RequestInit, fetcher: typeof fetch = fetch): Promise<Response> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetcher(url, { ...init, signal: AbortSignal.timeout(15000) });
      if (attempt === 0 && [502, 503, 504].includes(response.status)) continue;
      return response;
    } catch (error) {
      if (attempt === 1) throw error;
    }
  }
  throw new Error("Gemini request failed");
}
