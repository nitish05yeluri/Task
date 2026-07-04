import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

declare global {
  namespace Express {
    interface Request {
      user?: {
        uid: string;
        email: string;
      };
    }
  }
}

const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'task-faad5';

let publicKeysCache: { [key: string]: string } = {};
let cacheExpiry = 0;

async function getGooglePublicKeys(): Promise<{ [key: string]: string }> {
  const now = Date.now();
  if (Object.keys(publicKeysCache).length > 0 && now < cacheExpiry) {
    return publicKeysCache;
  }

  try {
    const res = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
    const data = await res.json() as { [key: string]: string };
    publicKeysCache = data;
    cacheExpiry = now + 60 * 60 * 1000; // 1 hour cache
    return data;
  } catch (error) {
    console.error('Error fetching Google public keys:', error);
    throw new Error('Failed to fetch authentication certificates');
  }
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing or invalid token format' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decodedToken = jwt.decode(token, { complete: true });
    if (!decodedToken || typeof decodedToken === 'string' || !decodedToken.header.kid) {
      return res.status(401).json({ error: 'Unauthorized: Invalid token format' });
    }

    const kid = decodedToken.header.kid;
    const publicKeys = await getGooglePublicKeys();
    const cert = publicKeys[kid];

    if (!cert) {
      return res.status(401).json({ error: 'Unauthorized: Invalid signing key' });
    }

    const decoded = jwt.verify(token, cert, {
      algorithms: ['RS256'],
      audience: FIREBASE_PROJECT_ID,
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
    }) as any;

    req.user = {
      uid: decoded.sub,
      email: decoded.email,
    };

    next();
  } catch (error: any) {
    console.error('Token verification failed:', error.message);
    return res.status(401).json({ error: 'Unauthorized: Token verification failed', details: error.message });
  }
}
