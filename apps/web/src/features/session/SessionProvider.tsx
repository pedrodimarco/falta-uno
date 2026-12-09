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
import { getErrorMessage } from "../../shared/utils/errors";
import { SessionContext } from "./SessionContext";

export function SessionProvider({ children }: { children: ReactNode }) {
  const [person, setPerson] = useState<SessionPerson | null>(null);
  const [ready, setReady] = useState(false);
  const [sessionError, setSessionError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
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
      .catch((error) => {
        if (!controller.signal.aborted) setSessionError(getErrorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setReady(true);
      });
    return () => controller.abort();
  }, [retryKey]);

  const retrySession = useCallback(() => {
    setReady(false);
    setSessionError("");
    setRetryKey((value) => value + 1);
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
      sessionError,
      retrySession,
      localMail,
      passwordLoginEnabled,
      authenticateWithPassword,
      verify,
      logout,
    }),
    [
      person,
      ready,
      sessionError,
      retrySession,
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
