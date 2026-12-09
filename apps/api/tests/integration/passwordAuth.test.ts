import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import path from "node:path";
import { createTestApplication } from "../helpers/createTestApplication.ts";
import { loadConfig } from "../../src/config/environment.ts";
import { createApplication } from "../../src/bootstrap.ts";
const registerPath = "/api/session/password/register";
const loginPath = "/api/session/password/login";
const input = {
  name: "Ana",
  email: "ana@example.test",
  password: "prueba-local-123",
  returnTo: "/",
};
const loginInput = {
  email: input.email,
  password: input.password,
  returnTo: "/",
};

test("contraseña local: registra sin correo, recupera la identidad, rota y revoca sesiones sin exponer secretos", async () => {
  const f = await createTestApplication(":memory:", true);
  try {
    assert.equal(
      (await f.request("/api/session")).body.passwordLoginEnabled,
      true,
    );
    const created = await f.request(registerPath, "POST", {
      ...input,
      email: " ANA@example.test ",
    });
    assert.equal(created.status, 200);
    assert.equal(created.body.person.email, input.email);
    assert.equal(created.body.token, undefined);
    assert.equal(created.body.password, undefined);
    assert.equal(f.messages.length, 0);
    assert.match(created.setCookies[0], /HttpOnly/);
    const current = await f.request(
      "/api/session",
      "GET",
      undefined,
      created.cookie,
    );
    assert.deepEqual(current.body.person, created.body.person);
    const logged = await f.request(
      loginPath,
      "POST",
      loginInput,
      created.cookie,
    );
    assert.equal(logged.status, 200);
    assert.deepEqual(logged.body.person, created.body.person);
    assert.notEqual(logged.cookie, created.cookie);
    assert.equal(
      (await f.request("/api/session", "GET", undefined, created.cookie)).body
        .person,
      null,
    );
    const logout = await fetch(f.base + "/api/session", {
      method: "DELETE",
      headers: { Cookie: logged.cookie! },
    });
    assert.equal(logout.status, 204);
    assert.equal(
      (await f.request("/api/session", "GET", undefined, logged.cookie)).body
        .person,
      null,
    );
    const again = await f.request(loginPath, "POST", loginInput);
    assert.equal(again.body.person.id, created.body.person.id);
    f.advanceBy(30 * 86_400_000);
    assert.equal(
      (await f.request("/api/session", "GET", undefined, again.cookie)).body
        .person,
      null,
    );
  } finally {
    await f.close();
  }
});

test("validación y errores: contraseña incorrecta, cuenta desconocida y cuenta por enlace no autentican ni se sobrescriben", async () => {
  const f = await createTestApplication(":memory:", true);
  try {
    for (const changes of [
      { email: "inválido" },
      { password: "corta" },
      { password: "a".repeat(129) },
      { admin: true },
    ])
      assert.equal(
        (await f.request(registerPath, "POST", { ...input, ...changes }))
          .status,
        422,
      );
    assert.equal(
      (
        await f.request(loginPath, "POST", {
          ...loginInput,
          password: "incorrecta",
        })
      ).status,
      401,
    );
    const legacy = await f.person("Cuenta existente", input.email);
    const duplicate = await f.request(registerPath, "POST", input);
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.body.code, "EMAIL_IN_USE");
    assert.equal(
      (await f.request(loginPath, "POST", loginInput)).body.code,
      "INVALID_CREDENTIALS",
    );
    assert.equal(
      (await f.request("/api/session", "GET", undefined, legacy)).body.person
        .name,
      "Cuenta existente",
    );
    const newAccount = await f.request(registerPath, "POST", {
      ...input,
      email: "nueva@example.test",
      returnTo: "https://evil.test",
    });
    assert.equal(newAccount.body.returnTo, "/");
    const wrong = await f.request(
      loginPath,
      "POST",
      { ...loginInput, email: "nueva@example.test", password: "incorrecta" },
      newAccount.cookie,
    );
    assert.equal(wrong.status, 401);
    assert.ok(
      (await f.request("/api/session", "GET", undefined, newAccount.cookie))
        .body.person,
    );
    assert.equal(
      (
        await f.request(
          registerPath,
          "POST",
          { ...input, email: "otra@example.test" },
          undefined,
          { Origin: "https://evil.test" },
        )
      ).status,
      403,
    );
  } finally {
    await f.close();
  }
});

test("dos registros simultáneos del mismo correo crean una sola identidad sin reemplazar la contraseña", async () => {
  const f = await createTestApplication(":memory:", true);
  try {
    const results = await Promise.all([
      f.request(registerPath, "POST", input),
      f.request(registerPath, "POST", {
        ...input,
        name: "Otra persona",
        password: "otra-clave-123",
      }),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    const winner = results.find((r) => r.status === 200)!;
    const password =
      winner.body.person.name === "Ana" ? input.password : "otra-clave-123";
    const result = await f.request(loginPath, "POST", {
      ...loginInput,
      password,
    });
    assert.equal(result.body.person.id, winner.body.person.id);
  } finally {
    await f.close();
  }
});

test("web y móvil comparten cuentas y partidos de prueba con cookies y Bearer independientes", async () => {
  const f = await createTestApplication(":memory:", true);
  try {
    const owner = await f.request(registerPath, "POST", input);
    const mobile = await f.request(
      "/api/mobile/session/password/login",
      "POST",
      loginInput,
    );
    assert.equal(mobile.status, 200);
    assert.equal(mobile.body.person.id, owner.body.person.id);
    assert.ok(mobile.body.token);
    assert.equal(mobile.cookie, undefined);
    const header = { Authorization: `Bearer ${mobile.body.token}` };
    const created = await f.request(
      "/api/matches",
      "POST",
      {
        sport: "Pádel",
        title: "Prueba con cuentas locales",
        startsAt: new Date(f.now() + 8 * 3_600_000).toISOString(),
        timeZone: "America/Montevideo",
        venue: "Club",
        capacity: 2,
        price: null,
        currency: "UYU",
        notes: "",
        organizerPlays: true,
      },
      owner.cookie,
    );
    assert.equal(created.status, 201);
    const second = await f.request(
      "/api/mobile/session/password/register",
      "POST",
      { ...input, name: "Jugador dos", email: "dos@example.test" },
    );
    const joined = await f.request(
      `/api/matches/${created.body.id}/participation`,
      "PUT",
      undefined,
      undefined,
      { Authorization: `Bearer ${second.body.token}` },
    );
    assert.equal(joined.status, 200);
    assert.equal(joined.body.confirmed, 2);
    assert.ok(
      joined.body.players.every(
        (p: object) => !("email" in p) && !("password" in p),
      ),
    );
    await fetch(f.base + "/api/mobile/session", {
      method: "DELETE",
      headers: header,
    });
    assert.equal(
      (
        await f.request(
          "/api/mobile/session",
          "GET",
          undefined,
          undefined,
          header,
        )
      ).body.person,
      null,
    );
    assert.ok(
      (await f.request("/api/session", "GET", undefined, owner.cookie)).body
        .person,
    );
    const other = await f.request("/api/session", "GET", undefined, undefined, {
      Authorization: `Bearer ${second.body.token}`,
    });
    assert.notEqual(other.body.person.id, owner.body.person.id);
  } finally {
    await f.close();
  }
});

test("persistencia: hashes distintos para la misma contraseña, sin texto plano; reiniciar conserva cuentas y límites", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "falta-password-"));
  const filename = path.join(dir, "test.sqlite");
  let f = await createTestApplication(filename, true);
  try {
    const a = await f.request(registerPath, "POST", input);
    const b = await f.request(registerPath, "POST", {
      ...input,
      email: "dos@example.test",
    });
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    const db = new DatabaseSync(filename);
    try {
      const hashes = db
        .prepare("SELECT password_hash FROM password_credentials")
        .all()
        .map((r) => String(r.password_hash));
      assert.equal(hashes.length, 2);
      assert.notEqual(hashes[0], hashes[1]);
      for (const hash of hashes) {
        assert.match(hash, /^scrypt\$131072\$8\$1\$/);
        assert.ok(!hash.includes(input.password));
      }
    } finally {
      db.close();
    }
    // Solicitudes inválidas cuentan y no eliminan la cuenta ni su sesión.
    for (let i = 0; i < 9; i++)
      assert.equal(
        (
          await f.request(loginPath, "POST", {
            ...loginInput,
            password: "incorrecta",
          })
        ).status,
        401,
      );
    assert.equal((await f.request(loginPath, "POST", loginInput)).status, 429);
    await f.close();
    f = await createTestApplication(filename, true);
    assert.equal((await f.request(loginPath, "POST", loginInput)).status, 429);
    f.advanceBy(15 * 60_000);
    const restored = await f.request(loginPath, "POST", loginInput);
    assert.equal(restored.status, 200);
    assert.equal(restored.body.person.id, a.body.person.id);
  } finally {
    await f.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("registro atómico: fallar al persistir la contraseña revierte persona, cuenta y sesión", async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "falta-password-rollback-"));
  const filename = path.join(dir, "test.sqlite");
  const f = await createTestApplication(filename, true);
  const db = new DatabaseSync(filename);
  t.mock.method(console, "error", () => {});
  try {
    db.exec(
      "CREATE TRIGGER reject_password BEFORE INSERT ON password_credentials BEGIN SELECT RAISE(ABORT,'test failure'); END;",
    );
    assert.equal((await f.request(registerPath, "POST", input)).status, 500);
    for (const table of [
      "people",
      "email_accounts",
      "password_credentials",
      "sessions",
    ])
      assert.equal(
        db.prepare(`SELECT count(*) AS count FROM ${table}`).get()!.count,
        0,
      );
    db.exec("DROP TRIGGER reject_password");
    assert.equal((await f.request(registerPath, "POST", input)).status, 200);
  } finally {
    db.close();
    await f.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("acceso deshabilitado y producción: rutas ausentes y configuración que impide habilitarlo fuera de desarrollo", async () => {
  const f = await createTestApplication();
  try {
    assert.equal(
      (await f.request("/api/session")).body.passwordLoginEnabled,
      false,
    );
    for (const path of [
      registerPath,
      loginPath,
      "/api/mobile/session/password/register",
      "/api/mobile/session/password/login",
    ])
      assert.equal((await f.request(path, "POST", input)).status, 404);
    assert.equal(loadConfig({}).localPasswordAuth, true);
    assert.equal(
      loadConfig({ LOCAL_PASSWORD_AUTH: "false" }).localPasswordAuth,
      false,
    );
    assert.equal(
      loadConfig({ NODE_ENV: "production" }).localPasswordAuth,
      false,
    );
    assert.equal(loadConfig({ NODE_ENV: "test" }).localPasswordAuth, false);
    assert.throws(
      () => loadConfig({ NODE_ENV: "production", LOCAL_PASSWORD_AUTH: "true" }),
      /solo se permite en desarrollo/,
    );
    assert.throws(
      () => loadConfig({ LOCAL_PASSWORD_AUTH: "yes" }),
      /true o false/,
    );
    assert.throws(
      () =>
        createApplication({
          databasePath: ":memory:",
          localPasswordAuth: true,
          secureCookies: true,
        }),
      /producción/,
    );
  } finally {
    await f.close();
  }
});
