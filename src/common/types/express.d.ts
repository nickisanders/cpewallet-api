import { PrivyVerifiedClaims } from '../strategies/privy.strategy';

declare global {
  namespace Express {
    interface Request {
      user?: PrivyVerifiedClaims;
    }
  }
}

export {};
