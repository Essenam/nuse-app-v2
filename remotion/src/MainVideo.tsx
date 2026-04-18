import React from "react";
import { z } from "zod";
import {
  AbsoluteFill,
  Audio,
  Img,
  Series,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";
import { loadFont as loadFraunces } from "@remotion/google-fonts/Fraunces";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import manifestFr from "../public/audio/manifest.json";
import manifestEn from "../public/audio/manifest.en.json";
import manifestEw from "../public/audio/manifest.ew.json";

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

const FPS = 30;
const TITLE_SECONDS = 2;
const OUTRO_SECONDS = 1.8;

export type Lang = "fr" | "en" | "ew";

export const lessonSchema = z.object({
  lessonId: z.string(),
  lang: z.enum(["fr", "en", "ew"]).default("fr"),
});

type Manifest = Record<
  string,
  { title: string; lines: { pose: string; text: string; file: string; duration: number }[] }
>;

const MANIFESTS: Record<Lang, Manifest> = {
  fr: manifestFr as Manifest,
  en: manifestEn as Manifest,
  ew: manifestEw as Manifest,
};

const LESSON_LABEL: Record<Lang, string> = {
  fr: "Nuse · LEÇON",
  en: "Nuse · LESSON",
  ew: "Nuse · NUSƆSRƆ̃",
};

const TAGLINE: Record<Lang, string> = {
  fr: "Votre business, vos chiffres.",
  en: "Your business, your numbers.",
  ew: "Wò asitsatsa, wò akɔntabubu.",
};

export const getLessonDurationFrames = (lessonId: string, lang: Lang = "fr") => {
  const lesson = MANIFESTS[lang]?.[lessonId];
  if (!lesson) return 300;
  const linesSec = lesson.lines.reduce((acc, l) => acc + l.duration + 0.15, 0);
  return Math.ceil((TITLE_SECONDS + linesSec + OUTRO_SECONDS) * FPS);
};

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
      <div
        style={{
          position: "absolute",
          top: -120 + drift,
          right: -100,
          width: 500,
          height: 500,
          borderRadius: "50%",
          background: COLORS.goldLight,
          opacity: 0.22,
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
          opacity: 0.14,
          filter: "blur(50px)",
        }}
      />
    </AbsoluteFill>
  );
};

// ---------- Title scene ----------
const TitleScene: React.FC<{ title: string; lang: Lang }> = ({ title, lang }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const amaSpring = spring({ frame, fps, config: { damping: 14, stiffness: 110 } });
  const amaScale = interpolate(amaSpring, [0, 1], [0.7, 1]);
  const amaOp = interpolate(amaSpring, [0, 1], [0, 1]);

  const titleSpring = spring({ frame: frame - 10, fps, config: { damping: 18, stiffness: 130 } });
  const titleY = interpolate(titleSpring, [0, 1], [40, 0]);
  const titleOp = interpolate(titleSpring, [0, 1], [0, 1]);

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
          fontSize: 38,
          letterSpacing: "0.18em",
          color: COLORS.terracotta,
          opacity: titleOp,
          marginBottom: 24,
        }}
      >
        {LESSON_LABEL[lang]}
      </div>
      <Img
        src={staticFile("ama/ama-greet.png")}
        style={{
          width: 520,
          height: 520,
          objectFit: "contain",
          transform: `scale(${amaScale})`,
          opacity: amaOp,
          marginBottom: 40,
        }}
      />
      <div
        style={{
          fontFamily: displayFont,
          fontWeight: 900,
          fontSize: 92,
          lineHeight: 1.1,
          color: COLORS.brown,
          maxWidth: 900,
          transform: `translateY(${titleY}px)`,
          opacity: titleOp,
          letterSpacing: "-0.02em",
        }}
      >
        {title}
      </div>
      <div
        style={{
          marginTop: 40,
          width: interpolate(titleSpring, [0, 1], [0, 220]),
          height: 8,
          borderRadius: 4,
          background: COLORS.gold,
        }}
      />
    </AbsoluteFill>
  );
};

// ---------- Line scene (Ama + speech bubble + audio) ----------
const LineScene: React.FC<{
  pose: string;
  text: string;
  audioFile: string;
  durationSec: number;
}> = ({ pose, text, audioFile, durationSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const totalFrames = Math.ceil(durationSec * fps);

  const bob = Math.sin(frame / 14) * 8;

  const amaIn = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });
  const amaX = interpolate(amaIn, [0, 1], [-120, 0]);
  const amaOp = interpolate(amaIn, [0, 1], [0, 1]);

  const bubbleIn = spring({ frame: frame - 6, fps, config: { damping: 18, stiffness: 140 } });
  const bubbleScale = interpolate(bubbleIn, [0, 1], [0.85, 1]);
  const bubbleOp = interpolate(bubbleIn, [0, 1], [0, 1]);

  const exit = interpolate(
    frame,
    [totalFrames - 8, totalFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const hasText = text.trim().length > 0;

  return (
    <AbsoluteFill style={{ opacity: exit }}>
      <Audio src={staticFile(audioFile)} />

      {hasText && (
        <div
          style={{
            position: "absolute",
            top: 180,
            left: 60,
            right: 60,
            display: "flex",
            justifyContent: "center",
            transform: `scale(${bubbleScale})`,
            opacity: bubbleOp,
            transformOrigin: "center bottom",
          }}
        >
          <div
            style={{
              background: COLORS.white,
              borderRadius: 48,
              padding: "56px 56px",
              maxWidth: 920,
              boxShadow: "0 24px 60px rgba(61, 40, 23, 0.18)",
              border: `3px solid ${COLORS.gold}`,
              position: "relative",
            }}
          >
            <div
              style={{
                fontFamily: displayFont,
                fontWeight: 700,
                fontSize: 56,
                lineHeight: 1.25,
                color: COLORS.brown,
                textAlign: "center",
                letterSpacing: "-0.01em",
              }}
            >
              {text}
            </div>
            <div
              style={{
                position: "absolute",
                bottom: -28,
                left: "50%",
                transform: "translateX(-50%) rotate(45deg)",
                width: 48,
                height: 48,
                background: COLORS.white,
                borderRight: `3px solid ${COLORS.gold}`,
                borderBottom: `3px solid ${COLORS.gold}`,
              }}
            />
          </div>
        </div>
      )}

      <div
        style={{
          position: "absolute",
          bottom: 60,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          transform: `translate(${amaX}px, ${bob}px)`,
          opacity: amaOp,
        }}
      >
        <Img
          src={staticFile(`ama/ama-${pose}.png`)}
          style={{
            width: 760,
            height: 760,
            objectFit: "contain",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------- Outro ----------
const OutroScene: React.FC<{ lang: Lang }> = ({ lang }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sp = spring({ frame, fps, config: { damping: 14 } });
  const scale = interpolate(sp, [0, 1], [0.85, 1]);
  const op = interpolate(sp, [0, 1], [0, 1]);
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", textAlign: "center" }}
    >
      <Img
        src={staticFile("logo.png")}
        style={{
          width: 420,
          height: 420,
          objectFit: "contain",
          transform: `scale(${scale})`,
          opacity: op,
        }}
      />
      <div
        style={{
          marginTop: 24,
          fontFamily: bodyFont,
          fontWeight: 600,
          fontSize: 38,
          color: COLORS.brownSoft,
          opacity: op,
          letterSpacing: "0.08em",
        }}
      >
        {TAGLINE[lang]}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Main ----------
export const MainVideo: React.FC<z.infer<typeof lessonSchema>> = ({ lessonId, lang }) => {
  const activeLang: Lang = lang ?? "fr";
  const lesson = MANIFESTS[activeLang]?.[lessonId];
  if (!lesson) {
    return (
      <AbsoluteFill
        style={{ background: COLORS.cream, justifyContent: "center", alignItems: "center" }}
      >
        <div style={{ fontFamily: bodyFont, fontSize: 60, color: COLORS.brown }}>
          Lesson not found: {lessonId} ({activeLang})
        </div>
      </AbsoluteFill>
    );
  }

  const titleFrames = TITLE_SECONDS * FPS;
  const outroFrames = Math.ceil(OUTRO_SECONDS * FPS);

  return (
    <AbsoluteFill>
      <Background />
      <Series>
        <Series.Sequence durationInFrames={titleFrames}>
          <TitleScene title={lesson.title} lang={activeLang} />
        </Series.Sequence>
        {lesson.lines.map((line, i) => {
          const dur = Math.ceil((line.duration + 0.15) * FPS);
          return (
            <Series.Sequence key={i} durationInFrames={dur}>
              <LineScene
                pose={line.pose}
                text={line.text}
                audioFile={line.file}
                durationSec={line.duration + 0.15}
              />
            </Series.Sequence>
          );
        })}
        <Series.Sequence durationInFrames={outroFrames}>
          <OutroScene lang={activeLang} />
        </Series.Sequence>
      </Series>
    </AbsoluteFill>
  );
};
