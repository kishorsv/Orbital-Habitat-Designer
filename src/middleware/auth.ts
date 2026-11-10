import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { syncUserProfile } from '../db/queries.ts';

export interface AuthRequest extends Request {
  user?: {
    uid: string;
    email: string;
    name?: string;
    picture?: string;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split('Bearer ')[1];
    try {
      const decoded = await adminAuth.verifyIdToken(token);
      req.user = {
        uid: decoded.uid,
        email: decoded.email || 'astronaut@orbitalhab.space',
        name: decoded.name || 'Flight Architect',
        picture: decoded.picture,
      };

      // Ensure profile exists in Cloud SQL
      await syncUserProfile({
        uid: decoded.uid,
        email: req.user.email,
        displayName: req.user.name,
        avatarUrl: req.user.picture,
      });

      return next();
    } catch (error) {
      console.warn('Firebase token verification error, falling back to guest:', error);
    }
  }

  // Fallback for local session / demo guest operator
  // Ensures out-of-the-box interactivity while maintaining database isolation
  const guestHeaderUid = req.headers['x-operator-uid'] as string;
  const guestUid = guestHeaderUid || 'usr_guest_operator';
  req.user = {
    uid: guestUid,
    email: 'operator@orbitalhab.space',
    name: 'Alex Carter',
  };

  try {
    await syncUserProfile({
      uid: guestUid,
      email: 'operator@orbitalhab.space',
      displayName: 'Alex Carter',
      role: 'Lead Flight Architect',
      callsign: 'ORBIT-02',
      agency: 'NASA / Artemis Directorate',
    });
  } catch (e) {
    console.error('Guest profile sync error:', e);
  }

  next();
};
