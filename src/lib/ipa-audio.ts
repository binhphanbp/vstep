/**
 * Pure client-side acoustic recording analyzer for `/ipa` ("Tự thu & nghe lại").
 * Works on every browser (including Firefox/Safari without SpeechRecognition),
 * costs zero tokens, and turns raw recorded audio into concrete volume, vowel-hold,
 * and VSTEP speaking-pace feedback.
 */

export type AcousticContext =
  | {
      kind: "word";
      word: string;
      phonemeSymbol: string;
      longVowel: boolean;
      shortVowel: boolean;
    }
  | {
      kind: "sentence";
      wordCount: number;
    };

export type AcousticClarity = "clear" | "quiet" | "clipped" | "silent";

export type AcousticReview = {
  clarity: AcousticClarity;
  clarityLabel: string;
  durationSec: number;
  activeSpeechSec: number;
  wordsPerSec?: number;
  praise: string;
  tip: string;
};

/**
 * Analyzes mono PCM float samples (`-1..1`) and produces warm, actionable
 * Vietnamese pronunciation coaching tailored to single words or VSTEP sentences.
 */
export function analyzeAudioSamples(
  samples: Float32Array,
  sampleRate: number,
  context: AcousticContext,
): AcousticReview {
  const safeRate = Math.max(8000, sampleRate || 44100);
  const durationSec = samples.length / safeRate;
  if (samples.length === 0 || durationSec < 0.08) {
    return {
      clarity: "silent",
      clarityLabel: "Đoạn thu quá ngắn",
      durationSec: Number(durationSec.toFixed(2)),
      activeSpeechSec: 0,
      praise: "Gùa đã sẵn sàng thu âm rồi!",
      tip: "Bấm thu, nói trọn từ hoặc câu trong khoảng 1–5 giây rồi mới bấm dừng nhé.",
    };
  }

  // Frame-wise RMS over 20ms windows to isolate actual spoken frames from silence
  const frameLen = Math.max(160, Math.round(safeRate * 0.02));
  const frameRms: number[] = [];
  let peak = 0;
  let clippedCount = 0;

  for (let i = 0; i < samples.length; i += frameLen) {
    const end = Math.min(samples.length, i + frameLen);
    let sumSq = 0;
    for (let j = i; j < end; j++) {
      const s = samples[j];
      const abs = Math.abs(s);
      if (abs > peak) peak = abs;
      if (abs >= 0.985) clippedCount += 1;
      sumSq += s * s;
    }
    frameRms.push(Math.sqrt(sumSq / (end - i)));
  }

  const maxFrameRms = Math.max(...frameRms, 0);
  const activeThreshold = Math.max(0.007, maxFrameRms * 0.14);
  let activeFrames = 0;
  let activeRmsSum = 0;
  for (const r of frameRms) {
    if (r >= activeThreshold) {
      activeFrames += 1;
      activeRmsSum += r;
    }
  }

  const activeSpeechSec = Number(
    ((activeFrames * frameLen) / safeRate).toFixed(2),
  );
  const avgActiveRms = activeFrames > 0 ? activeRmsSum / activeFrames : 0;
  const rmsDb = avgActiveRms > 1e-6 ? 20 * Math.log10(avgActiveRms) : -90;
  const clipRatio = clippedCount / samples.length;

  const roundedDur = Number(durationSec.toFixed(2));

  if (activeSpeechSec < 0.12 || maxFrameRms < 0.006) {
    return {
      clarity: "silent",
      clarityLabel: "Chưa thu được tiếng rõ",
      durationSec: roundedDur,
      activeSpeechSec,
      praise: "Micro đã mở thành công — chỉ cần tiếng to hơn chút nữa thôi.",
      tip: "Kiểm tra micro không bị tắt tiếng, đặt cách miệng 15–20cm rồi đọc to rõ một nhịp nhé!",
    };
  }

  let clarity: AcousticClarity = "clear";
  let clarityLabel = "Âm lượng rõ ràng";
  if (clipRatio > 0.015 && peak >= 0.985) {
    clarity = "clipped";
    clarityLabel = "Hơi sát micro";
  } else if (rmsDb < -32) {
    clarity = "quiet";
    clarityLabel = "Tiếng hơi nhỏ";
  }

  if (context.kind === "word") {
    if (clarity === "quiet") {
      return {
        clarity,
        clarityLabel,
        durationSec: roundedDur,
        activeSpeechSec,
        praise: `Đã thu được từ “${context.word}” (${activeSpeechSec}s nói).`,
        tip: "Tiếng đang hơi nhỏ nên khó nghe rõ hơi gió và âm cuối — Gùa đưa micro gần hơn một chút rồi bấm “Nghe mẫu → Giọng Gùa” đối chiếu nhé.",
      };
    }
    if (clarity === "clipped") {
      return {
        clarity,
        clarityLabel,
        durationSec: roundedDur,
        activeSpeechSec,
        praise: `Giọng Gùa rất có lực khi đọc “${context.word}”!`,
        tip: "Đặt micro lùi ra khoảng 15cm để hơi bật không bị rè — âm gió /p, t, θ/ nghe sẽ sắc nét hơn nhiều.",
      };
    }
    if (context.longVowel && activeSpeechSec < 0.32) {
      return {
        clarity,
        clarityLabel,
        durationSec: roundedDur,
        activeSpeechSec,
        praise: `Âm lượng từ “${context.word}” rõ ràng và dứt khoát!`,
        tip: `Hơi nói đang khá gọn (~${activeSpeechSec}s) — vì /${context.phonemeSymbol}/ là nguyên âm DÀI, thử kéo dài nguyên âm thêm nửa nhịp để tách hẳn khỏi âm ngắn nhé!`,
      };
    }
    if (context.shortVowel && activeSpeechSec > 0.85) {
      return {
        clarity,
        clarityLabel,
        durationSec: roundedDur,
        activeSpeechSec,
        praise: `Âm lượng từ “${context.word}” rất rõ và đầy hơi!`,
        tip: `Hơi đang kéo khá dài (~${activeSpeechSec}s) — vì /${context.phonemeSymbol}/ là nguyên âm NGẮN, thử ngắt gọn hơn một chút cho đúng nhịp Anh-Anh nhé!`,
      };
    }
    return {
      clarity,
      clarityLabel,
      durationSec: roundedDur,
      activeSpeechSec,
      praise: `Thu âm từ “${context.word}” rõ nét và giữ hơi đều (${activeSpeechSec}s)!`,
      tip: `Bấm “Nghe mẫu → Giọng Gùa” ngay bên cạnh để tai đối chiếu trực tiếp âm /${context.phonemeSymbol}/ và âm cuối nhé.`,
    };
  }

  // Tab 3 full VSTEP sentence pacing analysis
  const wordsPerSec =
    activeSpeechSec > 0.2
      ? Number((context.wordCount / activeSpeechSec).toFixed(1))
      : undefined;

  if (clarity === "quiet") {
    return {
      clarity,
      clarityLabel,
      durationSec: roundedDur,
      activeSpeechSec,
      wordsPerSec,
      praise: `Đã thu xong câu ${context.wordCount} từ (${activeSpeechSec}s nói).`,
      tip: "Giọng hơi nhỏ so với micro — nói to rõ như đang trả lời giám khảo VSTEP sẽ giúp bật rõ âm cuối -s/-ed hơn hẳn!",
    };
  }
  if (clarity === "clipped") {
    return {
      clarity,
      clarityLabel,
      durationSec: roundedDur,
      activeSpeechSec,
      wordsPerSec,
      praise: "Giọng đọc rất tự tin và giàu năng lượng!",
      tip: "Lùi micro ra khoảng 15–20cm để không bị vỡ tiếng ở các âm bật hơi, rồi bấm “Nghe mẫu → Giọng Gùa” so nhịp nhé.",
    };
  }
  if (
    wordsPerSec !== undefined &&
    context.wordCount >= 4 &&
    wordsPerSec > 3.5
  ) {
    return {
      clarity,
      clarityLabel,
      durationSec: roundedDur,
      activeSpeechSec,
      wordsPerSec,
      praise: `Âm lượng rõ ràng, đọc trôi chảy (~${wordsPerSec} từ/giây)!`,
      tip: "Nhịp đọc hơi nhanh nên dễ nuốt âm cuối -s/-ed — thử chậm nhẹ về khoảng 2–2,5 từ/giây giống nút 0.75x để giám khảo nghe rõ từng từ nhé.",
    };
  }
  if (
    wordsPerSec !== undefined &&
    context.wordCount >= 5 &&
    wordsPerSec < 1.1
  ) {
    return {
      clarity,
      clarityLabel,
      durationSec: roundedDur,
      activeSpeechSec,
      wordsPerSec,
      praise: `Đọc chắc từng từ, âm lượng rõ ràng (~${wordsPerSec} từ/giây)!`,
      tip: "Khi đã quen mặt âm từng từ, thử nối liền cụm 3–4 từ trong 1 hơi để câu Speaking VSTEP nghe tự nhiên hơn nhé.",
    };
  }

  return {
    clarity,
    clarityLabel,
    durationSec: roundedDur,
    activeSpeechSec,
    wordsPerSec,
    praise:
      wordsPerSec !== undefined
        ? `Âm lượng rõ ràng và tốc độ rất vừa tai giám khảo VSTEP (~${wordsPerSec} từ/giây)!`
        : "Âm lượng rõ ràng và đều tiếng!",
    tip: "Bấm “Nghe mẫu → Giọng Gùa” để tự so trọng âm từ dài và độ rõ của âm cuối nhé.",
  };
}

/**
 * Decodes a recorded browser Blob (`audio/webm`, `audio/mp4`, etc.) via Web Audio API
 * and runs `analyzeAudioSamples`. Fails softly to `null` if the browser cannot decode.
 */
export async function analyzeRecordedBlob(
  blob: Blob,
  context: AcousticContext,
): Promise<AcousticReview | null> {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  let ctx: AudioContext | null = null;
  try {
    const arrayBuffer = await blob.arrayBuffer();
    ctx = new AudioCtx();
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channel = decoded.getChannelData(0);
    return analyzeAudioSamples(channel, decoded.sampleRate, context);
  } catch {
    return null;
  } finally {
    if (ctx) {
      void ctx.close().catch(() => {});
    }
  }
}
