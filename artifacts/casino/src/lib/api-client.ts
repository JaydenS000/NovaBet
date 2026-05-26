const getToken = () => localStorage.getItem("token");

async function request<T = unknown>(
  method: string,
  path: string,
  body?: unknown,
): Promise<{ data: T }> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body != null ? JSON.stringify(body) : undefined,
  });

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err: any = new Error((data as any)?.error ?? `HTTP ${res.status}`);
    err.response = { data, status: res.status };
    throw err;
  }

  return { data: data as T };
}

export const apiClient = {
  get: <T = unknown>(path: string) => request<T>("GET", path),
  post: <T = unknown>(path: string, body?: unknown) => request<T>("POST", path, body),
};
