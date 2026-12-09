import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { act, createElement } from "react";
import type { Root } from "react-dom/client";
import { JSDOM } from "jsdom";
import { LoginForm } from "../src/features/session/components/LoginForm.tsx";
import { SessionContext } from "../src/features/session/SessionContext.ts";

let dom: JSDOM;
let root: Root;
let requests: {
  url: string;
  options: RequestInit;
  respond: (response: Response) => void;
}[];

beforeEach(async () => {
  dom = new JSDOM('<div id="root"></div>', { url: "http://localhost" });
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  // Initialize DOM event support after jsdom is available for controlled inputs.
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
        SessionContext.Provider,
        {
          value: {
            person: null,
            ready: true,
            sessionError: "",
            retrySession: () => {},
            localMail: true,
            passwordLoginEnabled: false,
            authenticateWithPassword: async () => {},
            logout: async () => {},
            verify: async () => {
              throw new Error("Unexpected verification");
            },
          },
        },
        createElement(LoginForm, { returnTo: "/partidos/nuevo" }),
      ),
    ),
  );
});

afterEach(async () => {
  await act(async () => root.unmount());
  mock.restoreAll();
  dom.window.close();
});

function fields() {
  const [name, email] = document.querySelectorAll<HTMLInputElement>("input");
  return { name, email };
}
async function fill(input: HTMLInputElement, value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      dom.window.HTMLInputElement.prototype,
      "value",
    )!.set!.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
}
async function submit() {
  await act(async () => document.querySelector("button")!.click());
}
async function fillValidFields() {
  await fill(fields().name, "Ana");
  await fill(fields().email, "ana@example.test");
}

test("Login valida campos obligatorios y correo antes de solicitar un enlace", async () => {
  await submit();
  assert.equal(requests.length, 0);
  await fill(fields().name, "Ana");
  await fill(fields().email, "correo-invalido");
  await submit();
  assert.equal(document.querySelector("form")!.checkValidity(), false);
  assert.equal(requests.length, 0);
});

test("Login conserva destino, bloquea solicitudes duplicadas y explica el correo local sin autenticar", async () => {
  await fillValidFields();
  await submit();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, "/api/session/request-link");
  assert.equal(requests[0].options.method, "POST");
  assert.deepEqual(JSON.parse(String(requests[0].options.body)), {
    name: "Ana",
    email: "ana@example.test",
    returnTo: "/partidos/nuevo",
  });
  assert.match(
    document.querySelector("button")!.textContent!,
    /Preparando enlace/,
  );
  assert.equal(document.querySelector("fieldset")!.disabled, true);
  await act(async () =>
    document
      .querySelector("form")!
      .dispatchEvent(
        new dom.window.Event("submit", { bubbles: true, cancelable: true }),
      ),
  );
  assert.equal(requests.length, 1);
  await act(async () =>
    requests[0].respond(
      Response.json({
        localMail: true,
        passwordLoginEnabled: false,
        authenticateWithPassword: async () => {},
        message: "ok",
      }),
    ),
  );
  assert.match(
    document.querySelector('[role="status"]')!.textContent!,
    /No se envió a tu casilla/,
  );
  assert.match(
    document.querySelector('[role="status"]')!.textContent!,
    /npm run mail:latest/,
  );
  assert.match(
    document.querySelector("button")!.textContent!,
    /Podés pedir otro en 60s/,
  );
  assert.equal(document.querySelector("button")!.disabled, true);
  assert.equal(document.querySelector("fieldset")!.disabled, false);
  assert.equal(fields().email.value, "ana@example.test");
});

test("un error de API se anuncia, conserva los datos y permite reintentar", async () => {
  await fillValidFields();
  await submit();
  await act(async () =>
    requests[0].respond(
      Response.json(
        { error: "No pudimos preparar el enlace.", code: "TEST_ERROR" },
        { status: 503 },
      ),
    ),
  );
  assert.match(
    document.querySelector('[role="alert"]')!.textContent!,
    /No pudimos preparar/,
  );
  assert.equal(fields().name.value, "Ana");
  assert.equal(fields().email.value, "ana@example.test");
  assert.equal(document.querySelector("button")!.disabled, false);
  await submit();
  assert.equal(requests.length, 2);
  await act(async () =>
    requests[1].respond(Response.json({ localMail: false, message: "ok" })),
  );
  assert.equal(document.querySelector('[role="alert"]'), null);
  assert.match(
    document.querySelector('[role="status"]')!.textContent!,
    /Enviamos el enlace a ana@example.test/,
  );
  assert.match(
    document.querySelector('[role="status"]')!.textContent!,
    /10 minutos/,
  );
});
