// Expo Go cannot initiate the native Google OAuth flow.
// The future development build supplies the native adapter; no fake button or credentials.
import type {GoogleAdapter} from './auth-session-types';
export const googleNative:GoogleAdapter={available:false,chooseToken:async()=>null,signOut:async()=>{}};
