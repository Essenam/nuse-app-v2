import React from "react";
import { z } from "zod";
import {
  AbsoluteFill,
  Series,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";
import { loadFont as loadFraunces } from "@remotion/google-fonts/Fraunces";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { lessons } from "./lessons";

const { fontFamily: displayFont } = loadFraunces("normal", {
  weights: ["700", "900"],
  subsets: ["latin"],
});
const { fontFamily: bodyFont } = loadInter("normal", {
  weights: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

// NUSE palette
const COLORS = {
  cream: "#FFF8F0",
  creamDeep: "#FBEBD0",
  gold: "#D4A017",
  goldLight: "#E8C254",
  terracotta: "#C75B39",
  brown: "#3D2817",
  brownSoft: "#5C4030",
  white: "#FFFFFF",
};

export const lessonSchema = z.object({
  lessonId: z.string(),
});

// ---------- Background ----------
const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 60) * 30;
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(160deg, ${COLORS.cream} 0%, ${COLORS.creamDeep} 100%)`,
      }}
    >
      {/* Floating circles */}
      <div
        style={{
          position: "absolute",
          top: -120 + drift,
          right: -100,
          width: 500,
          height: 500,
          borderRadius: "50%",
          background: COLORS.goldLight,
          opacity: 0.18,
          filter: "blur(40px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -150 - drift,
          left: -120,
          width: 600,
          height: 600,
          borderRadius: "50%",
          background: COLORS.terracotta,
          opacity: 0.12,
          filter: "blur(50px)",
        }}
      />
    </AbsoluteFill>
  );
};

// ---------- Title scene ----------
const TitleScene: React.FC<{ emoji: string; title: string; subtitle: string }> = ({
  emoji,
  title,
  subtitle,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const emojiSpring = spring({ frame, fps, config: { damping: 10, stiffness: 120 } });
  const emojiScale = interpolate(emojiSpring, [0, 1], [0, 1]);

  const titleSpring = spring({
    frame: frame - 12,
    fps,
    config: { damping: 18, stiffness: 140 },
  });
  const titleY = interpolate(titleSpring, [0, 1], [60, 0]);
  const titleOpacity = interpolate(titleSpring, [0, 1], [0, 1]);

  const subSpring = spring({
    frame: frame - 24,
    fps,
    config: { damping: 20, stiffness: 130 },
  });
  const subY = interpolate(subSpring, [0, 1], [40, 0]);
  const subOpacity = interpolate(subSpring, [0, 1], [0, 1]);

  const exit = interpolate(frame, [60, 75], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: 80,
        textAlign: "center",
        opacity: exit,
      }}
    >
      <div style={{ fontSize: 240, transform: `scale(${emojiScale})`, marginBottom: 40 }}>
        {emoji}
      </div>
      <div
        style={{
          fontFamily: displayFont,
          fontWeight: 900,
          fontSize: 110,
          lineHeight: 1.05,
          color: COLORS.brown,
          transform: `translateY(${titleY}px)`,
          opacity: titleOpacity,
          letterSpacing: "-0.02em",
        }}
      >
        {title}
      </div>
      <div
        style={{
          marginTop: 36,
          fontFamily: bodyFont,
          fontWeight: 500,
          fontSize: 44,
          lineHeight: 1.3,
          color: COLORS.brownSoft,
          transform: `translateY(${subY}px)`,
          opacity: subOpacity,
          maxWidth: 800,
        }}
      >
        {subtitle}
      </div>
      {/* Accent bar */}
      <div
        style={{
          marginTop: 60,
          width: interpolate(titleSpring, [0, 1], [0, 200]),
          height: 8,
          borderRadius: 4,
          background: COLORS.gold,
        }}
      />
    </AbsoluteFill>
  );
};

// ---------- Point scene ----------
const PointScene: React.FC<{
  index: number;
  total: number;
  emoji: string;
  title: string;
  detail: string;
  number?: string;
  numberLabel?: string;
}> = ({ index, total, emoji, title, detail, number, numberLabel }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const inSpring = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });
  const cardY = interpolate(inSpring, [0, 1], [80, 0]);
  const cardOp = interpolate(inSpring, [0, 1], [0, 1]);

  const emojiSpring = spring({ frame: frame - 8, fps, config: { damping: 9, stiffness: 140 } });
  const emojiScale = interpolate(emojiSpring, [0, 1], [0, 1]);

  const numSpring = spring({ frame: frame - 28, fps, config: { damping: 14 } });
  const numScale = interpolate(numSpring, [0, 1], [0.5, 1]);
  const numOp = interpolate(numSpring, [0, 1], [0, 1]);

  const exit = interpolate(frame, [90, 105], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // Step indicator dots
  const dots = Array.from({ length: total }).map((_, i) => (
    <div
      key={i}
      style={{
        width: i === index ? 40 : 16,
        height: 16,
        borderRadius: 8,
        background: i === index ? COLORS.gold : COLORS.brownSoft + "33",
        transition: "none",
      }}
    />
  ));

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: 80,
        opacity: exit,
      }}
    >
      {/* Step counter */}
      <div
        style={{
          position: "absolute",
          top: 120,
          fontFamily: bodyFont,
          fontWeight: 700,
          fontSize: 36,
          color: COLORS.terracotta,
          letterSpacing: "0.12em",
          opacity: cardOp,
        }}
      >
        ÉTAPE {index + 1} / {total}
      </div>

      {/* Card */}
      <div
        style={{
          width: "100%",
          maxWidth: 880,
          background: COLORS.white,
          borderRadius: 48,
          padding: "80px 60px",
          boxShadow: "0 30px 80px rgba(61, 40, 23, 0.15)",
          transform: `translateY(${cardY}px)`,
          opacity: cardOp,
          textAlign: "center",
          border: `2px solid ${COLORS.gold}22`,
        }}
      >
        <div
          style={{
            fontSize: 200,
            marginBottom: 24,
            transform: `scale(${emojiScale})`,
            display: "inline-block",
          }}
        >
          {emoji}
        </div>
        <div
          style={{
            fontFamily: displayFont,
            fontWeight: 900,
            fontSize: 84,
            lineHeight: 1.1,
            color: COLORS.brown,
            marginBottom: 24,
          }}
        >
          {title}
        </div>
        {number ? (
          <div style={{ marginTop: 20, marginBottom: 16 }}>
            <div
              style={{
                fontFamily: displayFont,
                fontWeight: 900,
                fontSize: 140,
                lineHeight: 1,
                color: COLORS.terracotta,
                transform: `scale(${numScale})`,
                opacity: numOp,
                letterSpacing: "-0.03em",
              }}
            >
              {number}
            </div>
            <div
              style={{
                fontFamily: bodyFont,
                fontWeight: 600,
                fontSize: 38,
                color: COLORS.brownSoft,
                opacity: numOp,
                marginTop: 8,
              }}
            >
              {numberLabel}
            </div>
          </div>
        ) : (
          <div
            style={{
              fontFamily: bodyFont,
              fontWeight: 500,
              fontSize: 44,
              lineHeight: 1.35,
              color: COLORS.brownSoft,
              maxWidth: 700,
              margin: "0 auto",
            }}
          >
            {detail}
          </div>
        )}
        {number && (
          <div
            style={{
              marginTop: 24,
              fontFamily: bodyFont,
              fontWeight: 500,
              fontSize: 38,
              color: COLORS.brownSoft,
              opacity: numOp,
            }}
          >
            {detail}
          </div>
        )}
      </div>

      {/* Dots */}
      <div
        style={{
          position: "absolute",
          bottom: 140,
          display: "flex",
          gap: 16,
          alignItems: "center",
          opacity: cardOp,
        }}
      >
        {dots}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Takeaway ----------
const TakeawayScene: React.FC<{ takeaway: string }> = ({ takeaway }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const sp = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const scale = interpolate(sp, [0, 1], [0.85, 1]);
  const op = interpolate(sp, [0, 1], [0, 1]);

  const lineSpring = spring({ frame: frame - 12, fps, config: { damping: 200 } });
  const lineW = interpolate(lineSpring, [0, 1], [0, 280]);

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: 80,
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontFamily: bodyFont,
          fontWeight: 700,
          fontSize: 36,
          letterSpacing: "0.18em",
          color: COLORS.terracotta,
          opacity: op,
          marginBottom: 24,
        }}
      >
        À RETENIR
      </div>
      <div
        style={{
          width: lineW,
          height: 6,
          borderRadius: 3,
          background: COLORS.gold,
          marginBottom: 60,
        }}
      />
      <div
        style={{
          fontFamily: displayFont,
          fontWeight: 900,
          fontSize: 90,
          lineHeight: 1.15,
          color: COLORS.brown,
          maxWidth: 880,
          transform: `scale(${scale})`,
          opacity: op,
          letterSpacing: "-0.02em",
        }}
      >
        « {takeaway} »
      </div>
      <div
        style={{
          marginTop: 80,
          fontFamily: displayFont,
          fontWeight: 700,
          fontSize: 56,
          color: COLORS.gold,
          opacity: op,
          letterSpacing: "0.05em",
        }}
      >
        NUSE
      </div>
    </AbsoluteFill>
  );
};

// ---------- Main ----------
export const MainVideo: React.FC<z.infer<typeof lessonSchema>> = ({ lessonId }) => {
  const lesson = lessons[lessonId];
  if (!lesson) {
    return (
      <AbsoluteFill style={{ background: COLORS.cream, justifyContent: "center", alignItems: "center" }}>
        <div style={{ fontFamily: bodyFont, fontSize: 60, color: COLORS.brown }}>
          Lesson not found: {lessonId}
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill>
      <Background />
      <Series>
        <Series.Sequence durationInFrames={75}>
          <TitleScene emoji={lesson.emoji} title={lesson.title} subtitle={lesson.subtitle} />
        </Series.Sequence>
        {lesson.points.map((p, i) => (
          <Series.Sequence key={i} durationInFrames={105}>
            <PointScene
              index={i}
              total={lesson.points.length}
              emoji={p.emoji}
              title={p.title}
              detail={p.detail}
              number={p.number}
              numberLabel={p.numberLabel}
            />
          </Series.Sequence>
        ))}
        <Series.Sequence durationInFrames={90}>
          <TakeawayScene takeaway={lesson.takeaway} />
        </Series.Sequence>
      </Series>
    </AbsoluteFill>
  );
};
