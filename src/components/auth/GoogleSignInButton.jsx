import { useEffect, useRef, useState } from "react";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function GoogleSignInButton({
  onCredential,
  buttonText = "signin_with",
  unavailableMessage,
  width = 360,
  clientId = GOOGLE_CLIENT_ID,
}) {
  const button = useRef(null);
  const credentialHandler = useRef(onCredential);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    credentialHandler.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!clientId) {
      setUnavailable(true);
      return undefined;
    }

    let active = true;
    let script = document.querySelector('script[data-google-identity="true"]');
    const onLoad = () => {
      if (!active || !button.current) return;
      if (!window.google?.accounts?.id) {
        setUnavailable(true);
        return;
      }

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          if (!credential || !active) return;
          await credentialHandler.current(credential);
        },
      });
      window.google.accounts.id.renderButton(button.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: buttonText,
        shape: "rectangular",
        width,
        locale: "es",
      });
    };
    const onError = () => {
      if (active) setUnavailable(true);
    };

    if (window.google?.accounts?.id) {
      onLoad();
    } else {
      if (!script) {
        script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        script.dataset.googleIdentity = "true";
        document.head.appendChild(script);
      }
      script.addEventListener("load", onLoad);
      script.addEventListener("error", onError);
    }

    return () => {
      active = false;
      script?.removeEventListener("load", onLoad);
      script?.removeEventListener("error", onError);
    };
  }, [buttonText, clientId, width]);

  return (
    <>
      <div ref={button} />
      {unavailable && <p className="form-error" role="status">{unavailableMessage}</p>}
    </>
  );
}
