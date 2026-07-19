import { NextResponse } from "next/server";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import type { ChallengeStorage } from "@/types/challenge";
import { isValidChallengeStorage } from "@/lib/challenge-storage";

export const dynamic = "force-dynamic";

const STATE_ID = "default";
const COLLECTION_NAME = "habitChallengeState";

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

export async function GET() {
  const db = getFirebaseDb();

  if (!db) {
    return NextResponse.json({ enabled: false, data: null }, { status: 200 });
  }

  let snapshot;

  try {
    snapshot = await db.collection(COLLECTION_NAME).doc(STATE_ID).get();
  } catch {
    return NextResponse.json({ enabled: true, error: "remote-read-failed" }, { status: 500 });
  }

  const data = snapshot.data()?.data;

  if (!snapshot.exists || !data) {
    return NextResponse.json({ enabled: true, data: null }, { status: 200 });
  }

  if (!isValidChallengeStorage(data)) {
    return NextResponse.json({ enabled: true, error: "remote-data-invalid" }, { status: 500 });
  }

  return NextResponse.json({ enabled: true, data }, { status: 200 });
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

  try {
    await db.collection(COLLECTION_NAME).doc(STATE_ID).set(
      {
        data: nextStorage satisfies ChallengeStorage,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
  } catch {
    return NextResponse.json({ enabled: true, error: "remote-save-failed" }, { status: 500 });
  }

  return NextResponse.json({ enabled: true, saved: true }, { status: 200 });
}
