"use client";

import {
  mouthPostureBadge,
  type IpaPhoneme,
  type TongueShape,
} from "@/lib/ipa";

type Props = {
  phoneme: IpaPhoneme;
  /** Animation progress from 0 to 1. */
  progress: number;
  playing: boolean;
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerpTongue(a: TongueShape, b: TongueShape, t: number): TongueShape {
  return {
    tipX: lerp(a.tipX, b.tipX, t),
    tipY: lerp(a.tipY, b.tipY, t),
    bodyX: lerp(a.bodyX, b.bodyX, t),
    bodyY: lerp(a.bodyY, b.bodyY, t),
    backX: lerp(a.backX, b.backX, t),
    backY: lerp(a.backY, b.backY, t),
  };
}

export function IpaMouthSvg({ phoneme, progress, playing }: Props) {
  const { mouth, voiced } = phoneme;
  const isBurst = mouth.airflow === "plosive" || mouth.airflow === "affricate";

  // Plosives/affricates hold closure through 0..0.42 then release cleanly 0.42..0.62.
  // Diphthongs/glides move smoothly across 0.20..0.80.
  const blend = mouth.end
    ? isBurst
      ? smoothstep(0.42, 0.62, progress)
      : smoothstep(0.2, 0.8, progress)
    : 0;

  const tongue = mouth.end
    ? lerpTongue(mouth.start, mouth.end, blend)
    : mouth.start;

  const jawOpen =
    mouth.endJawOpen !== undefined
      ? lerp(mouth.jawOpen, mouth.endJawOpen, blend)
      : mouth.jawOpen;

  const lipRound =
    mouth.endLipRound !== undefined
      ? lerp(mouth.lipRound, mouth.endLipRound, blend)
      : mouth.lipRound;

  const isClosedLips = Boolean(mouth.lipClosed) && (!mouth.end || blend < 0.35);
  const jawDrop = jawOpen * 24;
  const lipOut = lipRound * 10;

  // Teeth positions
  const upperToothBottom = 123;
  const lowerToothTop = isClosedLips ? 125 : 127 + jawDrop * 0.72;
  const lowerToothBottom = lowerToothTop + 15;

  // Sculpted Upper Lip (continuous from philtrum at 112,102 to upper gum at 120,108)
  const upperLipTipX = 104 - lipOut;
  const upperLipBottomY = isClosedLips ? 124 : 119 - jawOpen * 1.5;
  const upperLipPath = `M 111 101 Q ${upperLipTipX} ${upperLipBottomY - 6} ${upperLipTipX + 1} ${upperLipBottomY - 1} Q ${upperLipTipX + 6} ${upperLipBottomY + 2} 119 ${isClosedLips ? 122 : 113} L 120 106 Z`;

  // Sculpted Lower Lip (separate anatomical forms for labiodental /f,v/, closed /p,b,m/, and open/rounded)
  const lowerLipTopY = isClosedLips
    ? 124
    : mouth.labiodental
      ? 123
      : 127 + jawDrop * 0.82;
  const lowerLipTipX = mouth.labiodental ? 114 : 104 - lipOut;
  const lowerChinY = mouth.labiodental ? 148 : lowerLipTopY + 18;

  const lowerLipPath = mouth.labiodental
    ? // Plump lower lip softly rolling up to touch the bottom edge of the upper front incisor
      `M 111 143 Q 108 131 116 124 Q 123 122 125 127 Q 123 135 121 143 Q 116 146 111 143 Z`
    : isClosedLips
      ? `M 112 141 Q ${lowerLipTipX} 134 ${lowerLipTipX + 1} 125 Q ${lowerLipTipX + 6} 123 119 125 L 120 139 Z`
      : `M 112 ${lowerChinY} Q ${lowerLipTipX} ${lowerLipTopY + 10} ${lowerLipTipX + 1} ${lowerLipTopY + 2} Q ${lowerLipTipX + 6} ${lowerLipTopY - 2} 120 ${lowerToothTop + 4} L 120 ${lowerToothBottom + 2} Q 116 ${lowerChinY + 2} 112 ${lowerChinY} Z`;

  // Soft palate / Velum: raised seals against back wall (286,98); lowered opens nasal airway (260,126)
  const velumTipX = mouth.velumOpen ? 260 : 286;
  const velumTipY = mouth.velumOpen ? 126 : 98;
  const velumPath = `M 224 78 Q 254 80 ${velumTipX} ${velumTipY} Q ${velumTipX - 10} ${velumTipY + 6} 244 ${velumTipY + 1} Q 234 94 224 91 Z`;

  // Organic rounded tongue body blending smoothly into lower jaw floor (no sharp polygonal corners)
  const floorY = Math.min(186, 174 + jawDrop * 0.32);
  const tonguePath = [
    `M 146 ${floorY}`,
    `C 138 ${floorY - 12} ${tongue.tipX - 4} ${tongue.tipY + 18} ${tongue.tipX} ${tongue.tipY}`,
    `Q ${(tongue.tipX + tongue.bodyX) / 2} ${Math.min(tongue.tipY, tongue.bodyY) - 4} ${tongue.bodyX} ${tongue.bodyY}`,
    `Q ${(tongue.bodyX + tongue.backX) / 2} ${Math.min(tongue.bodyY, tongue.backY) - 4} ${tongue.backX} ${tongue.backY}`,
    `C ${tongue.backX + 12} ${tongue.backY + 26} ${tongue.backX + 9} 184 ${tongue.backX + 2} 206`,
    `L 206 206`,
    `C 178 206 156 ${floorY + 10} 146 ${floorY}`,
    "Z",
  ].join(" ");

  // Airflow intensity
  const airActivity = isBurst
    ? smoothstep(0.42, 0.56, progress) * (1 - smoothstep(0.84, 1.0, progress))
    : playing
      ? 0.45 + 0.55 * Math.sin(progress * Math.PI)
      : 0.72;

  const pressureGlow = isBurst
    ? smoothstep(0.08, 0.36, progress) * (1 - smoothstep(0.42, 0.54, progress))
    : 0;

  // Paper strip deflection
  const paperBend = mouth.paperMove * airActivity * 26;
  const paperPath = `M 52 92 Q ${52 - paperBend * 0.45} 126 ${52 - paperBend} 162`;
  const paperStrong = mouth.paperMove >= 0.55;

  // Vocal fold oscillation
  const voicePulse = voiced
    ? playing
      ? Math.sin(progress * Math.PI * 10)
      : 0.6
    : 0;

  // Airflow particles routed strictly through OPEN airways (never cutting across solid tongue muscle!)
  const dotColor =
    mouth.airflow === "fricative" || isBurst ? "#d96827" : "#2e7ab8";
  const oralClearanceY = Math.min(tongue.bodyY - 11, 108);

  const airflowDots = Array.from({ length: 6 }, (_, idx) => {
    const phase = (progress * 1.4 + idx / 6) % 1;

    if (mouth.velumOpen) {
      // Larynx -> pharynx -> open nasal corridor -> out open nostril (104, 84)
      if (phase < 0.36) {
        const t = phase / 0.36;
        return {
          x: lerp(274, 270, t),
          y: lerp(198, 104, t),
          opacity: 0.85,
        };
      }
      if (phase < 0.78) {
        const t = (phase - 0.36) / 0.42;
        return {
          x: lerp(270, 114, t),
          y: lerp(96, 80, t) - Math.sin(t * Math.PI) * 26,
          opacity: 0.9,
        };
      }
      const t = (phase - 0.78) / 0.22;
      return {
        x: lerp(112, 68, t),
        y: lerp(83, 98, t),
        opacity: (1 - t) * 0.85,
      };
    }

    // During plosive/affricate closure: air compresses strictly along open airway behind seal
    if (isBurst && progress < 0.44) {
      const isVelarStop = mouth.placeX >= 220;
      const frac = idx / 5;
      if (isVelarStop) {
        // Compresses inside the pharynx strictly below the velar seal
        return {
          x: 270 + (idx % 2 === 0 ? -3 : 3),
          y: lerp(192, 122, frac),
          opacity: 0.5 + 0.35 * pressureGlow,
        };
      }
      // Compresses along pharynx -> oral roof strictly ABOVE tongue body
      if (frac < 0.45) {
        const t = frac / 0.45;
        return {
          x: lerp(272, 262, t),
          y: lerp(192, 114, t),
          opacity: 0.5 + 0.35 * pressureGlow,
        };
      }
      const t = (frac - 0.45) / 0.55;
      const stopX = Math.max(mouth.placeX + 20, 144);
      return {
        x: lerp(258, stopX, t),
        y:
          lerp(108, Math.min(oralClearanceY, 102), t) -
          Math.sin(t * Math.PI) * 6,
        opacity: 0.55 + 0.35 * pressureGlow,
      };
    }

    const burstShift = isBurst ? clamp01((progress - 0.44) / 0.46) : phase;
    const tTotal = isBurst ? (burstShift + idx * 0.12) % 1 : phase;
    if (tTotal < 0.34) {
      const t = tTotal / 0.34;
      return {
        x: lerp(274, 264, t),
        y: lerp(198, 114, t),
        opacity: 0.82 * airActivity,
      };
    }
    if (tTotal < 0.72) {
      const t = (tTotal - 0.34) / 0.38;
      return {
        x: lerp(262, 116, t),
        y:
          lerp(112, 121, t) -
          Math.sin(t * Math.PI) * Math.max(6, 116 - oralClearanceY),
        opacity: 0.92 * airActivity,
      };
    }
    const t = (tTotal - 0.72) / 0.28;
    const spreadY =
      mouth.airflow === "fricative" || isBurst ? ((idx % 3) - 1) * 7 * t : 0;
    return {
      x: lerp(110, 52 - paperBend * 0.35, t),
      y: lerp((upperLipBottomY + lowerLipTopY) / 2, 126 + spreadY, t),
      opacity: (1 - t) * 0.9 * airActivity,
    };
  });

  // Diphthong curved glide trajectory (lifted cleanly above tongue peak so it never collides)
  const isDiphthongGlide = phoneme.group === "diphthong" && Boolean(mouth.end);
  const glideStartX = mouth.start.bodyX;
  const glideStartY = mouth.start.bodyY - 10;
  const glideEndX = mouth.end ? mouth.end.bodyX : mouth.start.bodyX;
  const glideEndY = mouth.end ? mouth.end.bodyY - 10 : mouth.start.bodyY - 10;
  const glideCtrlX =
    (glideStartX + glideEndX) / 2 -
    (Math.abs(glideEndX - glideStartX) < 12 ? 14 : 0);
  const glideCtrlY = Math.min(glideStartY, glideEndY) - 12;

  const diagramTitle = `Mặt cắt dọc khoang miệng cho âm /${phoneme.symbol}/ (${phoneme.anchor.word}): ${mouth.placeLabel}. ${
    mouth.velumOpen
      ? "Ngạc mềm hạ, luồng hơi đi lên mũi."
      : "Ngạc mềm nâng, lối lên mũi đóng."
  } ${voiced ? "Dây thanh rung." : "Dây thanh đứng yên."}`;

  return (
    <div className="ipa-mouth-stage">
      <div className="ipa-mouth-badges" aria-hidden="true">
        <span className={`ipa-state-chip ${mouth.velumOpen ? "is-nasal" : ""}`}>
          {mouth.velumOpen
            ? "Ngạc mềm hạ · Hơi lên mũi"
            : "Ngạc mềm nâng · Mũi đóng"}
        </span>
        <span
          className={`ipa-state-chip ${voiced ? "is-voiced" : "is-unvoiced"}`}
        >
          {voiced ? "Dây thanh: RUNG" : "Dây thanh: ĐỨNG YÊN"}
        </span>
        <span className="ipa-state-chip">{mouthPostureBadge(phoneme)}</span>
      </div>

      <svg
        className="ipa-mouth-svg"
        viewBox="0 0 460 272"
        role="img"
        aria-label={diagramTitle}
      >
        <title>{diagramTitle}</title>
        <defs>
          <linearGradient id="ipa-cavity-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fffbfd" />
            <stop offset="100%" stopColor="#f9edf3" />
          </linearGradient>
          <linearGradient id="ipa-tongue-fill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f08bb1" />
            <stop offset="100%" stopColor="#d25385" />
          </linearGradient>
          <linearGradient id="ipa-nasal-tint" x1="0" y1="0" x2="1" y2="0">
            <stop
              offset="0%"
              stopColor="#e5f2fb"
              stopOpacity={mouth.velumOpen ? "0.95" : "0.42"}
            />
            <stop offset="100%" stopColor="#f2e6ee" stopOpacity="0.38" />
          </linearGradient>
          <marker
            id="ipa-glide-arrow"
            viewBox="0 0 8 8"
            refX="6"
            refY="4"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto"
          >
            <path d="M 1 1 L 7 4 L 1 7 z" fill="#8f2354" />
          </marker>
        </defs>

        {/* Soft card backdrop */}
        <rect
          x="1"
          y="1"
          width="458"
          height="270"
          rx="14"
          fill="url(#ipa-cavity-bg)"
          stroke="#f0dae5"
          strokeWidth="1.2"
        />

        {/* Sculpted sagittal head, nose, chin & throat fill */}
        <path
          d={`M 126 24 Q 118 44 111 58 Q 97 74 97 81 Q 97 88 109 88 L 114 87 L 112 103 L 122 108 L 122 ${lowerToothBottom + 2} L 112 ${lowerChinY} Q 107 ${lowerChinY + 24} 122 192 Q 138 208 176 211 L 204 213 L 204 236 L 314 236 L 314 40 Q 296 20 232 20 Q 158 20 126 24 Z`}
          fill="#ffffff"
        />
        {/* Clean anatomical outer silhouette strokes (no vertical line cutting across mouth!) */}
        <path
          d="M 112 102 L 112 88 Q 97 88 97 81 Q 97 74 111 58 Q 118 44 126 24 Q 158 20 232 20 Q 296 20 314 40 L 314 236"
          fill="none"
          stroke="#dec3d1"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d={`M 112 ${lowerChinY} Q 107 ${lowerChinY + 24} 122 192 Q 138 208 176 211 L 204 213 L 204 236`}
          fill="none"
          stroke="#dec3d1"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Nasal cavity opening directly to the nostril on the left */}
        <path
          d="M 106 83 Q 138 42 224 44 Q 272 46 286 80 L 284 102 Q 258 82 224 80 Q 160 76 126 88 L 106 87 Z"
          fill="url(#ipa-nasal-tint)"
          stroke={mouth.velumOpen ? "#6ea4cf" : "#ddc3d1"}
          strokeWidth={mouth.velumOpen ? "1.6" : "1.1"}
        />

        {/* Oral & pharyngeal airway backdrop */}
        <path
          d={`M 116 112 L 134 88 Q 180 74 226 80 L 286 96 L 290 232 L 254 232 L 254 206 L 146 ${floorY + 6} L 116 ${lowerLipTopY} Z`}
          fill="#fbf1f6"
        />

        {/* Posterior pharyngeal wall */}
        <path
          d="M 286 80 L 290 234"
          fill="none"
          stroke="#987b89"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Hard palate & Alveolar ridge */}
        <path
          d="M 122 106 Q 128 90 142 86 Q 180 75 225 80"
          fill="none"
          stroke="#8c546e"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Subtle alveolar ridge highlight */}
        <circle cx="135" cy="91" r="3.2" fill="#c24178" opacity="0.26" />

        {/* Soft palate / Velum (dynamic!) */}
        <path
          d={velumPath}
          fill={mouth.velumOpen ? "#d86b99" : "#b86b8e"}
          stroke="#7b3c58"
          strokeWidth="1.4"
        />

        {/* Tongue */}
        <path
          d={tonguePath}
          fill="url(#ipa-tongue-fill)"
          stroke="#9d335f"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {/* Soft specular ridge along upper tongue surface */}
        <path
          d={`M ${tongue.tipX + 6} ${tongue.tipY + 4} Q ${tongue.bodyX} ${tongue.bodyY + 4} ${tongue.backX - 4} ${tongue.backY + 8}`}
          fill="none"
          stroke="#ffd4e5"
          strokeWidth="2.1"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Upper front incisor */}
        <rect
          x="119"
          y="106"
          width="8.5"
          height={upperToothBottom - 106}
          rx="2.4"
          fill="#ffffff"
          stroke="#8a7480"
          strokeWidth="1.3"
        />

        {/* Lower front incisor */}
        <rect
          x="120"
          y={lowerToothTop}
          width="8.5"
          height="15"
          rx="2.4"
          fill="#ffffff"
          stroke="#8a7480"
          strokeWidth="1.3"
        />

        {/* Sculpted Upper & Lower Lips */}
        <path
          d={upperLipPath}
          fill="#f29cb9"
          stroke="#994267"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d={lowerLipPath}
          fill="#f29cb9"
          stroke="#994267"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />

        {/* Larynx & Vocal folds */}
        <rect
          x="253"
          y="196"
          width="38"
          height="22"
          rx="8"
          fill={voiced ? "#fde7f0" : "#f3eef1"}
          stroke={voiced ? "#c24178" : "#afa2aa"}
          strokeWidth="1.4"
        />
        {voiced ? (
          <>
            <path
              d={`M 258 207 Q 265 ${202 - voicePulse * 3.5} 272 207 Q 279 ${212 + voicePulse * 3.5} 286 207`}
              fill="none"
              stroke="#c24178"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d={`M 258 207 Q 265 ${212 + voicePulse * 3.5} 272 207 Q 279 ${202 - voicePulse * 3.5} 286 207`}
              fill="none"
              stroke="#e5729d"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.75"
            />
          </>
        ) : (
          <line
            x1="259"
            y1="207"
            x2="285"
            y2="207"
            stroke="#8e7f88"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="4 3"
          />
        )}

        {/* Pressure buildup pulse before plosive/affricate release */}
        {pressureGlow > 0.05 && (
          <circle
            cx={Math.max(mouth.placeX + 12, 146)}
            cy={Math.min(mouth.placeY + 8, 108)}
            r={7 + pressureGlow * 7}
            fill="#d96827"
            opacity={pressureGlow * 0.24}
          />
        )}

        {/* Diphthong curved tongue-glide trajectory (start ring -> smooth arrow -> end) */}
        {isDiphthongGlide && (
          <g>
            <path
              d={`M ${glideStartX} ${glideStartY} Q ${glideCtrlX} ${glideCtrlY} ${glideEndX} ${glideEndY}`}
              fill="none"
              stroke="#8f2354"
              strokeWidth="1.8"
              strokeDasharray="3.5 2.5"
              markerEnd="url(#ipa-glide-arrow)"
            />
            <circle
              cx={glideStartX}
              cy={glideStartY}
              r="3"
              fill="#ffffff"
              stroke="#8f2354"
              strokeWidth="1.5"
            />
          </g>
        )}

        {/* Place-of-articulation glowing focus marker (omitted on diphthongs so glide arc stays unobstructed) */}
        {!isDiphthongGlide && (
          <>
            <circle
              cx={mouth.placeX}
              cy={mouth.placeY}
              r={playing ? 8.5 + Math.sin(progress * Math.PI * 2) * 2.5 : 8.5}
              fill="#c24178"
              opacity="0.18"
            />
            <circle
              cx={mouth.placeX}
              cy={mouth.placeY}
              r="4"
              fill="#c24178"
              stroke="#fff"
              strokeWidth="1.4"
            />
          </>
        )}

        {/* Animated airflow particles */}
        {airflowDots.map((dot, idx) => (
          <circle
            key={idx}
            cx={dot.x}
            cy={dot.y}
            r={mouth.airflow === "fricative" ? 2.7 : 3.1}
            fill={dotColor}
            opacity={clamp01(dot.opacity)}
          />
        ))}

        {/* Paper strip test */}
        <g>
          <rect x="45" y="84" width="14" height="8" rx="3" fill="#b791a4" />
          <path
            d={paperPath}
            fill="none"
            stroke={paperStrong ? "#c24178" : "#9c8b95"}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d={paperPath}
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {paperStrong && airActivity > 0.3 && (
            <g
              stroke="#d96827"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity={clamp01(airActivity)}
            >
              <line x1="80" y1="120" x2="64" y2="117" />
              <line x1="82" y1="127" x2="62" y2="127" />
              <line x1="80" y1="134" x2="64" y2="137" />
            </g>
          )}
        </g>

        {/* Crisp, zero-overlap Vietnamese anatomical callouts */}
        <g
          fontSize="11.2"
          fontWeight="600"
          fill="#4f3f49"
          fontFamily="var(--font-main), sans-serif"
        >
          {/* Top-left callout cleanly outside head contour */}
          <text x="14" y="25" fontSize="10.8" fill="#5e4d57">
            Gờ lợi &amp; Răng cửa
          </text>
          <path
            d="M 76 30 L 128 86"
            fill="none"
            stroke="#d8c2ce"
            strokeWidth="1"
            strokeDasharray="2.5 2.5"
          />

          {/* Paper strip labels */}
          <text x="14" y="77" fill={paperStrong ? "#9e2e60" : "#5e4d57"}>
            Tờ giấy
          </text>
          <text x="10" y="184" fontSize="10.4" fill="#5e4d57">
            {paperStrong ? "Bay khi bật hơi" : "Gần như đứng yên"}
          </text>

          {/* Right side aligned callout column */}
          <line
            x1="228"
            y1="54"
            x2="332"
            y2="54"
            stroke="#d8c2ce"
            strokeWidth="1"
          />
          <text x="336" y="57">
            Khoang mũi
          </text>

          <line
            x1="194"
            y1="78"
            x2="332"
            y2="78"
            stroke="#d8c2ce"
            strokeWidth="1"
          />
          <text x="336" y="81">
            Ngạc cứng
          </text>

          <line
            x1={velumTipX + 2}
            y1={velumTipY}
            x2="332"
            y2="112"
            stroke={mouth.velumOpen ? "#c24178" : "#d8c2ce"}
            strokeWidth="1.1"
          />
          <text x="336" y="115" fill={mouth.velumOpen ? "#9e2e60" : "#5c4c56"}>
            Ngạc mềm
          </text>

          <line
            x1="210"
            y1="148"
            x2="332"
            y2="148"
            stroke="#d8c2ce"
            strokeWidth="1"
          />
          <text x="336" y="151">
            Thân lưỡi
          </text>

          <line
            x1="293"
            y1="207"
            x2="332"
            y2="207"
            stroke={voiced ? "#c24178" : "#d8c2ce"}
            strokeWidth="1.1"
          />
          <text x="336" y="210" fill={voiced ? "#9e2e60" : "#5c4c56"}>
            Dây thanh
          </text>
        </g>

        {/* Bottom articulation focus banner */}
        <rect
          x="14"
          y="240"
          width="432"
          height="23"
          rx="11.5"
          fill="#ffffff"
          stroke="#efd9e4"
          strokeWidth="1"
        />
        <circle cx="28" cy="251.5" r="3.8" fill="#c24178" />
        <text
          x="38"
          y="255"
          fontSize="10.8"
          fontWeight="600"
          fill="#4a3843"
          fontFamily="var(--font-main), sans-serif"
        >
          {mouth.placeLabel}
        </text>
      </svg>
    </div>
  );
}
