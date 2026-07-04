import { Request, Response, NextFunction } from 'express';
import prisma from '../db.js';

declare global {
  namespace Express {
    interface Request {
      projectMember?: {
        id: string;
        role: string;
        userId: string;
        projectId: string;
      };
    }
  }
}

export function checkProjectRole(allowedRoles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;
    const user = req.user;

    if (!user) {
      return res.status(401).json({ error: 'Unauthorized: No user credentials' });
    }

    if (!projectId) {
      return res.status(400).json({ error: 'Bad Request: Project ID is required' });
    }

    try {
      const membership = await prisma.projectMember.findUnique({
        where: {
          userId_projectId: {
            userId: user.uid,
            projectId,
          },
        },
      });

      if (!membership) {
        return res.status(403).json({ error: 'Forbidden: You are not a member of this project' });
      }

      if (!allowedRoles.includes(membership.role)) {
        return res.status(403).json({ error: 'Forbidden: Insufficient permissions for this action' });
      }

      req.projectMember = membership;
      next();
    } catch (error: any) {
      console.error('RBAC error:', error);
      return res.status(500).json({ error: 'Internal Server Error', details: error.message });
    }
  };
}
