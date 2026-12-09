import { test, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { createElement, act } from "react";
import type { Root } from "react-dom/client";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { JSDOM } from "jsdom";
import { SessionProvider } from "../src/features/session/SessionProvider.tsx";
import { useSession } from "../src/features/session/useSession.ts";
import { LoginPage } from "../src/pages/LoginPage.tsx";
let dom: JSDOM, root: Root;
let requests: {
  url: string;
  options: RequestInit;
  respond: (response: Response) => void;
}[];
function Destination() {
  const { person } = useSession();
  return createElement("p", { id: "destination" }, person?.email);
}
beforeEach(async () => {
  dom = new JSDOM('<div id="root"></div>', { url: "http://localhost" });
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { createRoot } = await import("react-dom/client");
  root = createRoot(document.getElementById("root")!);
  requests = [];
  mock.method(
    globalThis,
    "fetch",
    (url: unknown, options: RequestInit) =>
      new Promise<Response>((respond) =>
        requests.push({ url: String(url), options, respond }),
      ),
  );
  await act(async () =>
    root.render(
      createElement(
        MemoryRouter,
        { initialEntries: ["/ingresar?volver=/partidos/nuevo"] },
        createElement(
          SessionProvider,
          null,
          createElement(
            Routes,
            null,
            createElement(Route, {
              path: "/ingresar",
              element: createElement(LoginPage),
            }),
            createElement(Route, {
              path: "/partidos/nuevo",
              element: createElement(Destination),
            }),
          ),
        ),
      ),
    ),
  );
  await act(async () =>
    requests[0].respond(
      Response.json({
        person: null,
        localMail: true,
        passwordLoginEnabled: true,
      }),
    ),
  );
});
afterEach(async () => {
  await act(async () => root.unmount());
  mock.restoreAll();
  dom.window.close();
});
function button(name: string) {
  return [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (b) => b.textContent === name,
  )!;
}
function field(name: string) {
  return document.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
}
async function fill(name: string, value: string) {
  await act(async () => {
    const input = field(name);
    Object.getOwnPropertyDescriptor(
      dom.window.HTMLInputElement.prototype,
      "value",
    )!.set!.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
}
async function click(name: string) {
  await act(async () => button(name).click());
}

test("registro local valida, evita envíos duplicados, actualiza la sesión y vuelve al destino solicitado", async () => {
  await click("Crear una cuenta de prueba");
  await click("Crear cuenta de prueba");
  assert.equal(requests.length, 1);
  await fill("name", "Ana");
  await fill("email", "ana@example.test");
  await fill("password", "prueba-123");
  assert.equal(field("password").autocomplete, "new-password");
  await click("Crear cuenta de prueba");
  assert.equal(requests.length, 2);
  assert.equal(requests[1].url, "/api/session/password/register");
  assert.deepEqual(JSON.parse(String(requests[1].options.body)), {
    name: "Ana",
    email: "ana@example.test",
    password: "prueba-123",
    returnTo: "/partidos/nuevo",
  });
  assert.equal(button("Ingresando…").disabled, true);
  await act(async () =>
    document
      .querySelector("form")!
      .dispatchEvent(
        new dom.window.Event("submit", { bubbles: true, cancelable: true }),
      ),
  );
  assert.equal(requests.length, 2);
  await act(async () =>
    requests[1].respond(
      Response.json({
        person: { id: "ana", name: "Ana", email: "ana@example.test" },
        returnTo: "/partidos/nuevo",
      }),
    ),
  );
  assert.equal(
    document.querySelector("#destination")?.textContent,
    "ana@example.test",
  );
  assert.ok(requests.every((r) => !r.url.includes("request-link")));
});
test("login conserva los campos ante error, permite mostrar contraseña y reintenta sin crear otra cuenta", async () => {
  assert.equal(document.querySelector('input[name="name"]'), null);
  await fill("email", "ana@example.test");
  await fill("password", "incorrecta");
  assert.equal(field("password").autocomplete, "current-password");
  await click("Mostrar contraseña");
  assert.equal(field("password").type, "text");
  await click("Ocultar contraseña");
  assert.equal(field("password").type, "password");
  await click("Ingresar");
  assert.equal(requests[1].url, "/api/session/password/login");
  await act(async () =>
    requests[1].respond(
      Response.json(
        {
          error: "El correo o la contraseña no son correctos.",
          code: "INVALID_CREDENTIALS",
        },
        { status: 401 },
      ),
    ),
  );
  assert.match(
    document.querySelector('[role="alert"]')!.textContent!,
    /no son correctos/,
  );
  assert.equal(field("email").value, "ana@example.test");
  assert.equal(field("password").value, "incorrecta");
  assert.equal(button("Ingresar").disabled, false);
  await fill("password", "prueba-123");
  await click("Ingresar");
  assert.equal(requests.length, 3);
  await act(async () =>
    requests[2].respond(
      Response.json({
        person: { id: "ana", name: "Ana", email: "ana@example.test" },
        returnTo: "/partidos/nuevo",
      }),
    ),
  );
  assert.ok(document.querySelector("#destination"));
});
test("el modo local conserva el enlace de correo como alternativa y no solicita contraseñas allí", async () => {
  await click("Usar enlace por correo");
  assert.ok(field("name"));
  assert.equal(document.querySelector('input[name="password"]'), null);
  await click("Usar email y contraseña");
  assert.ok(field("password"));
  assert.equal(document.querySelector('input[name="name"]'), null);
});
