import { Loading } from "../../../shared/components/Loading";
import { PasswordLoginForm } from "./PasswordLoginForm";
import { useEffect, useState, type FormEvent } from "react";
import { useSession } from "../useSession";
import { requestLoginLink } from "../api";
import { NameField } from "./NameField";
import { ErrorNotice } from "../../../shared/components/ErrorNotice";
import { getErrorMessage } from "../../../shared/utils/errors";

export function LoginForm({ returnTo = "/" }: { returnTo?: string }) {
  const { passwordLoginEnabled, ready, sessionError, retrySession } =
    useSession();
  const [emailLink, setEmailLink] = useState(false);
  if (!ready) return <Loading />;
  if (sessionError)
    return (
      <div className="login-form" aria-labelledby="login-form-title">
        <h2 id="login-form-title">No pudimos cargar las opciones de ingreso</h2>
        <ErrorNotice message={sessionError} />
        <button type="button" className="primary" onClick={retrySession}>
          Reintentar conexión
        </button>
      </div>
    );
  if (!passwordLoginEnabled) return <EmailLinkForm returnTo={returnTo} />;
  return (
    <>
      {emailLink ? (
        <EmailLinkForm returnTo={returnTo} />
      ) : (
        <PasswordLoginForm returnTo={returnTo} />
      )}
      <button
        type="button"
        className="auth-method-switch"
        onClick={() => setEmailLink((value) => !value)}
      >
        {emailLink ? "Usar email y contraseña" : "Usar enlace por correo"}
      </button>
    </>
  );
}

function EmailLinkForm({ returnTo }: { returnTo: string }) {
  const { person, ready } = useSession();
  const [name, setName] = useState(person?.name ?? "");
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [localMail, setLocalMail] = useState(false);
  const [retryAt, setRetryAt] = useState(0);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!retryAt) return;
    const update = () =>
      setSeconds(Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [retryAt]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !ready || seconds > 0) return;
    setPending(true);
    setError("");
    try {
      const result = await requestLoginLink(name, email, returnTo);
      setSent(true);
      setLocalMail(result.localMail);
      setRetryAt(Date.now() + 60_000);
      setSeconds(60);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setPending(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className="login-form"
      aria-labelledby="login-form-title"
    >
      <div className="auth-form-heading">
        <span className="auth-section-icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="5" width="18" height="14" rx="3" />
            <path d="m3 7 9 6 9-6" />
          </svg>
        </span>
        <h2 id="login-form-title">
          {sent ? "Revisá tu correo" : "Entrá con tu correo"}
        </h2>
        <p className="muted">
          Te mandamos un enlace de acceso de un solo uso. No necesitás
          contraseña.
        </p>
      </div>
      {person && !person.email && (
        <p className="auth-notice">
          Vinculá esta sesión a tu correo para conservar tus partidos y acceder
          desde otros dispositivos.
        </p>
      )}
      <fieldset className="auth-fields" disabled={pending}>
        <NameField name={name} onNameChange={setName} />
        <label>
          Tu correo
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setSent(false);
            }}
            placeholder="vos@ejemplo.com"
          />
        </label>
      </fieldset>
      {sent && (
        <div className="auth-notice" role="status">
          <p>
            {localMail
              ? "Se generó un correo de prueba. No se envió a tu casilla."
              : `Enviamos el enlace a ${email}. Revisá también la carpeta de spam.`}
          </p>
          <p>
            Abrilo en este navegador. Vence en 10 minutos y se usa una sola vez.
          </p>
          {localMail && (
            <p>
              Para leerlo, ejecutá <code>npm run mail:latest</code> en el
              proyecto.
            </p>
          )}
        </div>
      )}
      <ErrorNotice message={error} />
      <button className="primary" disabled={pending || !ready || seconds > 0}>
        {pending
          ? "Preparando enlace…"
          : seconds > 0
            ? `Podés pedir otro en ${seconds}s`
            : sent
              ? "Pedir otro enlace"
              : "Recibir enlace de acceso"}
        {!pending && seconds === 0 && (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14m-5-5 5 5-5 5" />
          </svg>
        )}
      </button>
      <p className="help">
        Tu correo no se muestra en las listas públicas de participantes. Si ya
        tenés cuenta, conservás tu nombre.
      </p>
    </form>
  );
}
