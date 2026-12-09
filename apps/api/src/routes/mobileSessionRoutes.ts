import type { PasswordAuthUseCases } from "../services/interfaces/PasswordAuthUseCases.ts";
import { Router } from "express";
import type { SessionUseCases } from "../services/interfaces/SessionUseCases.ts";
import { createMobileSessionController } from "../controllers/mobileSessionController.ts";

export function createMobileSessionRoutes(
  sessions: SessionUseCases,
  passwords: PasswordAuthUseCases,
) {
  const router = Router();
  const controller = createMobileSessionController(sessions, passwords);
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
