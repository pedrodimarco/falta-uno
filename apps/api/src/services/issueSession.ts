import type { Person } from "../models/Person.ts";
import type { SessionRepository } from "../repositories/interfaces/SessionRepository.ts";
import type { SessionTokens } from "./interfaces/dependencies.ts";
import { SESSION_TTL_MS } from "./interfaces/SessionUseCases.ts";

/** Se llama dentro de la transacción que autentica o registra la persona. */
export function issueSession(
  sessions: SessionRepository,
  tokens: SessionTokens,
  now: number,
  person: Person,
  email: string,
  returnTo: string,
  existingToken?: string,
) {
  if (existingToken && tokens.isValid(existingToken))
    sessions.revokeSession(tokens.hash(existingToken));
  const token = tokens.issue();
  sessions.insertSession({
    tokenHash: tokens.hash(token),
    personId: person.id,
    expiresAt: now + SESSION_TTL_MS,
  });
  return { person: { ...person, email }, token, returnTo };
}
