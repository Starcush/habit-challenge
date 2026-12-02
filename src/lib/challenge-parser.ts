import type { ParsedChallenge, ParsedParticipant } from "@/types/challenge";

const DAY_PATTERN = /D\s*\+\s*(\d{1,2})/i;
const GENERATION_PATTERN = /(\d+)\s*기/;
const PARTICIPANT_PATTERN = /^\s*(?:(\d+)\s*[\.)]?\s*)?(.+?)\s*[:：]\s*(.*?)\s*$/u;

export const SAMPLE_INPUT = `🔥모두 모두 텐코어 레벨업 1기 D+1일🔥
1. 김윤정 :🔥
2. 유훈열 :👍
3. 김현석 :😁
4. 조준현 :🔥
5. 강련오 :🔥🔥🔥
6. 양성민 :❣️
7. 최아리찬 :✔️
8. 강예린 : 오메가3 더블엑스챙기기!
9. 서정근 :
10. 백수정 :
11.정윤주 : 🎄
12.윤애자 :내면근력-짐 머피(88p~103p), 트루콜라겐(써니스카이)영상
13. 배소현 : 💪🏻
14. 김연숙 : ▪︎전승환- 내가 원하는 것을 나도 모를 때(141P~154P까지)
▪︎손재모-암웨이 사업, 뭘 해야 되냐구요???`;

function normalizeLine(value: string): string {
  return value.replace(/\u00a0|\u2007|\u202f/g, " ").replace(/\s+/g, " ").trim();
}

const NUMBERED_LINE_PATTERN = /^\s*\d+\s*[\.)]/;

/**
 * Generation and day are read only from the header (lines before the first
 * participant), so participant content such as "물 2기 마시기" or "D+3 완료"
 * is never mistaken for the challenge's generation or day.
 *
 * A line without a colon right after a participant who already wrote something
 * is treated as the rest of that participant's content. After a participant
 * with empty content it stays unparsed, so a stray line never turns an X into O.
 */
export function parseChallengeText(input: string): ParsedChallenge {
  const normalizedInput = input.replace(/\r\n?/g, "\n");
  const lines = normalizedInput
    .split("\n")
    .map(normalizeLine)
    .filter(Boolean);

  const headerLines: string[] = [];
  const participants: ParsedParticipant[] = [];
  const unparsedLines: string[] = [];
  const duplicatedNames: string[] = [];
  const seenNames = new Set<string>();

  for (const line of lines) {
    const inHeader = participants.length === 0;
    if (inHeader && (/^\[.*\]$/.test(line) || DAY_PATTERN.test(line))) {
      headerLines.push(line);
      continue;
    }

    const match = line.match(PARTICIPANT_PATTERN);
    if (!match) {
      const previous = participants.at(-1);
      if (previous?.result === "O" && !NUMBERED_LINE_PATTERN.test(line)) {
        continue;
      }
      unparsedLines.push(line);
      continue;
    }

    const [, orderText, rawName, rawContent] = match;
    const name = normalizeLine(rawName);
    if (!name) {
      unparsedLines.push(line);
      continue;
    }

    if (seenNames.has(name) && !duplicatedNames.includes(name)) {
      duplicatedNames.push(name);
    }
    seenNames.add(name);

    participants.push({
      order: orderText ? Number(orderText) : null,
      name,
      result: rawContent.trim().length > 0 ? "O" : "X",
    });
  }

  const headerText = headerLines.join(" ");
  const generationMatch = headerText.match(GENERATION_PATTERN);
  const dayMatch = headerText.match(DAY_PATTERN);

  return {
    generation: generationMatch ? Number(generationMatch[1]) : null,
    day: dayMatch ? Number(dayMatch[1]) : null,
    participants,
    unparsedLines,
    duplicatedNames,
  };
}

export function isValidDay(day: number | null): day is number {
  return typeof day === "number" && Number.isInteger(day) && day >= 1 && day <= 30;
}
