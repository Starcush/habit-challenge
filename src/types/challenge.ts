export type PreviewAttendanceResult = "O" | "X";
export type AttendanceResult = PreviewAttendanceResult | null;
export type StorageStatus = "loading" | "ready" | "saving" | "saved" | "error";

export type ParsedParticipant = {
  order: number | null;
  name: string;
  result: PreviewAttendanceResult;
};

export type ParsedChallenge = {
  generation: number | null;
  day: number | null;
  participants: ParsedParticipant[];
  unparsedLines: string[];
  duplicatedNames: string[];
};

export type Participant = {
  id: string;
  name: string;
  results: Record<number, AttendanceResult>;
  createdAt: string;
  updatedAt: string;
};

export type ChallengeSession = {
  id: string;
  title: string;
  generation: number | null;
  participants: Participant[];
  startedAt: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ChallengeStorage = {
  version: 1;
  currentSessionId: string;
  sessions: Record<string, ChallengeSession>;
};

export type ChallengeBackup = {
  backupType: "habit-challenge-backup";
  schemaVersion: 1;
  exportedAt: string;
  data: ChallengeStorage;
};

export type DayOverwriteDiff = {
  changedParticipants: Array<{
    name: string;
    current: AttendanceResult;
    next: PreviewAttendanceResult;
  }>;
  newParticipants: string[];
  missingParticipants: string[];
};
