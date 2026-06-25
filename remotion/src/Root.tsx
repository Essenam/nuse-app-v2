import { Composition } from "remotion";
import { MainVideo, lessonSchema, getLessonDurationFrames } from "./MainVideo";
import manifestFr from "../public/audio/manifest.json";
import manifestEn from "../public/audio/manifest.en.json";
import manifestEw from "../public/audio/manifest.ew.json";

const FPS = 30;

export const RemotionRoot = () => {
  return (
    <>
      {/* French (default) — composition IDs match lesson keys, e.g. "lesson-1" */}
      {Object.keys(manifestFr).map((id) => (
        <Composition
          key={id}
          id={id}
          component={MainVideo}
          durationInFrames={getLessonDurationFrames(id, "fr")}
          fps={FPS}
          width={1080}
          height={1920}
          schema={lessonSchema}
          defaultProps={{ lessonId: id, lang: "fr" as const }}
        />
      ))}

      {/* English — composition IDs are suffixed, e.g. "lesson-1-en" */}
      {Object.keys(manifestEn).map((id) => (
        <Composition
          key={`${id}-en`}
          id={`${id}-en`}
          component={MainVideo}
          durationInFrames={getLessonDurationFrames(id, "en")}
          fps={FPS}
          width={1080}
          height={1920}
          schema={lessonSchema}
          defaultProps={{ lessonId: id, lang: "en" as const }}
        />
      ))}

      {/* Ewe — composition IDs are suffixed, e.g. "lesson-1-ew" */}
      {Object.keys(manifestEw).map((id) => (
        <Composition
          key={`${id}-ew`}
          id={`${id}-ew`}
          component={MainVideo}
          durationInFrames={getLessonDurationFrames(id, "ew")}
          fps={FPS}
          width={1080}
          height={1920}
          schema={lessonSchema}
          defaultProps={{ lessonId: id, lang: "ew" as const }}
        />
      ))}
    </>
  );
};
