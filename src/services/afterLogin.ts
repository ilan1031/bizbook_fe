// Where to go back to after signing in. Only the AI-app consent page uses it,
// so only that address is ever accepted (no open redirect).
const KEY = "after_login";
const allowed = (path: string | null) => Boolean(path && path.startsWith("/connect-app?"));

export const rememberAfterLogin = (path: string) => {
  try {
    if (allowed(path)) sessionStorage.setItem(KEY, path);
  } catch {
    // Storage is off: the person lands on their usual page instead.
  }
};

export const forgetAfterLogin = () => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing stored.
  }
};

export const takeAfterLogin = (): string | null => {
  try {
    const path = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return allowed(path) ? path : null;
  } catch {
    return null;
  }
};
