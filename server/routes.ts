import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import session from "express-session";
import { storage } from "./storage";
import { CreateHazardPayload } from "../shared/types";

declare module "express-session" {
  interface SessionData {
    userId?: string;
    displayName?: string;
  }
}

function getReplitUser(req: Request): { id: string; name: string } | null {
  const userId = req.headers["x-replit-user-id"] as string | undefined;
  const userName = req.headers["x-replit-user-name"] as string | undefined;

  if (userId && userName) {
    return { id: `replit_${userId}`, name: userName };
  }
  return null;
}

export async function registerRoutes(app: Express): Promise<Server> {
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "pawpark-secret",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        sameSite: "none",
      },
    })
  );

  app.get("/api/auth/user", (req: Request, res: Response) => {
    const replitUser = getReplitUser(req);
    if (replitUser) {
      req.session.userId = replitUser.id;
      req.session.displayName = replitUser.name;
      return res.json({ id: replitUser.id, displayName: replitUser.name, source: "replit" });
    }

    if (req.session.userId && req.session.displayName) {
      return res.json({
        id: req.session.userId,
        displayName: req.session.displayName,
        source: "session",
      });
    }

    return res.json(null);
  });

  app.post("/api/auth/session", (req: Request, res: Response) => {
    const { userId, displayName } = req.body as { userId: string; displayName: string };
    if (!userId || !displayName) {
      return res.status(400).json({ error: "userId and displayName required" });
    }
    req.session.userId = userId;
    req.session.displayName = displayName;
    res.json({ id: userId, displayName, source: "session" });
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.session.destroy(() => {
      res.json({ ok: true });
    });
  });

  app.get("/api/hazards", (_req, res) => {
    const hazards = storage.getHazards();
    res.json(hazards);
  });

  app.post("/api/hazards", (req, res) => {
    const payload = req.body as CreateHazardPayload;
    if (
      !payload.severity ||
      !payload.category ||
      typeof payload.lat !== "number" ||
      typeof payload.lng !== "number"
    ) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const hazard = storage.createHazard(payload);
    res.status(201).json(hazard);
  });

  app.get("/api/hazards/:id", (req, res) => {
    const hazard = storage.getHazard(req.params.id);
    if (!hazard) return res.status(404).json({ error: "Hazard not found" });
    res.json(hazard);
  });

  app.post("/api/hazards/:id/confirm", (req, res) => {
    const { userId } = req.body as { userId: string };
    if (!userId) return res.status(400).json({ error: "userId required" });
    const hazard = storage.confirmHazard(req.params.id, userId);
    if (!hazard) return res.status(404).json({ error: "Hazard not found" });
    res.json(hazard);
  });

  const httpServer = createServer(app);
  return httpServer;
}
