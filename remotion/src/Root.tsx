import { Composition } from "remotion";
import { MainVideo, lessonSchema, getLessonDurationFrames } from "./MainVideo";
import manifest from "../public/audio/manifest.json";

const FPS = 30;

export const RemotionRoot = () => {
  return (
    <>
      {Object.keys(manifest).map((id) => (
        <Composition
          key={id}
          id={id}
          component={MainVideo}
          durationInFrames={getLessonDurationFrames(id)}
          fps={FPS}
          width={1080}
          height={1920}
          schema={lessonSchema}
          defaultProps={{ lessonId: id }}
        />
      ))}
    </>
  );
};
