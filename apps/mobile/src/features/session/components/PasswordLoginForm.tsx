import { useRef, useState } from "react";
import {
  passwordLoginInput,
  passwordRegisterInput,
} from "@falta-uno/contracts";
import { useSession } from "../SessionContext";
import {
  Body,
  Button,
  Card,
  Field,
  Notice,
} from "../../../shared/components/ui";
import { errorMessage } from "../../../shared/utils/errors";
export function PasswordLoginForm() {
  const session = useSession();
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const working = useRef(false);
  const [error, setError] = useState("");
  async function submit() {
    if (working.current) return;
    working.current = true;
    setPending(true);
    setError("");
    try {
      const schema = registering ? passwordRegisterInput : passwordLoginInput;
      const parsed = schema.safeParse({
        email,
        password,
        returnTo: "/",
        ...(registering ? { name } : {}),
      });
      if (!parsed.success) throw new Error(parsed.error.issues[0].message);
      await session.authenticateWithPassword(parsed.data);
      setPassword("");
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      working.current = false;
      setPending(false);
    }
  }
  return (
    <Card>
      <Body>
        {registering
          ? "Creá una cuenta de prueba con un correo distinto para cada jugador."
          : "Ingresá con tu email y contraseña de prueba."}{" "}
        No hace falta verificar el correo.
      </Body>
      {registering && (
        <Field
          label="Tu nombre"
          value={name}
          onChangeText={setName}
          autoComplete="name"
          maxLength={60}
          editable={!pending}
        />
      )}
      <Field
        label="Correo electrónico"
        value={email}
        onChangeText={setEmail}
        autoComplete="email"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={254}
        editable={!pending}
      />
      <Field
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={!visible}
        autoComplete={registering ? "new-password" : "current-password"}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={128}
        editable={!pending}
      />
      <Body>Al menos 8 caracteres.</Body>
      <Button
        title={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        secondary
        disabled={pending}
        onPress={() => setVisible((value) => !value)}
      />
      <Notice message={error} />
      <Button
        title={
          pending
            ? "Ingresando…"
            : registering
              ? "Crear cuenta de prueba"
              : "Ingresar"
        }
        disabled={pending}
        onPress={() => {
          void submit();
        }}
      />
      <Button
        title={registering ? "Ya tengo cuenta" : "Crear una cuenta de prueba"}
        secondary
        disabled={pending}
        onPress={() => {
          setRegistering((value) => !value);
          setPassword("");
          setError("");
        }}
      />
    </Card>
  );
}
