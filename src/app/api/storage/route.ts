import { NextResponse } from "next/server";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import type { ChallengeSession, ChallengeStorage } from "@/types/challenge";
import { getGenerationSessionId, isValidChallengeStorage } from "@/lib/challenge-storage";

export const dynamic = "force-dynamic";

const STATE_ID = "default";
const META_COLLECTION_NAME = "habitChallengeMeta";
const SESSIONS_COLLECTION_NAME = "habitChallengeSessions";
const LEGACY_COLLECTION_NAME = "habitChallengeState";

function getServiceAccountFromJson() {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

  if (!rawJson) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawJson) as {
      project_id?: string;
      projectId?: string;
      client_email?: string;
      clientEmail?: string;
      private_key?: string;
      privateKey?: string;
    };

    const projectId = parsed.project_id ?? parsed.projectId;
    const clientEmail = parsed.client_email ?? parsed.clientEmail;
    const privateKey = (parsed.private_key ?? parsed.privateKey)?.replace(/\\n/g, "\n");

    if (!projectId || !clientEmail || !privateKey) {
      return null;
    }

    return { projectId, clientEmail, privateKey };
  } catch {
    return null;
  }
}

function getFirebaseDb() {
  const serviceAccount = getServiceAccountFromJson() ?? {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
  };

  if (!serviceAccount.projectId || !serviceAccount.clientEmail || !serviceAccount.privateKey) {
    return null;
  }

  if (!getApps().length) {
    initializeApp({
      credential: cert({
        projectId: serviceAccount.projectId,
        clientEmail: serviceAccount.clientEmail,
        privateKey: serviceAccount.privateKey,
      }),
    });
  }

  return getFirestore();
}

function getSessionDocumentId(session: ChallengeSession): string {
  return session.generation ? getGenerationSessionId(session.generation) : session.id;
}

function normalizeStorageSessionIds(storage: ChallengeStorage): ChallengeStorage {
  const idMap = new Map<string, string>();
  const sessions = Object.values(storage.sessions).reduce<Record<string, ChallengeSession>>((acc, session) => {
    const id = getSessionDocumentId(session);
    idMap.set(session.id, id);
    acc[id] = {
      ...session,
      id,
      title: session.generation && session.title === "새 습관 챌린지" ? `습관챌린지 ${session.generation}기` : session.title,
    };
    return acc;
  }, {});

  const currentSessionId = idMap.get(storage.currentSessionId) ?? storage.currentSessionId;
  const fallbackSessionId = Object.keys(sessions)[0] ?? currentSessionId;

  return {
    version: 1,
    currentSessionId: sessions[currentSessionId] ? currentSessionId : fallbackSessionId,
    sessions,
  };
}

function buildStorageFromSessions(
  sessions: Record<string, ChallengeSession>,
  currentSessionId: string | null,
): ChallengeStorage | null {
  const sessionIds = Object.keys(sessions);
  if (sessionIds.length === 0) {
    return null;
  }

  const fallbackSessionId = [...sessionIds].sort((a, b) => {
    const left = sessions[a].updatedAt ?? sessions[a].createdAt;
    const right = sessions[b].updatedAt ?? sessions[b].createdAt;
    return right.localeCompare(left);
  })[0];
  const selectedSessionId = currentSessionId && sessions[currentSessionId] ? currentSessionId : fallbackSessionId;
  const storage: ChallengeStorage = {
    version: 1,
    currentSessionId: selectedSessionId,
    sessions,
  };

  return isValidChallengeStorage(storage) ? storage : null;
}

async function readLegacyStorage(db: ReturnType<typeof getFirestore>): Promise<ChallengeStorage | null> {
  const snapshot = await db.collection(LEGACY_COLLECTION_NAME).doc(STATE_ID).get();
  const data = snapshot.data()?.data;

  if (!snapshot.exists || !data || !isValidChallengeStorage(data)) {
    return null;
  }

  return normalizeStorageSessionIds(data);
}

export async function GET() {
  const db = getFirebaseDb();

  if (!db) {
    return NextResponse.json({ enabled: false, data: null }, { status: 200 });
  }

  let metaSnapshot;
  let sessionsSnapshot;

  try {
    [metaSnapshot, sessionsSnapshot] = await Promise.all([
      db.collection(META_COLLECTION_NAME).doc(STATE_ID).get(),
      db.collection(SESSIONS_COLLECTION_NAME).get(),
    ]);
  } catch {
    return NextResponse.json({ enabled: true, error: "remote-read-failed" }, { status: 500 });
  }

  const sessions = sessionsSnapshot.docs.reduce<Record<string, ChallengeSession>>((acc, doc) => {
    const session = doc.data() as ChallengeSession;
    acc[doc.id] = {
      ...session,
      id: doc.id,
    };
    return acc;
  }, {});
  const currentSessionId = typeof metaSnapshot.data()?.currentSessionId === "string"
    ? (metaSnapshot.data()?.currentSessionId as string)
    : null;
  const storage = buildStorageFromSessions(sessions, currentSessionId);

  if (storage) {
    return NextResponse.json({ enabled: true, data: storage }, { status: 200 });
  }

  try {
    const legacyStorage = await readLegacyStorage(db);
    if (legacyStorage) {
      return NextResponse.json({ enabled: true, data: legacyStorage }, { status: 200 });
    }
  } catch {
    return NextResponse.json({ enabled: true, error: "remote-read-failed" }, { status: 500 });
  }

  return NextResponse.json({ enabled: true, data: null }, { status: 200 });
}

export async function PUT(request: Request) {
  const db = getFirebaseDb();

  if (!db) {
    return NextResponse.json({ enabled: false }, { status: 200 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ enabled: true, error: "invalid-json" }, { status: 400 });
  }

  const nextStorage = (body as { data?: unknown })?.data;

  if (!isValidChallengeStorage(nextStorage)) {
    return NextResponse.json({ enabled: true, error: "invalid-storage" }, { status: 400 });
  }

  const normalizedStorage = normalizeStorageSessionIds(nextStorage);

  try {
    const batch = db.batch();
    const now = new Date().toISOString();
    const sessionsRef = db.collection(SESSIONS_COLLECTION_NAME);
    const existingSessionDocs = await sessionsRef.get();
    const nextSessionIds = new Set(Object.keys(normalizedStorage.sessions));

    existingSessionDocs.docs.forEach((doc) => {
      if (!nextSessionIds.has(doc.id)) {
        batch.delete(doc.ref);
      }
    });

    Object.values(normalizedStorage.sessions).forEach((session) => {
      batch.set(sessionsRef.doc(session.id), session satisfies ChallengeSession, { merge: true });
    });

    batch.set(
      db.collection(META_COLLECTION_NAME).doc(STATE_ID),
      {
        version: 1,
        currentSessionId: normalizedStorage.currentSessionId,
        updatedAt: now,
      },
      { merge: true },
    );

    await batch.commit();
  } catch {
    return NextResponse.json({ enabled: true, error: "remote-save-failed" }, { status: 500 });
  }

  return NextResponse.json({ enabled: true, saved: true }, { status: 200 });
}
