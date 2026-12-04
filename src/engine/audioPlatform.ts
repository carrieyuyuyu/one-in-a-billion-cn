/**
 * 语音来源与音频输出设置。音频引擎只通过这里取语音数据；
 * 其他构建可以用同样的导出替换本模块。
 */
export type VoiceKey = 'ssr' | 'ur' | 'foil';

/** true 时语音只经 Web Audio 解码播放，不使用 <audio> 元素和系统朗读兜底。 */
export const VOICE_BUFFER_ONLY = false;

export function voiceUrl(key: VoiceKey): string {
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : `${base}/`}audio/voice-${key}.mp3`;
}

/** 读取一段语音的原始编码数据，失败返回 null。 */
export async function loadVoiceData(key: VoiceKey): Promise<ArrayBuffer | null> {
  if (typeof fetch === 'undefined') return null;
  const res = await fetch(voiceUrl(key));
  if (!res.ok) return null;
  return res.arrayBuffer();
}

/** 每次准备音频输出时调用（在用户手势中）。 */
export function prepareAudioOutput(): void {}
