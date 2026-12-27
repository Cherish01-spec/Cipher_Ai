export const personalSceneKey = "cipher_personal_scene";
const keys = {
  token: "cipher_auth_token",
  name: "cipher_user_name",
  email: "cipher_user_email",
};
// Carry existing sessions and the selected model across the rebrand once.
export function migrateStorage() {
  for (const key of [...Object.values(keys), "cipher_model"]) {
    const previous = key.replace("cipher_", "nexus_");
    const value = localStorage.getItem(previous);
    if (value === null) continue;
    if (localStorage.getItem(key) === null) {
      localStorage.setItem(
        key,
        key === keys.email && value === "demo@nexus.invalid"
          ? "demo@cipher.invalid"
          : value,
      );
    }
    localStorage.removeItem(previous);
  }
  localStorage.removeItem("nexus_theme");
}

export function readSession() {
  const visitor = sessionStorage.getItem("cipher_visitor");
  if (visitor) return JSON.parse(visitor);
  const user = Object.fromEntries(
    Object.entries(keys).map(([name, key]) => [
      name,
      localStorage.getItem(key),
    ]),
  );
  return user.token ? user : null;
}
export function saveSession(user) {
  sessionStorage.removeItem("cipher_visitor");
  if (user?.token?.startsWith("visitor.")) {
    sessionStorage.setItem("cipher_visitor", JSON.stringify(user));
    return;
  }
  for (const [name, key] of Object.entries(keys)) {
    if (user) localStorage.setItem(key, user[name]);
    else localStorage.removeItem(key);
  }
}
