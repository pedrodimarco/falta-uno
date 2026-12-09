import type {
  PasswordAuthUseCases,
  PasswordLoginCommand,
} from "./interfaces/PasswordAuthUseCases.ts";
import type { SessionRepository } from "../repositories/interfaces/SessionRepository.ts";
import type { PasswordRepository } from "../repositories/interfaces/PasswordRepository.ts";
import type { LoginLinkRepository } from "../repositories/interfaces/LoginLinkRepository.ts";
import type { PasswordHasher } from "./interfaces/PasswordHasher.ts";
import type {
  Clock,
  IdGenerator,
  SessionTokens,
  TransactionManager,
} from "./interfaces/dependencies.ts";
import { DomainError } from "../errors/DomainError.ts";
import { safeReturnPath } from "../rules/authRules.ts";
import { issueSession } from "./issueSession.ts";
interface Dependencies {
  enabled: boolean;
  sessions: SessionRepository;
  passwords: PasswordRepository;
  attempts: LoginLinkRepository;
  hasher: PasswordHasher;
  transactions: TransactionManager;
  clock: Clock;
  tokens: SessionTokens;
  generateId: IdGenerator;
}
export class PasswordAuthService implements PasswordAuthUseCases {
  private inFlight = 0;
  constructor(private readonly dependencies: Dependencies) {}
  get enabled() {
    return this.dependencies.enabled;
  }
  private async attempt<T>(
    input: PasswordLoginCommand,
    operation: () => Promise<T>,
  ): Promise<T> {
    if (!this.enabled)
      throw new DomainError(
        "NOT_FOUND",
        "El acceso con contraseña no está habilitado.",
      );
    const { attempts, tokens, clock, transactions } = this.dependencies;
    if (this.inFlight >= 2)
      throw new DomainError(
        "AUTH_RATE_LIMIT",
        "Hay accesos en curso. Intentá nuevamente en unos segundos.",
      );
    transactions.run(() => {
      const now = clock.now().getTime(),
        since = now - 15 * 60_000;
      const emailHash = tokens.hash(`password-email:${input.email}`),
        ipHash = tokens.hash(`password-ip:${input.ip}`);
      attempts.cleanup(now);
      if (
        attempts.countForEmail(emailHash, since) >= 10 ||
        attempts.countForIp(ipHash, since) >= 100
      )
        throw new DomainError(
          "AUTH_RATE_LIMIT",
          "Llegaste al límite de intentos. Esperá quince minutos.",
        );
      // Persiste incluso si falla la contraseña; separado de la transacción de sesión.
      attempts.recordRequest(emailHash, ipHash, now);
    });
    this.inFlight++;
    try {
      return await operation();
    } finally {
      this.inFlight--;
    }
  }
  register(input: PasswordLoginCommand & { name: string }) {
    return this.attempt(input, async () => {
      const {
        sessions,
        passwords,
        hasher,
        transactions,
        clock,
        tokens,
        generateId,
      } = this.dependencies;
      const hash = await hasher.hash(input.password);
      return transactions.run(() => {
        // Una solicitud concurrente puede haber registrado el correo durante el hash.
        if (sessions.findAccount(input.email))
          throw new DomainError(
            "EMAIL_IN_USE",
            "Ese correo ya tiene una cuenta. Ingresá con su método de acceso o usá otro correo de prueba.",
          );
        const person = { id: generateId(), name: input.name };
        sessions.insertPerson(person);
        sessions.insertAccount(input.email, person.id);
        passwords.insert(person.id, hash);
        return issueSession(
          sessions,
          tokens,
          clock.now().getTime(),
          person,
          input.email,
          safeReturnPath(input.returnTo),
          input.existingToken,
        );
      });
    });
  }
  login(input: PasswordLoginCommand) {
    return this.attempt(input, async () => {
      const { sessions, passwords, hasher, transactions, clock, tokens } =
        this.dependencies;
      const person = sessions.findAccount(input.email);
      const hash = person ? passwords.findHash(person.id) : null;
      const matches = await hasher.verify(input.password, hash);
      if (!person || !matches)
        throw new DomainError(
          "INVALID_CREDENTIALS",
          "El correo o la contraseña no son correctos.",
        );
      return transactions.run(() =>
        issueSession(
          sessions,
          tokens,
          clock.now().getTime(),
          person,
          input.email,
          safeReturnPath(input.returnTo),
          input.existingToken,
        ),
      );
    });
  }
}
