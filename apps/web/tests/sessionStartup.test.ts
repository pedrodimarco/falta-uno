import { test, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { act, createElement } from "react";
import type { Root } from "react-dom/client";
import { JSDOM } from "jsdom";
import { SessionProvider } from "../src/features/session/SessionProvider.tsx";
import { LoginForm } from "../src/features/session/components/LoginForm.tsx";
let dom: JSDOM, root: Root;
let requests: { respond: (value: Response) => void; options: RequestInit }[];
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
    (_url: unknown, options: RequestInit) =>
      new Promise<Response>((respond) => requests.push({ respond, options })),
  );
  await act(async () =>
    root.render(createElement(SessionProvider, null, createElement(LoginForm))),
  );
});
afterEach(async () => {
  await act(async () => root.unmount());
  mock.restoreAll();
  dom.window.close();
});

test("fallar al consultar la sesión no ofrece el enlace por error; reintentar recupera el registro por contraseña", async () => {
  assert.equal(document.querySelector("form"), null);
  await act(async () => requests[0].respond(new Response("", { status: 500 })));
  assert.match(
    document.body.textContent!,
    /No pudimos cargar las opciones de ingreso/,
  );
  assert.ok(document.querySelector('[role="alert"]'));
  assert.equal(document.querySelector("form"), null);
  assert.ok(!document.body.textContent!.includes("Recibir enlace de acceso"));
  await act(async () =>
    document.querySelector<HTMLButtonElement>("button")!.click(),
  );
  assert.equal(requests.length, 2);
  assert.equal(requests[0].options.signal?.aborted, true);
  assert.equal(document.querySelector("form"), null);
  await act(async () =>
    requests[1].respond(
      Response.json({
        person: null,
        localMail: true,
        passwordLoginEnabled: true,
      }),
    ),
  );
  assert.equal(document.querySelector('[role="alert"]'), null);
  assert.ok(document.querySelector('input[name="password"]'));
  assert.match(document.body.textContent!, /Crear una cuenta de prueba/);
});
test("una respuesta válida que deshabilita las contraseñas sí conserva el acceso por enlace", async () => {
  await act(async () =>
    requests[0].respond(
      Response.json({
        person: null,
        localMail: true,
        passwordLoginEnabled: false,
      }),
    ),
  );
  assert.match(document.body.textContent!, /Recibir enlace de acceso/);
  assert.equal(document.querySelector('input[name="password"]'), null);
  assert.equal(document.querySelector('[role="alert"]'), null);
});
