const USER_SESSION_KEY = "user_lina";

const parseSavedUser = <T>(savedUser: string | null): T | null => {
  if (!savedUser) return null;

  try {
    return JSON.parse(savedUser) as T;
  } catch {
    clearSavedUserSession(false);
    return null;
  }
};

export const getSavedUserSession = <T>() => {
  if (typeof window === "undefined") return null;

  return parseSavedUser<T>(
    localStorage.getItem(USER_SESSION_KEY) || sessionStorage.getItem(USER_SESSION_KEY)
  );
};

// Cookie sesi dibagi antartab. Perubahan identitas harus menggugurkan tampilan lama.
export const SESSION_CHANGE = "lina_session_change";

function clearPrivateState() {
  for (const key of ["pos_customer_name", "pos_session_active", "lina-cart-storage",
    "lina_dismissed_notification_popups", "welcomeToast", "welcomeShown",
    "lina_katalog_kode_orderan", "lina_katalog_kode_orderan_version", "lina_katalog_keranjang"]) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
}

export const saveUserSession = (user: unknown, remember: boolean) => {
  clearPrivateState();
  const storage = remember ? localStorage : sessionStorage;
  const otherStorage = remember ? sessionStorage : localStorage;

  storage.setItem(USER_SESSION_KEY, JSON.stringify(user));
  otherStorage.removeItem(USER_SESSION_KEY);
  localStorage.setItem(SESSION_CHANGE, String(Date.now()));
  window.dispatchEvent(new Event("user_lina_updated"));
};

export const updateSavedUserSession = (user: unknown) => {
  const storage = localStorage.getItem(USER_SESSION_KEY) ? localStorage : sessionStorage;

  storage.setItem(USER_SESSION_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event("user_lina_updated"));
};

export const clearSavedUserSession = (shouldBroadcast = true) => {
  if (typeof window === "undefined") return;

  clearPrivateState();
  localStorage.removeItem(USER_SESSION_KEY);
  sessionStorage.removeItem(USER_SESSION_KEY);
  if (shouldBroadcast) {
    localStorage.setItem(SESSION_CHANGE, String(Date.now()));
    window.dispatchEvent(new Event("user_lina_updated"));
  }
};
