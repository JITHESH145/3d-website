/**
 * Google Identity Services in the browser: loaded only when someone chooses to write
 * a review or moderate, never on a plain visit. It hands back an ID token (the
 * "credential"), which the server verifies (lib/reviews/auth.ts).
 */

type GoogleId = {
  initialize(options: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
    auto_select?: boolean;
    ux_mode?: "popup" | "redirect";
    use_fedcm_for_button?: boolean;
  }): void;
  renderButton(element: HTMLElement, options: Record<string, string | number>): void;
  disableAutoSelect(): void;
};

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleId } };
  }
}

let loading: Promise<GoogleId> | null = null;

function loadGoogle(): Promise<GoogleId> {
  const ready = window.google?.accounts?.id;
  if (ready) return Promise.resolve(ready);
  loading ??= new Promise<GoogleId>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      const id = window.google?.accounts?.id;
      if (id) resolve(id);
      else reject(new Error("Google sign-in did not load."));
    };
    script.onerror = () => {
      loading = null;
      reject(new Error("Google sign-in could not be reached."));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** Draws Google's own "Sign in with Google" button into `element`. */
export async function renderGoogleButton(element: HTMLElement, clientId: string, onCredential: (credential: string) => void) {
  const id = await loadGoogle();
  id.initialize({
    client_id: clientId,
    callback: (response) => {
      if (response.credential) onCredential(response.credential);
    },
    auto_select: false,
    ux_mode: "popup",
    use_fedcm_for_button: true,
  });
  id.renderButton(element, { theme: "filled_black", size: "large", shape: "pill", text: "signin_with", width: 260 });
}

export function signOutOfGoogle() {
  window.google?.accounts?.id?.disableAutoSelect();
}

/** The name in an ID token, for showing who is signed in. The server never trusts this; it verifies the token itself. */
export function nameFromCredential(credential: string) {
  if (credential.startsWith("dev:")) return credential.split(":")[1] ?? "";
  try {
    const part = credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(decodeURIComponent(escape(atob(part))));
    return typeof json.name === "string" ? json.name : typeof json.email === "string" ? json.email : "";
  } catch {
    return "";
  }
}
