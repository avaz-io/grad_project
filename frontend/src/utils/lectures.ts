import type { Lecture } from "../api/types";

// Where a lecture is in its life:
//   recorded: a video you can watch any time
//   upcoming: a live lecture that has not started yet
//   live-now: a live lecture that is running at this moment
//   ended:    a live lecture that is over
export type LectureStatus = "recorded" | "upcoming" | "live-now" | "ended";

// A live lecture without a set length is counted as one hour long.
const DEFAULT_MINUTES = 60;

export function lectureStatus(lecture: Lecture, now: number = Date.now()): LectureStatus {
  if (lecture.lecture_type === "recorded") return "recorded";
  if (!lecture.starts_at) return "upcoming"; // live, but no date set yet

  const start = Date.parse(lecture.starts_at);
  const end = start + (lecture.duration_minutes ?? DEFAULT_MINUTES) * 60_000;
  if (now < start) return "upcoming";
  return now < end ? "live-now" : "ended";
}
