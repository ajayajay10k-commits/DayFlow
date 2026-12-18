import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import prisma from "../config/database.js";
import { getJwtSecret, jwtAlgorithm, jwtConfigurationError } from "../utils/jwt.js";

const googleClient = new OAuth2Client();

const defaultSettings = {
  theme: "light",
  dailyReminder: false,
  weeklySummary: true,
  browserReminder: false,
  timezone: "Asia/Kolkata",
  weekStartsOn: 1,
};

const bootstrapInclude = {
  settings: true,
  habits: {
    include: {
      subHabits: {
        orderBy: { sortOrder: "asc" },
        include: { completions: true },
      },
      completions: true,
    },
    orderBy: { createdAt: "desc" },
  },
};

function hasStrongJwtSecret() {
  return Boolean(getJwtSecret());
}

function requireJwtSecret(res) {
  if (hasStrongJwtSecret()) return true;
  res.status(503).json({ message: jwtConfigurationError });
  return false;
}

function createToken(userId) {
  const secret = getJwtSecret();
  if (!secret) {
    const error = new Error(jwtConfigurationError);
    error.status = 503;
    throw error;
  }
  return jwt.sign(
    { sub: userId },
    secret,
    { algorithm: jwtAlgorithm, expiresIn: "7d" },
  );
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function validEmail(email) {
  return typeof email === "string" &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function googleClientId() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  return typeof clientId === "string" &&
    clientId.trim() &&
    !clientId.startsWith("your-google-web-client-id")
    ? clientId
    : null;
}

export async function register(req, res, next) {
  if (!requireJwtSecret(res)) return;
  try {
    const { name, email, password } = req.body;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 100 ||
      !validEmail(email) ||
      typeof password !== "string"
    ) {
      return res.status(400).json({ message: "Name, email, and password are required." });
    }
    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({ message: "Password must be 8 to 72 UTF-8 bytes." });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) return res.status(409).json({ message: "An account already exists for this email." });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        settings: { create: {} },
      },
    });
    const token = createToken(user.id);
    return res.status(201).json({ token, user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  if (!requireJwtSecret(res)) return;
  try {
    const { email, password } = req.body;
    if (!validEmail(email) || typeof password !== "string") {
      return res.status(400).json({ message: "Email and password are required." });
    }
    if (Buffer.byteLength(password, "utf8") > 72) {
      return res.status(401).json({ message: "Invalid email or password." });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) return res.status(401).json({ message: "Invalid email or password." });
    const valid = user.passwordHash
      ? await bcrypt.compare(password, user.passwordHash)
      : false;
    if (!valid) return res.status(401).json({ message: "Invalid email or password." });
    const token = createToken(user.id);
    return res.json({ token, user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
}

export async function googleLogin(req, res, next) {
  const clientId = googleClientId();
  if (!clientId) {
    return res.status(503).json({ message: "Google sign-in is not configured." });
  }
  if (!requireJwtSecret(res)) return;

  const { credential } = req.body;
  if (
    typeof credential !== "string" ||
    !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(credential.trim())
  ) {
    return res.status(400).json({ message: "A valid Google credential is required." });
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    payload = ticket.getPayload();
  } catch {
    return res.status(401).json({ message: "Google could not verify this sign-in." });
  }

  if (
    !payload?.sub ||
    !payload.email ||
    payload.email_verified !== true
  ) {
    return res.status(401).json({ message: "Google account must have a verified email." });
  }

  try {
    const email = payload.email.trim().toLowerCase();
    const name = payload.name?.trim() || email.split("@")[0];
    let user = await prisma.user.findUnique({ where: { googleId: payload.sub } });

    if (user && user.email !== email) {
      const emailOwner = await prisma.user.findUnique({ where: { email } });
      if (emailOwner && emailOwner.id !== user.id) {
        return res.status(409).json({ message: "This Google account conflicts with an existing email." });
      }
      user = await prisma.user.update({
        where: { id: user.id },
        data: { email },
      });
    }

    if (!user) {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing?.googleId && existing.googleId !== payload.sub) {
        return res.status(409).json({ message: "This email is already linked to another Google account." });
      }
      if (existing?.passwordHash) {
        return res.status(409).json({
          message: "An account already exists with this email. Sign in with email and password instead.",
        });
      }
      user = existing
        ? await prisma.user.update({
            where: { id: existing.id },
            data: {
              googleId: payload.sub,
              emailVerified: true,
              emailVerifiedAt: new Date(),
            },
          })
        : await prisma.user.create({
            data: {
              name,
              email,
              googleId: payload.sub,
              emailVerified: true,
              emailVerifiedAt: new Date(),
              settings: { create: {} },
            },
          });
    }

    const token = createToken(user.id);
    return res.json({ token, user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
}

export function googleStatus(req, res) {
  const clientId = googleClientId();
  if (
    !clientId ||
    req.query.clientId !== clientId ||
    !hasStrongJwtSecret()
  ) {
    return res.json({ enabled: false });
  }

  return res.json({ enabled: true });
}

export async function me(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, name: true, email: true, createdAt: true },
    });
    if (!user) return res.status(404).json({ message: "User account was not found." });
    return res.json({ user });
  } catch (error) {
    return next(error);
  }
}

export async function bootstrap(req, res, next) {
  try {
    const account = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: bootstrapInclude,
    });
    if (!account) return res.status(404).json({ message: "User account was not found." });

    const { settings, habits, ...user } = account;
    return res.json({
      user: publicUser(user),
      habits,
      settings: settings || defaultSettings,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateMe(req, res, next) {
  try {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ message: "A JSON object is required." });
    }
    const data = {};
    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 100) {
        return res.status(400).json({ message: "Name must contain 1 to 100 characters." });
      }
      data.name = body.name.trim();
    }
    if (body.email !== undefined) {
      if (!validEmail(body.email)) {
        return res.status(400).json({ message: "A valid email address is required." });
      }
      data.email = body.email.trim().toLowerCase();
    }
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ message: "Provide a name or email to update." });
    }
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select: { id: true, name: true, email: true, createdAt: true },
    });
    return res.json({ user });
  } catch (error) {
    return next(error);
  }
}
