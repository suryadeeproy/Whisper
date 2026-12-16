const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    // no body
  }

  if (!res.ok) {
    const message = data?.error || `Request failed (${res.status})`;
    throw new Error(message);
  }

  return data;
}

export const api = {
  createRoom: (payload) =>
    request("/api/rooms", { method: "POST", body: JSON.stringify(payload) }),

  getRoom: (code) => request(`/api/rooms/${code}`),

  closeRoom: (code, adminKey) =>
    request(`/api/rooms/${code}`, {
      method: "DELETE",
      headers: { "x-admin-key": adminKey },
    }),

  listFeedback: (code, sort = "new") =>
    request(`/api/rooms/${code}/feedbacks?sort=${sort}`),

  submitFeedback: (code, payload) =>
    request(`/api/rooms/${code}/feedbacks`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  upvote: (code, id) =>
    request(`/api/rooms/${code}/feedbacks/${id}/upvote`, { method: "POST" }),

  deleteFeedback: (code, id, adminKey) =>
    request(`/api/rooms/${code}/feedbacks/${id}`, {
      method: "DELETE",
      headers: { "x-admin-key": adminKey },
    }),

  getStats: (code) => request(`/api/rooms/${code}/stats`),
};

export default api;
