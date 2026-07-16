export async function safeFetchJson(response: Response) {
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    try {
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || `Server returned error status ${response.status}`);
      }
      return data;
    } catch (e: any) {
      if (e && e.message && (e.message.includes("Server returned") || e.message.includes("Error") || !e.message.includes("JSON"))) {
        throw e;
      }
      try {
        const text = await response.text();
        throw new Error(text || "Response was not valid JSON");
      } catch (_) {
        throw new Error("Response was not valid JSON and could not be read as text");
      }
    }
  }

  const text = await response.text();
  // Strip HTML tags for clean error tracing
  const cleanText = text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const truncatedText = cleanText.length > 120 ? cleanText.substring(0, 120) + "..." : cleanText;

  if (!response.ok) {
    throw new Error(`Server returned error status ${response.status}: ${truncatedText || "Unknown error occurred"}`);
  } else {
    throw new Error(`Server responded with non-JSON format: ${truncatedText || "Empty response"}`);
  }
}
