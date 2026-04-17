import { Composition } from "remotion";
import { MainVideo, lessonSchema } from "./MainVideo";
import { lessons } from "./lessons";

const FPS = 30;
// Title 75 + 3 points * 105 + takeaway 90 = 480 frames = 16s
const DURATION = 480;

export const RemotionRoot = () => {
  return (
    <>
      {Object.keys(lessons).map((id) => (
        <Composition
          key={id}
          id={`lesson-${id}`}
          component={MainVideo}
          durationInFrames={DURATION}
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
