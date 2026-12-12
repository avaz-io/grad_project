import { getCourses, getLectures, getMentors, getTutors } from "../api/client";
import { useApi } from "../api/useApi";
import CallToAction from "../components/home/CallToAction";
import FeaturedCourses from "../components/home/FeaturedCourses";
import FeatureList from "../components/home/FeatureList";
import FreeLectures from "../components/home/FreeLectures";
import Hero from "../components/home/Hero";
import PeopleCarousel from "../components/home/PeopleCarousel";
import Reviews from "../components/home/Reviews";
import Stats from "../components/home/Stats";
import Steps from "../components/home/Steps";

// The landing page. It loads each list once and hands it to the sections
// that need it (the hero, featured courses, free lectures and the stats all
// share the same data). Each list loads on its own, so one failing request
// only affects the sections that use it.
export default function Home() {
  const tutors = useApi(getTutors);
  const mentors = useApi(getMentors);
  const courses = useApi(() => getCourses({ subject: "", level: "" }));
  const lectures = useApi(getLectures);

  return (
    <>
      <Hero tutors={tutors.data} lectures={lectures.data} />
      {tutors.data && mentors.data && <PeopleCarousel tutors={tutors.data} mentors={mentors.data} />}
      <FeatureList />
      <Steps />
      <FeaturedCourses
        courses={courses.data}
        loading={courses.loading}
        error={courses.error}
        onRetry={courses.retry}
      />
      <FreeLectures
        lectures={lectures.data}
        loading={lectures.loading}
        error={lectures.error}
        onRetry={lectures.retry}
      />
      <Stats
        tutors={tutors.data?.length ?? null}
        mentors={mentors.data?.length ?? null}
        courses={courses.data?.length ?? null}
        lectures={lectures.data?.length ?? null}
      />
      <Reviews />
      <CallToAction />
    </>
  );
}
