import type { SessionPerson } from "../../models/Person.ts";
export interface PasswordLoginCommand {
  email: string;
  password: string;
  returnTo: string;
  ip: string;
  existingToken?: string;
}
export interface PasswordAuthResult {
  person: SessionPerson;
  token: string;
  returnTo: string;
}
export interface PasswordAuthUseCases {
  readonly enabled: boolean;
  register(
    input: PasswordLoginCommand & { name: string },
  ): Promise<PasswordAuthResult>;
  login(input: PasswordLoginCommand): Promise<PasswordAuthResult>;
}
