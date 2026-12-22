
const API_BASE_URL = "http://localhost:5000/api";

// Get JWT token from browser storage
export function getToken() {
  return localStorage.getItem("chat_token");
}

// Save JWT token after login
export function saveToken(token) {
  localStorage.setItem("chat_token", token);
}

// Remove JWT token during logout
export function removeToken() {
  localStorage.removeItem("chat_token");
}

// Reusable API request function
export async function apiRequest(endpoint, options = {}) {
  const token = getToken();

  const headers = {
    ...(options.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" }),
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

const data = await response.json().catch((error) => ({
  message: error.message
})); 

  if (!response.ok) {
    throw new Error(
      data.message || `Request failed with status ${response.status}`
    );
  }

  return data;
}
