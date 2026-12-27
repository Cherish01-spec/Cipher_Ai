import { request } from "./client";
const post = (action, body) =>
  request("/auth/" + action, { method: "POST", body });
export const authApi = {
  mode: (signal) => request("/auth/mode", { signal }),
  loginDemo: () =>
    request("/auth/demo/login", {
      method: "POST",
      signal: AbortSignal.timeout(15000),
    }),
  heartbeat: (signal) => request("/chat/heartbeat", { method: "POST", signal }),
  avatar: (name) =>
    request("/chat/avatar/" + encodeURIComponent(name), {
      method: "PUT",
      signal: AbortSignal.timeout(10000),
    }),
  lookupAccount: (query) => post("lookup", { query }),
  requestOtp: (email, name = "") => post("request-otp", { email, name }),
  verifyOtp: (email, otp) => post("verify-otp", { email, otp }),
  logout: () => post("logout"),
};
