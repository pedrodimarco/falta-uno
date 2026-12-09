import { Link, Outlet } from "react-router-dom";

export function AuthLayout() {
  return (
    <div className="product-theme auth-shell">
      <a className="auth-skip" href="#auth-content">
        Saltar al contenido
      </a>
      <header className="auth-header">
        <Link className="auth-brand" to="/" aria-label="Falta uno, inicio">
          <span className="auth-brand-symbol" aria-hidden="true">
            <i />
          </span>
          <span>falta uno.</span>
        </Link>
        <Link className="auth-back" to="/">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <path d="m14 6-6 6 6 6" />
          </svg>
          Volver al inicio
        </Link>
      </header>
      <main className="auth-main" id="auth-content" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="auth-footer">Menos mensajes. Más juego.</footer>
    </div>
  );
}
