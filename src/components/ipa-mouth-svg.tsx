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

  // For plosives & affricates: hold closure through 0..0.44, then snap open smoothly 0.44..0.64.
  // For diphthongs & glides: glide smoothly 0.22..0.78 from start pose to end pose.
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
  const jawDrop = jawOpen * 26;
  const lipOut = lipRound * 12;

  // Lip positions
  const upperLipX = 104 - lipOut;
  const upperLipY = isClosedLips ? 123 : 114 - jawOpen * 2;
  const lowerLipX = mouth.labiodental ? 117 : 104 - lipOut;
  const lowerLipY = isClosedLips
    ? 125
    : mouth.labiodental
      ? 124
      : 126 + jawDrop * 0.85;

  // Teeth positions
  const upperToothBottom = 123;
  const lowerToothTop = isClosedLips ? 124 : 126 + jawDrop * 0.72;

  // Velum (soft palate): raised seals against posterior wall (x=286, y=94);
  // lowered opens nasal corridor down toward (x=264, y=126).
  const velumTipX = mouth.velumOpen ? 260 : 287;
  const velumTipY = mouth.velumOpen ? 126 : 98;
  const velumPath = `M 226 78 Q 254 80 ${velumTipX} ${velumTipY} Q 250 100 226 92 Z`;

  // Tongue body SVG path (soft organic contour sitting on the lower jaw floor)
  const floorY = 178 + jawDrop * 0.35;
  const tonguePath = [
    `M 140 ${floorY}`,
    `Q ${tongue.tipX - 6} ${tongue.tipY + 18} ${tongue.tipX} ${tongue.tipY}`,
    `Q ${(tongue.tipX + tongue.bodyX) / 2} ${Math.min(tongue.tipY, tongue.bodyY) - 4} ${tongue.bodyX} ${tongue.bodyY}`,
    `Q ${(tongue.bodyX + tongue.backX) / 2} ${Math.min(tongue.bodyY, tongue.backY) - 4} ${tongue.backX} ${tongue.backY}`,
    `Q ${tongue.backX + 12} ${tongue.backY + 34} ${tongue.backX + 4} 206`,
    `L 210 206`,
    `Q 170 ${floorY + 10} 140 ${floorY}`,
    "Z",
  ].join(" ");

  // Airflow intensity (strongest during release for plosives, steady during active phase otherwise)
  const airActivity = isBurst
    ? smoothstep(0.42, 0.56, progress) * (1 - smoothstep(0.84, 1.0, progress))
    : playing
      ? 0.45 + 0.55 * Math.sin(progress * Math.PI)
      : 0.7;

  // Pressure buildup glow inside mouth before burst release
  const pressureGlow = isBurst
    ? smoothstep(0.08, 0.36, progress) * (1 - smoothstep(0.42, 0.54, progress))
    : 0;

  // Paper strip deflection (only strong for aspirated / high-airflow sounds)
  const paperBend = mouth.paperMove * airActivity * 26;
  const paperPath = `M 54 92 Q ${54 - paperBend * 0.45} 126 ${54 - paperBend} 160`;
  const paperStrong = mouth.paperMove >= 0.55;

  // Vocal fold oscillation
  const voicePulse = voiced
    ? playing
      ? Math.sin(progress * Math.PI * 10)
      : 0.6
    : 0;

  // Airflow dots computed deterministically from progress (0..1)
  const dotColor =
    mouth.airflow === "fricative" || isBurst ? "#d96827" : "#2e7ab8";
  const airflowDots = Array.from({ length: 6 }, (_, idx) => {
    const phase = (progress * 1.4 + idx / 6) % 1;
    if (mouth.velumOpen) {
      // Larynx -> pharynx -> nasal cavity -> out nostril
      if (phase < 0.38) {
        const t = phase / 0.38;
        return {
          x: lerp(276, 272, t),
          y: lerp(204, 108, t),
          opacity: 0.85,
        };
      }
      if (phase < 0.78) {
        const t = (phase - 0.38) / 0.4;
        return {
          x: lerp(272, 128, t),
          y: lerp(96, 62, t) - Math.sin(t * Math.PI) * 14,
          opacity: 0.9,
        };
      }
      const t = (phase - 0.78) / 0.22;
      return {
        x: lerp(126, 76, t),
        y: lerp(64, 86, t),
        opacity: (1 - t) * 0.85,
      };
    }

    // Oral path: larynx -> pharynx -> over tongue -> through lips -> toward paper
    if (isBurst && progress < 0.44) {
      // Air pauses and compresses behind the constriction
      const t = (idx / 6) * 0.75;
      return {
        x: lerp(274, Math.max(mouth.placeX + 18, 160), t),
        y: lerp(196, Math.max(mouth.placeY + 14, 114), t),
        opacity: 0.45 + 0.35 * pressureGlow,
      };
    }

    const burstShift = isBurst ? clamp01((progress - 0.44) / 0.46) : phase;
    const tTotal = isBurst ? (burstShift + idx * 0.12) % 1 : phase;
    if (tTotal < 0.35) {
      const t = tTotal / 0.35;
      return {
        x: lerp(276, 266, t),
        y: lerp(204, 120, t),
        opacity: 0.8 * airActivity,
      };
    }
    if (tTotal < 0.72) {
      const t = (tTotal - 0.35) / 0.37;
      const midY = Math.min(tongue.bodyY - 12, 108);
      return {
        x: lerp(264, 118, t),
        y: lerp(116, 120, t) - Math.sin(t * Math.PI) * Math.max(4, 118 - midY),
        opacity: 0.92 * airActivity,
      };
    }
    const t = (tTotal - 0.72) / 0.28;
    const spreadY =
      mouth.airflow === "fricative" || isBurst ? ((idx % 3) - 1) * 8 * t : 0;
    return {
      x: lerp(112, 54 - paperBend * 0.4, t),
      y: lerp((upperLipY + lowerLipY) / 2, 126 + spreadY, t),
      opacity: (1 - t) * 0.9 * airActivity,
    };
  });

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
        viewBox="0 0 460 264"
        role="img"
        aria-label={diagramTitle}
      >
        <title>{diagramTitle}</title>
        <defs>
          <linearGradient id="ipa-cavity-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff9fc" />
            <stop offset="100%" stopColor="#f9edf3" />
          </linearGradient>
          <linearGradient id="ipa-tongue-fill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ef86ad" />
            <stop offset="100%" stopColor="#d45687" />
          </linearGradient>
          <marker
            id="ipa-glide-arrow"
            viewBox="0 0 8 8"
            refX="6"
            refY="4"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1 L 7 4 L 1 7 z" fill="#8f2354" />
          </marker>
          <linearGradient id="ipa-nasal-tint" x1="0" y1="0" x2="1" y2="0">
            <stop
              offset="0%"
              stopColor="#e5f2fb"
              stopOpacity={mouth.velumOpen ? "0.95" : "0.45"}
            />
            <stop offset="100%" stopColor="#f2e6ee" stopOpacity="0.4" />
          </linearGradient>
        </defs>

        {/* Soft card backdrop */}
        <rect
          x="1"
          y="1"
          width="458"
          height="262"
          rx="14"
          fill="url(#ipa-cavity-bg)"
          stroke="#f0dae5"
          strokeWidth="1.2"
        />

        {/* Subtle head profile & cranial silhouette */}
        <path
          d="M 118 28 Q 100 44 102 68 Q 92 84 108 92 L 108 112 L 106 176 Q 112 204 148 214 L 194 218 L 194 246 L 316 246 L 316 42 Q 302 22 250 20 Q 170 18 118 28 Z"
          fill="#fff"
          stroke="#e4cad7"
          strokeWidth="1.5"
        />

        {/* Nasal cavity */}
        <path
          d="M 114 78 Q 146 38 228 40 Q 274 42 290 78 L 288 102 Q 260 80 226 78 Q 168 74 134 86 Z"
          fill="url(#ipa-nasal-tint)"
          stroke={mouth.velumOpen ? "#6ea4cf" : "#ddc3d1"}
          strokeWidth={mouth.velumOpen ? "1.6" : "1.1"}
        />

        {/* Oral & pharyngeal airway background */}
        <path
          d={`M 114 114 L 134 86 Q 182 72 228 78 L 288 94 L 292 232 L 256 232 L 256 206 L 142 ${floorY + 6} L 114 ${lowerLipY} Z`}
          fill="#fbf1f6"
        />

        {/* Posterior pharyngeal wall */}
        <path
          d="M 288 78 L 292 234"
          fill="none"
          stroke="#987b89"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Hard palate & Alveolar ridge */}
        <path
          d="M 122 106 Q 130 88 144 85 Q 182 73 226 78"
          fill="none"
          stroke="#8c546e"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        {/* Subtle alveolar bump */}
        <circle cx="136" cy="91" r="3.4" fill="#c24178" opacity="0.28" />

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
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Soft highlight ridge along top of tongue */}
        <path
          d={`M ${tongue.tipX + 6} ${tongue.tipY + 4} Q ${tongue.bodyX} ${tongue.bodyY + 4} ${tongue.backX - 4} ${tongue.backY + 8}`}
          fill="none"
          stroke="#ffd4e5"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Upper front tooth */}
        <path
          d={`M 119 106 L 128 106 L 127 ${upperToothBottom} Q 123 ${upperToothBottom + 3} 119 ${upperToothBottom} Z`}
          fill="#ffffff"
          stroke="#8a7480"
          strokeWidth="1.3"
        />

        {/* Lower front tooth */}
        <path
          d={`M 121 ${lowerToothTop} Q 125 ${lowerToothTop - 2} 129 ${lowerToothTop} L 130 ${lowerToothTop + 16} L 120 ${lowerToothTop + 16} Z`}
          fill="#ffffff"
          stroke="#8a7480"
          strokeWidth="1.3"
        />

        {/* Upper lip */}
        <path
          d={`M 108 100 Q ${upperLipX} ${upperLipY - 3} ${upperLipX + 2} ${upperLipY + 5} Q 112 ${upperLipY + 8} 119 109`}
          fill="#f29cb9"
          stroke="#994267"
          strokeWidth="1.5"
        />

        {/* Lower lip */}
        <path
          d={`M 118 ${lowerLipY + 12} Q ${lowerLipX + 2} ${lowerLipY + 12} ${lowerLipX} ${lowerLipY} Q 114 ${lowerLipY - 2} 122 ${lowerToothTop + 8}`}
          fill="#f29cb9"
          stroke="#994267"
          strokeWidth="1.5"
        />

        {/* Larynx & Vocal folds */}
        <rect
          x="255"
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
              d={`M 260 207 Q 267 ${202 - voicePulse * 3.5} 274 207 Q 281 ${212 + voicePulse * 3.5} 288 207`}
              fill="none"
              stroke="#c24178"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d={`M 260 207 Q 267 ${212 + voicePulse * 3.5} 274 207 Q 281 ${202 - voicePulse * 3.5} 288 207`}
              fill="none"
              stroke="#e5729d"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.75"
            />
          </>
        ) : (
          <line
            x1="261"
            y1="207"
            x2="287"
            y2="207"
            stroke="#8e7f88"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="4 3"
          />
        )}

        {/* Pressure buildup indicator before plosive/affricate release */}
        {pressureGlow > 0.05 && (
          <circle
            cx={mouth.placeX + 10}
            cy={mouth.placeY + 8}
            r={8 + pressureGlow * 8}
            fill="#d96827"
            opacity={pressureGlow * 0.25}
          />
        )}

        {/* Diphthong tongue-glide trajectory arrow */}
        {phoneme.group === "diphthong" && mouth.end && (
          <path
            d={`M ${mouth.start.bodyX} ${mouth.start.bodyY - 4} Q ${(mouth.start.bodyX + mouth.end.bodyX) / 2} ${Math.min(mouth.start.bodyY, mouth.end.bodyY) - 14} ${mouth.end.bodyX} ${mouth.end.bodyY - 4}`}
            fill="none"
            stroke="#8f2354"
            strokeWidth="1.9"
            strokeDasharray="4 3"
            markerEnd="url(#ipa-glide-arrow)"
          />
        )}

        {/* Place-of-articulation glowing focus marker */}
        <circle
          cx={mouth.placeX}
          cy={mouth.placeY}
          r={playing ? 9 + Math.sin(progress * Math.PI * 2) * 2.5 : 9}
          fill="#c24178"
          opacity="0.18"
        />
        <circle
          cx={mouth.placeX}
          cy={mouth.placeY}
          r="4.2"
          fill="#c24178"
          stroke="#fff"
          strokeWidth="1.4"
        />

        {/* Animated airflow particles */}
        {airflowDots.map((dot, idx) => (
          <circle
            key={idx}
            cx={dot.x}
            cy={dot.y}
            r={mouth.airflow === "fricative" ? 2.8 : 3.2}
            fill={dotColor}
            opacity={clamp01(dot.opacity)}
          />
        ))}

        {/* Paper strip test on the left side of the mouth */}
        <g>
          <rect x="47" y="84" width="14" height="8" rx="3" fill="#b791a4" />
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
              <line x1="82" y1="120" x2="66" y2="117" />
              <line x1="84" y1="127" x2="64" y2="127" />
              <line x1="82" y1="134" x2="66" y2="137" />
            </g>
          )}
        </g>

        {/* Clean, non-overlapping Vietnamese anatomical labels */}
        <g
          fontSize="10.5"
          fontWeight="600"
          fill="#5c4c56"
          fontFamily="var(--font-main), sans-serif"
        >
          {/* Left side labels */}
          <text x="14" y="78" fill={paperStrong ? "#9e2e60" : "#6c5d66"}>
            Tờ giấy
          </text>
          <text x="12" y="182" fontSize="9.3" fill="#6f6069">
            {paperStrong ? "Bay khi bật hơi" : "Gần như đứng yên"}
          </text>

          {/* Right side callout guide lines + labels */}
          <line
            x1="230"
            y1="52"
            x2="332"
            y2="52"
            stroke="#d8c2ce"
            strokeWidth="1"
          />
          <text x="336" y="55">
            Khoang mũi
          </text>

          <line
            x1="196"
            y1="76"
            x2="332"
            y2="76"
            stroke="#d8c2ce"
            strokeWidth="1"
          />
          <text x="336" y="79">
            Ngạc cứng
          </text>

          <line
            x1={velumTipX + 4}
            y1={velumTipY}
            x2="332"
            y2="110"
            stroke={mouth.velumOpen ? "#c24178" : "#d8c2ce"}
            strokeWidth="1.1"
          />
          <text x="336" y="113" fill={mouth.velumOpen ? "#9e2e60" : "#5c4c56"}>
            Ngạc mềm
          </text>

          <line
            x1="210"
            y1="146"
            x2="332"
            y2="146"
            stroke="#d8c2ce"
            strokeWidth="1"
          />
          <text x="336" y="149">
            Thân lưỡi
          </text>

          <line
            x1="295"
            y1="207"
            x2="332"
            y2="207"
            stroke={voiced ? "#c24178" : "#d8c2ce"}
            strokeWidth="1.1"
          />
          <text x="336" y="210" fill={voiced ? "#9e2e60" : "#5c4c56"}>
            Dây thanh
          </text>

          {/* Top-left subtle alveolar label */}
          <text x="116" y="22" fontSize="9.8" fill="#7c6c75">
            Gờ lợi &amp; Răng cửa
          </text>
        </g>

        {/* Bottom articulation focus banner inside SVG */}
        <rect
          x="16"
          y="234"
          width="428"
          height="22"
          rx="11"
          fill="#ffffff"
          stroke="#efd9e4"
          strokeWidth="1"
        />
        <circle cx="30" cy="245" r="3.8" fill="#c24178" />
        <text
          x="40"
          y="248.5"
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
