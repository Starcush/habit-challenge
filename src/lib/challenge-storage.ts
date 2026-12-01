import type {
  AttendanceResult,
  ChallengeSession,
  ChallengeStorage,
  DayOverwriteDiff,
  ParsedParticipant,
  Participant,
} from "@/types/challenge";

export const STORAGE_KEY = "habit-challenge-storage";
export const BEFORE_RESTORE_KEY = "habit-challenge-storage-before-restore";
export const DAYS = Array.from({ length: 30 }, (_, index) => index + 1);

const createId = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

export function getGenerationSessionId(generation: number): string {
  return `generation-${generation}`;
}

export function emptyResults(): Record<number, AttendanceResult> {
  return DAYS.reduce<Record<number, AttendanceResult>>((acc, day) => {
    acc[day] = null;
    return acc;
  }, {});
}

export function createParticipant(name: string, now = new Date().toISOString()): Participant {
  return {
    id: createId("participant"),
    name,
    results: emptyResults(),
    createdAt: now,
    updatedAt: now,
  };
}

export function createSession(
  options: { id?: string; title?: string; generation?: number | null; participants?: Participant[] } = {},
): ChallengeSession {
  const now = new Date().toISOString();
  return {
    id: options.id ?? createId("session"),
    title: options.title ?? "새 습관 챌린지",
    generation: options.generation ?? null,
    participants: (options.participants ?? []).map((participant) => ({
      ...participant,
      id: createId("participant"),
      results: emptyResults(),
      createdAt: now,
      updatedAt: now,
    })),
    startedAt: now,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function createInitialStorage(): ChallengeStorage {
  const session = createSession({ id: getGenerationSessionId(1), generation: 1, title: "습관챌린지 1기" });
  return {
    version: 1,
    currentSessionId: session.id,
    sessions: {
      [session.id]: session,
    },
  };
}

export function getNextGeneration(storage: ChallengeStorage): number {
  return Math.max(0, ...Object.values(storage.sessions).map((session) => session.generation ?? 0)) + 1;
}

export function resolveImportGeneration(storage: ChallengeStorage, parsedGeneration: number | null): number {
  return parsedGeneration ?? storage.sessions[storage.currentSessionId]?.generation ?? getNextGeneration(storage);
}

export function hasSessionResults(session: ChallengeSession): boolean {
  return session.participants.some((participant) => Object.values(participant.results).some((result) => result !== null));
}

export function normalizeParticipant(participant: Participant): Participant {
  return {
    ...participant,
    results: DAYS.reduce<Record<number, AttendanceResult>>((acc, day) => {
      const value = participant.results?.[day];
      acc[day] = value === "O" || value === "X" ? value : null;
      return acc;
    }, {}),
  };
}

export function serializeStorage(storage: ChallengeStorage): string {
  return JSON.stringify(storage);
}

export function parseStoredStorage(value: string): ChallengeStorage {
  const parsed = JSON.parse(value) as unknown;
  if (!isValidChallengeStorage(parsed)) {
    throw new Error("invalid-storage");
  }
  return parsed;
}

export function readStorage(storageLike: Pick<Storage, "getItem">): ChallengeStorage | null {
  const raw = storageLike.getItem(STORAGE_KEY);
  return raw ? parseStoredStorage(raw) : null;
}

export function writeStorage(storageLike: Pick<Storage, "setItem">, storage: ChallengeStorage): void {
  storageLike.setItem(STORAGE_KEY, serializeStorage(storage));
}

export function isValidChallengeStorage(value: unknown): value is ChallengeStorage {
  if (!value || typeof value !== "object") return false;
  const storage = value as Partial<ChallengeStorage>;
  if (storage.version !== 1) return false;
  if (typeof storage.currentSessionId !== "string") return false;
  if (!storage.sessions || typeof storage.sessions !== "object" || Array.isArray(storage.sessions)) return false;
  if (!Object.prototype.hasOwnProperty.call(storage.sessions, storage.currentSessionId)) return false;

  return Object.values(storage.sessions).every((session) => {
    if (!session || typeof session !== "object") return false;
    const candidate = session as Partial<ChallengeSession>;
    if (typeof candidate.id !== "string" || typeof candidate.title !== "string") return false;
    if (candidate.generation !== null && typeof candidate.generation !== "number") return false;
    if (!Array.isArray(candidate.participants)) return false;
    if (typeof candidate.startedAt !== "string" || typeof candidate.createdAt !== "string") return false;
    if (candidate.completedAt !== null && typeof candidate.completedAt !== "string") return false;
    return candidate.participants.every((participant) => {
      if (!participant || typeof participant !== "object") return false;
      const person = participant as Partial<Participant>;
      if (typeof person.id !== "string" || typeof person.name !== "string") return false;
      if (!person.results || typeof person.results !== "object") return false;
      return Object.entries(person.results).every(([day, result]) => {
        const dayNumber = Number(day);
        return dayNumber >= 1 && dayNumber <= 30 && (result === "O" || result === "X" || result === null);
      });
    });
  });
}

export function hasExistingResultsForDay(session: ChallengeSession, day: number): boolean {
  return session.participants.some((participant) => participant.results[day] === "O" || participant.results[day] === "X");
}

export function getOverwriteDiff(
  session: ChallengeSession,
  day: number,
  incoming: ParsedParticipant[],
): DayOverwriteDiff {
  const incomingByName = new Map(incoming.map((participant) => [participant.name, participant.result]));
  const existingByName = new Map(session.participants.map((participant) => [participant.name, participant]));

  return {
    changedParticipants: incoming
      .map((participant) => {
        const existing = existingByName.get(participant.name);
        if (!existing) return null;
        const current = existing.results[day] ?? null;
        return current !== participant.result
          ? { name: participant.name, current, next: participant.result }
          : null;
      })
      .filter((value): value is DayOverwriteDiff["changedParticipants"][number] => Boolean(value)),
    newParticipants: incoming.filter((participant) => !existingByName.has(participant.name)).map((participant) => participant.name),
    missingParticipants: session.participants
      .filter((participant) => (participant.results[day] === "O" || participant.results[day] === "X") && !incomingByName.has(participant.name))
      .map((participant) => participant.name),
  };
}

export function applyDayResults(
  session: ChallengeSession,
  day: number,
  incoming: ParsedParticipant[],
  mode: "partial" | "overwrite",
): ChallengeSession {
  const now = new Date().toISOString();
  const incomingByName = new Map(incoming.map((participant) => [participant.name, participant.result]));
  const handledNames = new Set<string>();

  const participants = session.participants.map((participant) => {
    const nextResult = incomingByName.get(participant.name);
    if (!nextResult) {
      return mode === "overwrite"
        ? { ...participant, results: { ...participant.results, [day]: null }, updatedAt: now }
        : participant;
    }
    handledNames.add(participant.name);
    return {
      ...participant,
      results: { ...participant.results, [day]: nextResult },
      updatedAt: now,
    };
  });

  incoming.forEach((participant) => {
    if (handledNames.has(participant.name)) return;
    const newParticipant = createParticipant(participant.name, now);
    newParticipant.results[day] = participant.result;
    participants.push(newParticipant);
  });

  return {
    ...session,
    generation: session.generation ?? null,
    participants,
    updatedAt: now,
  };
}
