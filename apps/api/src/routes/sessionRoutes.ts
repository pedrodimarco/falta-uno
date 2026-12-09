import type { PasswordAuthUseCases } from "../services/interfaces/PasswordAuthUseCases.ts";
import { Router } from "express";
import type { SessionUseCases } from "../services/interfaces/SessionUseCases.ts";
import { createSessionController } from "../controllers/sessionController.ts";
export function createSessionRoutes(
  sessions: SessionUseCases,
  secureCookies: boolean,
  passwords: PasswordAuthUseCases,
): Router {
  const router = Router();
  const controller = createSessionController(
    sessions,
    secureCookies,
    passwords,
  );
  router.get("/", controller.current);
  router.post("/request-link", controller.requestLink);
  router.post("/verify", controller.verify);
  if (passwords.enabled) {
    router.post("/password/register", controller.registerPassword);
    router.post("/password/login", controller.loginPassword);
  }
  router.delete("/", controller.logout);
  return router;
}
