// One place that turns any axios error into a friendly message
export function getError(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.request) return "Cannot reach the server. Is the backend running?";
  return "Something went wrong";
}

export const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-PK")}`;

export const STATUSES = ["Received", "Washing", "Drying", "Ironing", "Ready", "Delivered"];

export function loadJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
