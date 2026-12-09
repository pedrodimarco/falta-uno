import { createContext } from "react";
import type {
  PasswordLoginInput,
  PasswordRegisterInput,
  SessionPerson,
  VerifyLoginResponse,
} from "@falta-uno/contracts";

export interface SessionContextValue {
  person: SessionPerson | null;
  passwordLoginEnabled: boolean;
  authenticateWithPassword: (
    input: PasswordLoginInput | PasswordRegisterInput,
  ) => Promise<void>;
  ready: boolean;
  sessionError: string;
  retrySession: () => void;
  localMail: boolean;
  verify: (token: string) => Promise<VerifyLoginResponse>;
  logout: () => Promise<void>;
}

export const SessionContext = createContext<SessionContextValue | undefined>(
  undefined,
);
