import { Navigate, useSearchParams } from "react-router-dom";
import { LoginForm } from "../features/session/components/LoginForm";
import { useSession } from "../features/session/useSession";
import { Loading } from "../shared/components/Loading";
export function LoginPage() {
  const [params] = useSearchParams();
  const { person, ready, passwordLoginEnabled } = useSession();
  const requested = params.get("volver") ?? "/";
  const returnTo = /^(\/|\/partidos\/(nuevo|[a-f0-9-]{36}))$/.test(requested)
    ? requested
    : "/";
  if (!ready) return <Loading />;
  if (person?.email)
    return <Navigate to={returnTo === "/" ? "/partidos" : returnTo} replace />;
  return (
    <>
      <div className="auth-login-layout">
        <section className="auth-story" aria-labelledby="login-title">
          <p className="auth-kicker">MENOS MENSAJES. MÁS JUEGO.</p>
          <h1 id="login-title">
            Tu gente. <br />
            Tu partido. <br />
            Tu lugar.
          </h1>
          <p>
            Organizá el encuentro o confirmá que vas.
            {passwordLoginEnabled
              ? " Entrá con tu cuenta de prueba."
              : " Sin contraseñas que recordar."}
          </p>
          <div className="auth-court" aria-hidden="true">
            <div>
              <span />
            </div>
          </div>
        </section>
        <section className="auth-panel" aria-labelledby="login-form-title">
          <LoginForm returnTo={returnTo} />
        </section>
      </div>
      <aside
        className="trial-access-notice"
        aria-labelledby="trial-access-title"
      >
        <h2 id="trial-access-title">Acceso de prueba.</h2>
        <p>
          La aplicación todavía no está abierta al público. Este acceso está
          destinado a las cuentas habilitadas para pruebas.
        </p>
      </aside>
    </>
  );
}
