import type { ChallengeSession, Participant } from "@/types/challenge";
import { DAYS } from "./challenge-storage";

export function getParticipantStats(participant: Participant) {
  const values = DAYS.map((day) => participant.results[day]);
  const success = values.filter((value) => value === "O").length;
  const fail = values.filter((value) => value === "X").length;
  const total = success + fail;
  return {
    success,
    fail,
    rate: total > 0 ? Math.round((success / total) * 1000) / 10 : 0,
  };
}

export function getSessionStats(session: ChallengeSession) {
  const participantStats = session.participants.map(getParticipantStats);
  const filledDays = DAYS.filter((day) =>
    session.participants.some((participant) => participant.results[day] === "O" || participant.results[day] === "X"),
  ).length;
  const totalO = participantStats.reduce((sum, stats) => sum + stats.success, 0);
  const totalX = participantStats.reduce((sum, stats) => sum + stats.fail, 0);
  const denominator = totalO + totalX;
  return {
    participantCount: session.participants.length,
    filledDays,
    totalO,
    totalX,
    averageRate: denominator > 0 ? Math.round((totalO / denominator) * 1000) / 10 : 0,
  };
}
