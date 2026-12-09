import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  PasswordLoginInput,
  PasswordRegisterInput,
  SessionPerson,
} from "@falta-uno/contracts";
import {
  passwordLogin,
  passwordRegister,
  getSession,
  verifyLoginLink,
  endSession,
} from "./api";
import { SessionContext } from "./SessionContext";

export function SessionProvider({ children }: { children: ReactNode }) {
  const [person, setPerson] = useState<SessionPerson | null>(null);
  const [ready, setReady] = useState(false);
  const [localMail, setLocalMail] = useState(false);
  const [passwordLoginEnabled, setPasswordLoginEnabled] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getSession(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setPerson(data.person);
          setLocalMail(data.localMail);
          setPasswordLoginEnabled(data.passwordLoginEnabled ?? false);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setReady(true);
      });
    return () => controller.abort();
  }, []);

  const verify = useCallback(async (token: string) => {
    const result = await verifyLoginLink(token);
    setPerson(result.person);
    return result;
  }, []);

  const authenticateWithPassword = useCallback(
    async (input: PasswordLoginInput | PasswordRegisterInput) => {
      const result = await ("name" in input
        ? passwordRegister(input)
        : passwordLogin(input));
      setPerson(result.person);
    },
    [],
  );

  const logout = useCallback(async () => {
    await endSession();
    setPerson(null);
  }, []);

  const value = useMemo(
    () => ({
      person,
      ready,
      localMail,
      passwordLoginEnabled,
      authenticateWithPassword,
      verify,
      logout,
    }),
    [
      person,
      ready,
      localMail,
      passwordLoginEnabled,
      authenticateWithPassword,
      verify,
      logout,
    ],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
