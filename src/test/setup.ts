import { setTestAuthPrincipal } from "@/lib/auth/session";
import { SEED_USER_ID, SEED_USER_EMAIL } from "@/lib/auth/constants";

setTestAuthPrincipal({
  userId: SEED_USER_ID,
  email: SEED_USER_EMAIL,
  role: "ADMIN",
  name: "Test User",
});
