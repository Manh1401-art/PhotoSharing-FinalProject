export default async function fetchModel(url, options = {}) {
  const response = await fetch("/api" + url, {
    ...options,
    credentials: "same-origin",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !options.signal?.aborted)
      window.dispatchEvent(new Event("signed-out"));
    throw new Error(
      typeof data === "string"
        ? data
        : data?.error || "Request failed (" + response.status + ")",
    );
  }
  if (data === null) throw new Error("Cannot reach the photo server.");
  return data;
}
export function post(url, data = {}) {
  const file = data instanceof FormData;
  return fetchModel(url, {
    method: "POST",
    headers: file ? {} : { "Content-Type": "application/json" },
    body: file ? data : JSON.stringify(data),
  });
}
