import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { authConfig } from "@/auth.config";
import { recordSecurityAuditEvent } from "@/lib/auth/audit";
import { checkRateLimit } from "@/lib/security/rate-limit";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Email and Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.toString().trim().toLowerCase();
        const password = credentials?.password?.toString();
        if (!email || !password) return null;

        if (process.env.E2E_DISABLE_SIGN_IN_RATE_LIMIT !== "1") {
          const limit = checkRateLimit(`sign-in:${email}`);
          if (!limit.allowed) {
            await recordSecurityAuditEvent({
              action: "auth.sign_in_rate_limited",
              targetType: "User",
              outcome: "denied",
              metadata: { email },
            });
            return null;
          }
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.passwordHash) {
          await recordSecurityAuditEvent({
            action: "auth.sign_in_failed",
            targetType: "User",
            outcome: "denied",
            metadata: { email },
          });
          return null;
        }

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
          await recordSecurityAuditEvent({
            userId: user.id,
            action: "auth.sign_in_failed",
            targetType: "User",
            targetId: user.id,
            outcome: "denied",
          });
          return null;
        }

        await recordSecurityAuditEvent({
          userId: user.id,
          action: "auth.sign_in",
          targetType: "User",
          targetId: user.id,
          outcome: "success",
        });

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
});
