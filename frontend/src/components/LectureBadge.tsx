import type { Lecture } from "../api/types";
import { useLanguage } from "../context/LanguageContext";
import { lectureStatus } from "../utils/lectures";
import { Badge } from "./ui";

// The badge that says what kind of lecture this is right now:
// "Live now" (pulsing dot), "Live" (coming up), "Ended" or "Recorded".
export default function LectureBadge({ lecture }: { lecture: Lecture }) {
  const { t } = useLanguage();

  switch (lectureStatus(lecture)) {
    case "live-now":
      return (
        <Badge variant="solid" live>
          {t("lectures.liveNow")}
        </Badge>
      );
    case "upcoming":
      return <Badge variant="accent">{t("lectures.live")}</Badge>;
    case "ended":
      return <Badge>{t("lectures.ended")}</Badge>;
    default:
      return <Badge>{t("lectures.recorded")}</Badge>;
  }
}
