import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { SaveData, SnakeInjuryId } from './state';

export const APP_VERSION = '4.5.2';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export interface OnlineReleaseInfo {
  latestVersion: string;
  minSupportedVersion: string;
  changelogEs: string;
  changelogPt: string;
  changelogEn: string;
  webUrl?: string;
  godotZipUrl?: string;
  apkUrl?: string;
  hotfixMessageEs?: string;
  hotfixMessagePt?: string;
  hotfixMessageEn?: string;
}

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map(provider => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  testConnection();
}

export function subscribeAuth(cb: (user: User | null) => void) {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmail(email: string, password: string, displayName?: string) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = (displayName ?? '').trim().slice(0, 80);
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName });
  }
  return cred;
}

export async function resetEmailPassword(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function logOutFirebase() {
  return signOut(auth);
}

function sanitizeStringArray(arr: unknown, maxLen: number): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((v): v is string => typeof v === 'string' && v.length > 0 && v.length <= 80)
    .slice(0, maxLen);
}

function sanitizeInventory(inv: Record<string, number> | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  if (!inv) return out;
  for (const [k, v] of Object.entries(inv).slice(0, 32)) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      out[k.slice(0, 32)] = Math.max(0, Math.min(999, Math.round(v)));
    }
  }
  return out;
}

function sanitizeFlags(flags: Record<string, string | number | boolean> | undefined): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  if (!flags) return out;
  for (const [k, v] of Object.entries(flags).slice(0, 64)) {
    if (typeof v === 'boolean' || typeof v === 'number') out[k.slice(0, 36)] = v;
    else if (typeof v === 'string') out[k.slice(0, 36)] = v.slice(0, 60);
  }
  return out;
}

function buildSavePayload(uid: string, save: SaveData, displayName: string) {
  const validInjuries = sanitizeStringArray(save.injuries, 3).filter(
    (s): s is SnakeInjuryId => s === 'mapanare' || s === 'cascabel' || s === 'cuaima',
  );
  const payload: Record<string, unknown> = {
    ownerId: uid,
    displayName: displayName.slice(0, 80),
    platform: 'web',
    version: APP_VERSION,
    objective: Math.max(0, Math.min(100, Math.floor(save.objective ?? 0))),
    level: Math.max(1, Math.min(20, Math.floor(save.level ?? 1))),
    lives: Math.max(0, Math.min(10, Math.floor(save.lives ?? 3))),
    rpgXp: Math.max(0, Math.min(1000000, Math.floor(save.rpgXp ?? 0))),
    rpgSkillLevel: Math.max(1, Math.min(100, Math.floor(save.rpgSkillLevel ?? 1))),
    hunger: Math.max(0, Math.min(100, Math.round(save.hunger ?? 100))),
    seed: Number.isFinite(save.seed) ? Math.floor(save.seed) : 20260417,
    outfit: (save.outfit || 'campo').slice(0, 40),
    puzzleSolved: Boolean(save.puzzleSolved),
    inventory: sanitizeInventory(save.inventory),
    gallery: sanitizeStringArray(save.gallery, 64),
    injuries: validInjuries,
    clearedCurses: sanitizeStringArray(save.clearedCurses, 24),
    usedTasks: sanitizeStringArray(save.usedTasks, 24),
    usedRiddles: sanitizeStringArray(save.usedRiddles, 24),
    collectedFruits: sanitizeStringArray(save.collectedFruits, 40),
    relics: sanitizeStringArray(save.relics, 32),
    trials: sanitizeStringArray(save.trials, 24),
    discoveredPois: sanitizeStringArray(save.discoveredPois, 64),
    mysteryClues: sanitizeStringArray(save.mysteryClues, 24),
    ambushesCleared: sanitizeStringArray(save.ambushesCleared, 24),
    seen: sanitizeStringArray(save.seen, 150),
    flags: sanitizeFlags(save.flags),
    updatedAt: serverTimestamp(),
  };
  if (save.pos) {
    payload.pos = {
      x: Math.round(save.pos.x * 100) / 100,
      z: Math.round(save.pos.z * 100) / 100,
      yaw: Math.round(save.pos.yaw * 1000) / 1000,
      canoe: {
        x: Math.round(save.pos.canoe.x * 100) / 100,
        z: Math.round(save.pos.canoe.z * 100) / 100,
        yaw: Math.round(save.pos.canoe.yaw * 1000) / 1000,
        inside: Boolean(save.pos.canoe.inside),
      },
    };
  }
  return payload;
}

let hasExistingCloudDoc = false;
let lastSyncFingerprint = '';

/** Carrega o progresso da nuvem (compatível entre Web, Godot 4.5 e Android APK). */
export async function loadCloudSave(uid: string): Promise<Partial<SaveData> | null> {
  const path = `playerSaves/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'playerSaves', uid));
    if (!snap.exists()) {
      hasExistingCloudDoc = false;
      return null;
    }
    hasExistingCloudDoc = true;
    const d = snap.data();
    return {
      objective: typeof d.objective === 'number' ? d.objective : undefined,
      level: typeof d.level === 'number' ? d.level : undefined,
      lives: typeof d.lives === 'number' ? d.lives : undefined,
      rpgXp: typeof d.rpgXp === 'number' ? d.rpgXp : undefined,
      rpgSkillLevel: typeof d.rpgSkillLevel === 'number' ? d.rpgSkillLevel : undefined,
      hunger: typeof d.hunger === 'number' ? d.hunger : undefined,
      seed: typeof d.seed === 'number' ? d.seed : undefined,
      outfit: typeof d.outfit === 'string' ? d.outfit : undefined,
      puzzleSolved: typeof d.puzzleSolved === 'boolean' ? d.puzzleSolved : undefined,
      inventory: typeof d.inventory === 'object' && d.inventory ? d.inventory : undefined,
      gallery: Array.isArray(d.gallery) ? d.gallery : undefined,
      injuries: Array.isArray(d.injuries) ? d.injuries : undefined,
      clearedCurses: Array.isArray(d.clearedCurses) ? d.clearedCurses : undefined,
      usedTasks: Array.isArray(d.usedTasks) ? d.usedTasks : undefined,
      usedRiddles: Array.isArray(d.usedRiddles) ? d.usedRiddles : undefined,
      collectedFruits: Array.isArray(d.collectedFruits) ? d.collectedFruits : undefined,
      relics: Array.isArray(d.relics) ? d.relics : undefined,
      trials: Array.isArray(d.trials) ? d.trials : undefined,
      discoveredPois: Array.isArray(d.discoveredPois) ? d.discoveredPois : undefined,
      mysteryClues: Array.isArray(d.mysteryClues) ? d.mysteryClues : undefined,
      ambushesCleared: Array.isArray(d.ambushesCleared) ? d.ambushesCleared : undefined,
      seen: Array.isArray(d.seen) ? d.seen : undefined,
      flags: typeof d.flags === 'object' && d.flags ? d.flags : undefined,
      pos: typeof d.pos === 'object' && d.pos ? d.pos : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/** Salva o progresso na nuvem evitando escritas redundantes (quota-friendly). */
export async function syncCloudSave(uid: string, save: SaveData, displayName = 'Sander', force = false): Promise<boolean> {
  const payload = buildSavePayload(uid, save, displayName);
  const fp = JSON.stringify({ ...payload, updatedAt: 0 });
  if (!force && fp === lastSyncFingerprint) return false;
  lastSyncFingerprint = fp;

  const ref = doc(db, 'playerSaves', uid);
  const path = `playerSaves/${uid}`;
  try {
    if (!hasExistingCloudDoc) {
      const existing = await getDoc(ref);
      hasExistingCloudDoc = existing.exists();
    }
    if (!hasExistingCloudDoc) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      hasExistingCloudDoc = true;
    } else {
      const { ownerId: _omit, ...updatePayload } = payload;
      await updateDoc(ref, updatePayload);
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, hasExistingCloudDoc ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

/** Ouve em tempo real atualizações online publicadas em /appReleases/current. */
export function subscribeOnlineRelease(onRelease: (info: OnlineReleaseInfo | null) => void) {
  const path = 'appReleases/current';
  const ref = doc(db, 'appReleases', 'current');
  return onSnapshot(
    ref,
    snap => {
      if (!snap.exists()) {
        onRelease(null);
        return;
      }
      const d = snap.data();
      onRelease({
        latestVersion: String(d.latestVersion ?? APP_VERSION),
        minSupportedVersion: String(d.minSupportedVersion ?? APP_VERSION),
        changelogEs: String(d.changelogEs ?? ''),
        changelogPt: String(d.changelogPt ?? ''),
        changelogEn: String(d.changelogEn ?? ''),
        webUrl: typeof d.webUrl === 'string' ? d.webUrl : undefined,
        godotZipUrl: typeof d.godotZipUrl === 'string' ? d.godotZipUrl : undefined,
        apkUrl: typeof d.apkUrl === 'string' ? d.apkUrl : undefined,
        hotfixMessageEs: typeof d.hotfixMessageEs === 'string' ? d.hotfixMessageEs : undefined,
        hotfixMessagePt: typeof d.hotfixMessagePt === 'string' ? d.hotfixMessagePt : undefined,
        hotfixMessageEn: typeof d.hotfixMessageEn === 'string' ? d.hotfixMessageEn : undefined,
      });
    },
    error => {
      handleFirestoreError(error, OperationType.GET, path);
    },
  );
}

/** Publica nova versão/aviso online em /appReleases/current (apenas admin verificado). */
export async function publishOnlineRelease(info: OnlineReleaseInfo) {
  const path = 'appReleases/current';
  const ref = doc(db, 'appReleases', 'current');
  const cleanPayload: Record<string, unknown> = {
    latestVersion: info.latestVersion.slice(0, 24),
    minSupportedVersion: info.minSupportedVersion.slice(0, 24),
    changelogEs: info.changelogEs.slice(0, 500),
    changelogPt: info.changelogPt.slice(0, 500),
    changelogEn: info.changelogEn.slice(0, 500),
    updatedAt: serverTimestamp(),
  };
  if (info.webUrl) cleanPayload.webUrl = info.webUrl.slice(0, 240);
  if (info.godotZipUrl) cleanPayload.godotZipUrl = info.godotZipUrl.slice(0, 240);
  if (info.apkUrl) cleanPayload.apkUrl = info.apkUrl.slice(0, 240);
  if (info.hotfixMessageEs) cleanPayload.hotfixMessageEs = info.hotfixMessageEs.slice(0, 240);
  if (info.hotfixMessagePt) cleanPayload.hotfixMessagePt = info.hotfixMessagePt.slice(0, 240);
  if (info.hotfixMessageEn) cleanPayload.hotfixMessageEn = info.hotfixMessageEn.slice(0, 240);

  try {
    await setDoc(ref, cleanPayload, { merge: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map(n => parseInt(n, 10) || 0);
  const pb = b.split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}
