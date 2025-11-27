import { Request, Response, NextFunction } from "express";

let unlocked = false;

export const isUnlocked = () => unlocked;

export const unlockApp = () => {
  unlocked = true;
};

export const lockApp = () => {
  unlocked = false;
};

export const requireUnlock = (req: Request, res: Response, next: NextFunction) => {
    const path = req.path;
  
    
    if (path.startsWith("/auth")) return next();
  
    if (path.startsWith("/photos")) return next();
  
    if (path === "/") return next();
  
    if (path.startsWith("/mobile-sync")) return next();
  
    if (!unlocked) {
      return res.status(401).json({ error: "Application locked" });
    }
  
    next();
  };
  
