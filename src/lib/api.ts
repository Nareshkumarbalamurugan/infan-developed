// src/lib/api.ts
const API_BASE = "http://localhost:5001/api"; // Change if deploying

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`,
    {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    }
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// Create payment order
export function createOrder(data: { amount: number; creatorId: string; notes?: any }) {
  return apiFetch("/payment/order", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Withdraw payout
export function withdrawPayout(data: { creatorId: string; fundAccountId: string; amount: number }) {
  return apiFetch("/payout/withdraw", {
    method: "POST",
    body: JSON.stringify(data),
  });
}
