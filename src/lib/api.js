// src/lib/api.js
// Use relative API base for production and local static serving
const API_BASE = "/api";

export async function apiFetch(path, options = {}) {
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
export function createOrder(data) {
  return apiFetch("/payment/order", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Withdraw payout
export function withdrawPayout(data) {
  return apiFetch("/payout/withdraw", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Verify payment and unlock content
export function verifyPayment(order_id) {
  return apiFetch("/payment/verify-payment", {
    method: "POST",
    body: JSON.stringify({ order_id }),
  });
}
