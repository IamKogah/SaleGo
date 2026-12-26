// Safe default for the dependency-free Expo Go branch.
// An optional ignored .native.ts adapter is installed locally only after expo-secure-store.
import type {SecureSessionStorage} from './auth-session-types';
export const secureSessionStorage:SecureSessionStorage|null=null;
