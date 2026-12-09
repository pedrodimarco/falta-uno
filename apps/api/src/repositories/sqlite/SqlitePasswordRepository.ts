import type { DatabaseSync } from "node:sqlite";
import type { PasswordRepository } from "../interfaces/PasswordRepository.ts";
export class SqlitePasswordRepository implements PasswordRepository {
  constructor(private readonly database: DatabaseSync) {}
  findHash(personId: string): string | null {
    const row = this.database
      .prepare(
        "SELECT password_hash FROM password_credentials WHERE person_id=?",
      )
      .get(personId);
    return row ? String(row.password_hash) : null;
  }
  insert(personId: string, hash: string): void {
    this.database
      .prepare("INSERT INTO password_credentials VALUES (?,?)")
      .run(personId, hash);
  }
}
