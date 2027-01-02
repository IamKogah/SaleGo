import {authCore} from './auth-types';
import {sessionCore} from './auth-session-types';
import {secureSessionStorage} from './secure-session-store';
import {remoteCore} from './remote-types';
import {googleNative} from './google-native';
import {openBeta,openAccounts} from './build-mode';

const enabled=process.env.EXPO_PUBLIC_SALEGO_AUTH_BETA_ENABLED;
const apiKey=process.env.EXPO_PUBLIC_SALEGO_BETA_FIREBASE_API_KEY;
export const configStatus=authCore.configurationStatus(enabled,apiKey);
export const authConfigured=(!openBeta||openAccounts)&&configStatus==='READY';
export const authClient=authCore.createAuth({enabled,key:apiKey,fetcher:fetch,beforeDelete:openBeta&&!openAccounts?null:remoteCore.eraser(fetch)});
export const authSession=sessionCore.createSession({client:authClient,storage:secureSessionStorage});
export const remote=remoteCore.createRemote({fetcher:fetch,token:()=>authSession.token()});
export {googleNative};
