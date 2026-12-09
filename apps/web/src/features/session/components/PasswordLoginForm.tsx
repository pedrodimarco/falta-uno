import { useRef, useState, type FormEvent } from "react";
import {
  passwordLoginInput,
  passwordRegisterInput,
} from "@falta-uno/contracts";
import { useSession } from "../useSession";
import { NameField } from "./NameField";
import { ErrorNotice } from "../../../shared/components/ErrorNotice";
import { getErrorMessage } from "../../../shared/utils/errors";

export function PasswordLoginForm({ returnTo }: { returnTo: string }) {
  const { authenticateWithPassword, ready } = useSession();
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const working = useRef(false);
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLDivElement>(null);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (working.current || !ready) return;
    working.current = true;
    setPending(true);
    setError("");
    try {
      const schema = registering ? passwordRegisterInput : passwordLoginInput;
      const parsed = schema.safeParse({
        email,
        password,
        returnTo,
        ...(registering ? { name } : {}),
      });
      if (!parsed.success) throw new Error(parsed.error.issues[0].message);
      await authenticateWithPassword(parsed.data);
      setPassword("");
    } catch (error) {
      setError(getErrorMessage(error));
      queueMicrotask(() => errorRef.current?.focus());
    } finally {
      working.current = false;
      setPending(false);
    }
  }
  return (
    <form
      className="login-form"
      onSubmit={submit}
      aria-labelledby="login-form-title"
    >
      <div className="auth-form-heading">
        <h2 id="login-form-title">
          {registering
            ? "Creá tu cuenta de prueba"
            : "Ingresá con tu contraseña"}
        </h2>
        <p className="muted">
          Usá un email de prueba. No necesitás recibir ni verificar correos.
        </p>
      </div>
      <fieldset className="auth-fields" disabled={pending || !ready}>
        {registering && <NameField name={name} onNameChange={setName} />}
        <label>
          Tu correo
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="jugador1@example.test"
          />
        </label>
        <label>
          Contraseña
          <input
            type={visible ? "text" : "password"}
            name="password"
            autoComplete={registering ? "new-password" : "current-password"}
            required
            minLength={8}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-describedby="password-help"
          />
        </label>
        <p className="help" id="password-help">
          Al menos 8 caracteres.
        </p>
        <button
          className="auth-secondary"
          type="button"
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        </button>
      </fieldset>
      <div ref={errorRef} tabIndex={-1}>
        <ErrorNotice message={error} />
      </div>
      <button className="primary" disabled={pending || !ready}>
        {pending
          ? "Ingresando…"
          : registering
            ? "Crear cuenta de prueba"
            : "Ingresar"}
      </button>
      <button
        className="auth-secondary"
        type="button"
        disabled={pending}
        onClick={() => {
          setRegistering((value) => !value);
          setError("");
          setPassword("");
        }}
      >
        {registering ? "Ya tengo cuenta" : "Crear una cuenta de prueba"}
      </button>
    </form>
  );
}
