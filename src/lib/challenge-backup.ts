import type { ChallengeBackup, ChallengeStorage } from "@/types/challenge";
import { isValidChallengeStorage } from "./challenge-storage";

export function createBackupFilename(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const min = pad(date.getMinutes());
  return `습관챌린지_백업_${yyyy}-${mm}-${dd}_${hh}${min}.json`;
}

export function createChallengeBackup(storage: ChallengeStorage, date = new Date()): ChallengeBackup {
  return {
    backupType: "habit-challenge-backup",
    schemaVersion: 1,
    exportedAt: date.toISOString(),
    data: storage,
  };
}

export function isValidChallengeBackup(value: unknown): value is ChallengeBackup {
  if (!value || typeof value !== "object") return false;
  const backup = value as Partial<ChallengeBackup>;
  return (
    backup.backupType === "habit-challenge-backup" &&
    backup.schemaVersion === 1 &&
    typeof backup.exportedAt === "string" &&
    isValidChallengeStorage(backup.data)
  );
}

export function getBackupPreview(backup: ChallengeBackup) {
  const sessions = Object.values(backup.data.sessions);
  const participants = sessions.flatMap((session) => session.participants);
  return {
    exportedAt: backup.exportedAt,
    sessionCount: sessions.length,
    currentTitle: backup.data.sessions[backup.data.currentSessionId]?.title ?? "-",
    participantCount: participants.length,
    totalO: participants.reduce((count, participant) => count + Object.values(participant.results).filter((value) => value === "O").length, 0),
    totalX: participants.reduce((count, participant) => count + Object.values(participant.results).filter((value) => value === "X").length, 0),
  };
}
