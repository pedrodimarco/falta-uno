export interface PasswordRepository {
  findHash(personId: string): string | null;
  insert(personId: string, hash: string): void;
}
