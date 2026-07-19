import * as XLSX from "xlsx";
import type { ChallengeSession } from "@/types/challenge";
import { DAYS } from "./challenge-storage";
import { getParticipantStats } from "./challenge-statistics";

export function createExcelFilename(session: ChallengeSession): string {
  const cleanTitle = session.title.trim().replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, "_");
  if (cleanTitle && cleanTitle !== "새 습관 챌린지") {
    return `${cleanTitle}_출석현황.xlsx`;
  }
  return `습관챌린지_${session.generation ?? "미지정"}기_출석현황.xlsx`;
}

export function downloadSessionExcel(session: ChallengeSession): void {
  const rows = session.participants.map((participant) => {
    const stats = getParticipantStats(participant);
    return {
      이름: participant.name,
      ...Object.fromEntries(DAYS.map((day) => [`Day ${day}`, participant.results[day] ?? ""])),
      "성공 횟수": stats.success,
      "실패 횟수": stats.fail,
      참여율: `${stats.rate}%`,
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows, {
    header: ["이름", ...DAYS.map((day) => `Day ${day}`), "성공 횟수", "실패 횟수", "참여율"],
  });
  worksheet["!cols"] = [{ wch: 14 }, ...DAYS.map(() => ({ wch: 8 })), { wch: 10 }, { wch: 10 }, { wch: 10 }];
  worksheet["!autofilter"] = { ref: XLSX.utils.encode_range(XLSX.utils.decode_range(worksheet["!ref"] ?? "A1:AI1")) };
  worksheet["!freeze"] = { xSplit: 1, ySplit: 1 };

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "출석현황");
  XLSX.writeFile(workbook, createExcelFilename(session), { bookType: "xlsx", compression: true });
}
