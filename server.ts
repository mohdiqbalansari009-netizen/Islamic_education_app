import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const MODEL_NAME = 'gemini-4-hydrogen';

function resolveOutputLangLabel(code: unknown): string {
  switch (code) {
    case 'hi':
      return 'Hindi (Devanagari script — हिंदी)';
    case 'ur':
      return 'Urdu (Nastaliq/Arabic script — اردو)';
    case 'hinglish':
      return 'Hinglish (Natural conversational Hindi written in Latin/English script, popular on Indian YouTube)';
    default:
      return 'English';
  }
}

function parseYouTubeUrl(rawUrl: string): {
  valid: boolean;
  kind: 'channel_id' | 'handle' | 'video' | 'custom';
  identifier: string;
  normalizedUrl: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, kind: 'custom', identifier: '', normalizedUrl: '' };
  }

  // Allow users to type @handle directly
  if (trimmed.startsWith('@') && trimmed.length >= 2) {
    const handle = trimmed.replace(/\s+/g, '');
    return {
      valid: true,
      kind: 'handle',
      identifier: handle.slice(1),
      normalizedUrl: `https://www.youtube.com/${handle}`,
    };
  }

  let parsed: URL;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    parsed = new URL(withProtocol);
  } catch {
    return { valid: false, kind: 'custom', identifier: '', normalizedUrl: '' };
  }

  const host = parsed.hostname.toLowerCase();
  const isYouTube =
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtu.be';

  if (!isYouTube) {
    return { valid: false, kind: 'custom', identifier: '', normalizedUrl: '' };
  }

  const pathname = parsed.pathname.replace(/\/+$/, '');

  if (host === 'youtu.be' && pathname.length > 1) {
    return {
      valid: true,
      kind: 'video',
      identifier: pathname.slice(1),
      normalizedUrl: `https://www.youtube.com/watch?v=${pathname.slice(1)}`,
    };
  }

  if (pathname === '/watch' && parsed.searchParams.get('v')) {
    const vid = parsed.searchParams.get('v')!;
    return {
      valid: true,
      kind: 'video',
      identifier: vid,
      normalizedUrl: `https://www.youtube.com/watch?v=${vid}`,
    };
  }

  const shortsMatch = pathname.match(/^\/shorts\/([A-Za-z0-9_-]+)/);
  if (shortsMatch) {
    return {
      valid: true,
      kind: 'video',
      identifier: shortsMatch[1],
      normalizedUrl: `https://www.youtube.com/watch?v=${shortsMatch[1]}`,
    };
  }

  const channelIdMatch = pathname.match(/^\/channel\/(UC[A-Za-z0-9_-]+)/);
  if (channelIdMatch) {
    return {
      valid: true,
      kind: 'channel_id',
      identifier: channelIdMatch[1],
      normalizedUrl: `https://www.youtube.com/channel/${channelIdMatch[1]}`,
    };
  }

  const handleMatch = pathname.match(/^\/@([A-Za-z0-9._-]+)/);
  if (handleMatch) {
    return {
      valid: true,
      kind: 'handle',
      identifier: handleMatch[1],
      normalizedUrl: `https://www.youtube.com/@${handleMatch[1]}`,
    };
  }

  const customMatch = pathname.match(/^\/(?:c|user)\/([A-Za-z0-9._-]+)/);
  if (customMatch) {
    return {
      valid: true,
      kind: 'custom',
      identifier: customMatch[1],
      normalizedUrl: parsed.toString(),
    };
  }

  const fallbackSegment = pathname.replace(/^\//, '').split('/')[0] || 'channel';
  return {
    valid: true,
    kind: 'custom',
    identifier: fallbackSegment,
    normalizedUrl: parsed.toString(),
  };
}

interface RealPublicChannelData {
  dataSource: 'youtube_data_api_v3' | 'public_oembed' | 'url_strategy_only';
  channelTitle?: string;
  channelHandle?: string;
  description?: string;
  subscriberCount?: number | null;
  viewCount?: number | null;
  videoCount?: number | null;
  publishedAt?: string;
  recentVideos: {
    title: string;
    publishedAt: string;
    viewCount: number;
    likeCount: number;
    commentCount: number;
  }[];
  oEmbedVideoTitle?: string;
  apiNotice: string;
}

async function fetchOfficialPublicYouTubeData(
  parsedUrl: ReturnType<typeof parseYouTubeUrl>
): Promise<RealPublicChannelData> {
  const ytKey = process.env.YOUTUBE_API_KEY?.trim();

  // Path 1: Official YouTube Data API v3 when YOUTUBE_API_KEY is configured
  if (ytKey) {
    try {
      let channelId = parsedUrl.kind === 'channel_id' ? parsedUrl.identifier : '';

      if (parsedUrl.kind === 'video') {
        const vidRes = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${encodeURIComponent(
            parsedUrl.identifier
          )}&key=${encodeURIComponent(ytKey)}`
        );
        if (vidRes.ok) {
          const vidJson = (await vidRes.json()) as {
            items?: { snippet?: { channelId?: string } }[];
          };
          channelId = vidJson.items?.[0]?.snippet?.channelId || '';
        }
      }

      let channelApiUrl = '';
      if (channelId) {
        channelApiUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&id=${encodeURIComponent(
          channelId
        )}&key=${encodeURIComponent(ytKey)}`;
      } else if (parsedUrl.kind === 'handle') {
        channelApiUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&forHandle=${encodeURIComponent(
          parsedUrl.identifier
        )}&key=${encodeURIComponent(ytKey)}`;
      } else {
        channelApiUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&forUsername=${encodeURIComponent(
          parsedUrl.identifier
        )}&key=${encodeURIComponent(ytKey)}`;
      }

      const chRes = await fetch(channelApiUrl);
      if (chRes.ok) {
        const chJson = (await chRes.json()) as {
          items?: {
            snippet?: {
              title?: string;
              customUrl?: string;
              description?: string;
              publishedAt?: string;
            };
            statistics?: {
              subscriberCount?: string;
              hiddenSubscriberCount?: boolean;
              viewCount?: string;
              videoCount?: string;
            };
            contentDetails?: {
              relatedPlaylists?: { uploads?: string };
            };
          }[];
        };

        const item = chJson.items?.[0];
        if (item) {
          const recentVideos: RealPublicChannelData['recentVideos'] = [];
          const uploadsId = item.contentDetails?.relatedPlaylists?.uploads;

          if (uploadsId) {
            const plRes = await fetch(
              `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&maxResults=6&playlistId=${encodeURIComponent(
                uploadsId
              )}&key=${encodeURIComponent(ytKey)}`
            );
            if (plRes.ok) {
              const plJson = (await plRes.json()) as {
                items?: { contentDetails?: { videoId?: string } }[];
              };
              const ids = (plJson.items || [])
                .map((x) => x.contentDetails?.videoId)
                .filter(Boolean)
                .join(',');

              if (ids) {
                const statsRes = await fetch(
                  `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${encodeURIComponent(
                    ids
                  )}&key=${encodeURIComponent(ytKey)}`
                );
                if (statsRes.ok) {
                  const statsJson = (await statsRes.json()) as {
                    items?: {
                      snippet?: { title?: string; publishedAt?: string };
                      statistics?: {
                        viewCount?: string;
                        likeCount?: string;
                        commentCount?: string;
                      };
                    }[];
                  };
                  for (const v of statsJson.items || []) {
                    recentVideos.push({
                      title: v.snippet?.title || 'Untitled',
                      publishedAt: v.snippet?.publishedAt || '',
                      viewCount: Number(v.statistics?.viewCount || 0),
                      likeCount: Number(v.statistics?.likeCount || 0),
                      commentCount: Number(v.statistics?.commentCount || 0),
                    });
                  }
                }
              }
            }
          }

          return {
            dataSource: 'youtube_data_api_v3',
            channelTitle: item.snippet?.title,
            channelHandle: item.snippet?.customUrl || `@${parsedUrl.identifier}`,
            description: item.snippet?.description,
            subscriberCount: item.statistics?.hiddenSubscriberCount
              ? null
              : Number(item.statistics?.subscriberCount || 0),
            viewCount: Number(item.statistics?.viewCount || 0),
            videoCount: Number(item.statistics?.videoCount || 0),
            publishedAt: item.snippet?.publishedAt,
            recentVideos,
            apiNotice:
              'Live public channel metrics retrieved via official YouTube Data API v3. Private YouTube Studio analytics (CTR, watch time, revenue) remain private to the channel owner.',
          };
        }
      }
    } catch (err) {
      console.error('YouTube Data API v3 lookup error:', err);
    }
  }

  // Path 2: Official free public oEmbed when a video/Short URL is provided
  if (parsedUrl.kind === 'video') {
    try {
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(
          parsedUrl.normalizedUrl
        )}&format=json`
      );
      if (oembedRes.ok) {
        const oembed = (await oembedRes.json()) as {
          title?: string;
          author_name?: string;
          author_url?: string;
        };
        return {
          dataSource: 'public_oembed',
          channelTitle: oembed.author_name,
          channelHandle: oembed.author_url,
          oEmbedVideoTitle: oembed.title,
          recentVideos: [],
          apiNotice:
            'Public video title and channel name verified via YouTube oEmbed. Add an official YOUTUBE_API_KEY in server secrets for public subscriber and recent video view counts.',
        };
      }
    } catch {
      // Fall through cleanly
    }
  }

  // Path 3: Transparent strategy-only mode (ZERO fake analytics)
  return {
    dataSource: 'url_strategy_only',
    channelHandle:
      parsedUrl.kind === 'handle'
        ? `@${parsedUrl.identifier}`
        : parsedUrl.identifier,
    recentVideos: [],
    apiNotice:
      'Official YouTube Data API v3 key (YOUTUBE_API_KEY) is not configured on this server. No simulated or fake analytics are generated—below is a real strategic growth, competitor, and upload plan tailored to your channel URL and niche.',
  };
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'SUPER YOUTUBE STUDIO',
    youtubeApiConfigured: Boolean(process.env.YOUTUBE_API_KEY?.trim()),
  });
});

// PAGE 2: YOUTUBE SEO STUDIO
app.post('/api/seo', async (req, res) => {
  try {
    const { topic, format, outputLang, niche } = req.body as {
      topic?: unknown;
      format?: unknown;
      outputLang?: unknown;
      niche?: unknown;
    };

    if (typeof topic !== 'string' || topic.trim().length < 3) {
      res.status(400).json({
        error: 'Please enter a video topic (at least 3 characters).',
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini AI service is not configured in server secrets.',
      });
      return;
    }

    const isShorts = format === 'shorts';
    const langLabel = resolveOutputLangLabel(outputLang);
    const nicheStr = typeof niche === 'string' && niche.trim() ? niche.trim() : 'General YouTube';

    const prompt = `Generate a complete YouTube SEO pack strictly in ${langLabel}.
Video Format: ${isShorts ? 'YouTube Shorts (vertical, under 60 seconds, punchy hook)' : 'YouTube Long-Form Video (16:9, searchable evergreen + clickworthy)'}
Channel Niche: ${nicheStr}
Topic: "${topic.trim()}"

Requirements:
- 6 viral-style yet honest, high-CTR titles tailored for ${isShorts ? 'Shorts feed' : 'YouTube Browse & Search'}. Keep titles crisp (ideally 45-70 chars).
- A complete ready-to-paste SEO description with a strong opening 2-line hook, natural keyword integration, ${isShorts ? 'short engagement CTA' : 'video summary + sample timestamps outline + subscribe CTA'}.
- 10 relevant hashtags (include #Shorts if Shorts mode).
- 18 searchable YouTube tags/keywords (short & long-tail mix, total combined character length under 480 characters).
- 3 concise SEO optimization tips specific to this topic.`;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an expert YouTube SEO strategist for Hindi, Urdu, English, and Hinglish creators. Produce clean, ready-to-paste YouTube Studio copy with zero fluff and high search relevance.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            titles: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  angle: { type: Type.STRING },
                },
                required: ['title', 'angle'],
              },
            },
            description: { type: Type.STRING },
            hashtags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            seoTips: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['titles', 'description', 'hashtags', 'tags', 'seoTips'],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty response from AI. Please try again.' });
      return;
    }

    res.json(JSON.parse(raw));
  } catch (err) {
    console.error('Error in /api/seo:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate SEO pack.',
    });
  }
});

// PAGE 3: AI CONTENT STUDIO (Scripts, Islamic Stories, Islamic History Ideas, Scene Prompts, Thumbnail Kit & Editing Tips)
app.post('/api/content', async (req, res) => {
  try {
    const { mode, topic, format, outputLang, tone } = req.body as {
      mode?: unknown;
      topic?: unknown;
      format?: unknown;
      outputLang?: unknown;
      tone?: unknown;
    };

    if (typeof topic !== 'string' || topic.trim().length < 3) {
      res.status(400).json({
        error: 'Please enter a topic or story idea (at least 3 characters).',
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini AI service is not configured in server secrets.',
      });
      return;
    }

    const validModes = [
      'script',
      'islamic_story',
      'islamic_ideas',
      'scene_prompts',
      'thumbnail_kit',
    ];
    const selectedMode =
      typeof mode === 'string' && validModes.includes(mode) ? mode : 'script';
    const isShorts = format === 'shorts';
    const langLabel = resolveOutputLangLabel(outputLang);
    const toneStr = typeof tone === 'string' && tone.trim() ? tone.trim() : 'Engaging & Documentary';

    const islamicRule =
      selectedMode === 'islamic_story' || selectedMode === 'islamic_ideas'
        ? `CRITICAL AUTHENTICITY RULES FOR ISLAMIC CONTENT:
- Ground stories and ideas in the Noble Quran, Sahih al-Bukhari, and respected classical Islamic history (e.g., Ibn Kathir, Ibn Hisham), clearly distinguishing verified primary sources from classical Sirah books.
- NEVER invent Hadith, Arabic text, Hadith numbers, or fabricated miracles.
- Maintain utmost respect for all Prophets (ﷺ / عليه السلام) and Sahaba (رضي الله عنهم).
- NEVER suggest visuals depicting Prophets or human faces of Prophets—always suggest respectful architectural, desert landscape, calligraphy, lantern, or atmospheric visuals.`
        : '';

    const modeDirectives: Record<string, string> = {
      script: `Write a complete, production-ready ${isShorts ? '45-60 second YouTube Shorts' : '6-10 minute Long-Form YouTube'} video script with [HOOK 0:00-0:05], [BODY / STORY BEATS], [RETENTION PATTERN INTERRUPTS], and [OUTRO CTA]. Also provide 4 scene prompts, 5 thumbnail text ideas, a thumbnail concept, and 5 practical video editing tips.`,
      islamic_story: `Write a respectful, emotionally resonant, historically grounded Islamic story script for ${isShorts ? 'YouTube Shorts (60s)' : 'a Long Documentary Video'} with clear source attribution in sourceNote. Provide 5 respectful non-figurative scene prompts (architecture, desert horizons, antique manuscripts, lanterns), 5 thumbnail text suggestions, a thumbnail concept, and 5 documentary editing tips.`,
      islamic_ideas: `Generate 8 high-retention, authentic Islamic history video ideas (clearly noting title, hook, Shorts/Long angle, and classical/Bukhari/Quranic reference area in mainContent), plus 4 sample scene prompts for the top idea, 5 thumbnail text suggestions, a thumbnail concept, and 5 editing tips.`,
      scene_prompts: `Create a detailed shot-by-shot visual storyboard (6-8 scenes with exact timestamps, vivid visual scene prompts for B-roll/AI video/stock footage, camera movement cues, and SFX/audio cues) for ${isShorts ? 'a fast-paced YouTube Short' : 'a cinematic Long YouTube video'}, plus voiceover guide in mainContent, 5 thumbnail text suggestions, a thumbnail concept, and 5 editing tips.`,
      thumbnail_kit: `Design a high-CTR YouTube thumbnail strategy and visual kit for this topic: 5 punchy 2-4 word thumbnail text hooks, a primary + secondary + top badge text combination for the HD thumbnail canvas, a detailed visual composition & lighting prompt in mainContent, 3 visual scene prompts, and 5 high-retention editing & visual packaging tips.`,
    };

    const prompt = `Output strictly in ${langLabel}.
Mode: ${selectedMode}
Format: ${isShorts ? 'YouTube Shorts (9:16)' : 'Long Video (16:9)'}
Tone: ${toneStr}
Topic: "${topic.trim()}"

${modeDirectives[selectedMode]}
${islamicRule}`;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an award-winning YouTube scriptwriter, documentary storyteller, and visual packaging director. Deliver structured, practical, creator-ready output.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            hook: { type: Type.STRING },
            mainContent: { type: Type.STRING },
            scenePrompts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timestamp: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING },
                  cameraCue: { type: Type.STRING },
                  audioCue: { type: Type.STRING },
                },
                required: ['timestamp', 'visualPrompt', 'cameraCue', 'audioCue'],
              },
            },
            thumbnailTexts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            thumbnailConcept: {
              type: Type.OBJECT,
              properties: {
                primaryText: {
                  type: Type.STRING,
                  description: 'Bold 2-4 word main thumbnail headline.',
                },
                secondaryText: {
                  type: Type.STRING,
                  description: 'Short 3-6 word supporting line.',
                },
                badgeText: {
                  type: Type.STRING,
                  description: 'Short 1-2 word kicker like TRUE STORY, NEW, PART 1, SHORTS.',
                },
                suggestedPalette: {
                  type: Type.STRING,
                  description: 'One of: crimson, gold, islamic, studio',
                },
                artDirection: { type: Type.STRING },
              },
              required: [
                'primaryText',
                'secondaryText',
                'badgeText',
                'suggestedPalette',
                'artDirection',
              ],
            },
            editingTips: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            sourceNote: {
              type: Type.STRING,
              description: 'Source authenticity note for Islamic topics, or empty string if general topic.',
            },
          },
          required: [
            'headline',
            'hook',
            'mainContent',
            'scenePrompts',
            'thumbnailTexts',
            'thumbnailConcept',
            'editingTips',
            'sourceNote',
          ],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty response from AI. Please try again.' });
      return;
    }

    res.json(JSON.parse(raw));
  } catch (err) {
    console.error('Error in /api/content:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate content.',
    });
  }
});

// PAGE 4: CHANNEL GROWTH STUDIO (Official Public YouTube API when configured + Honest Strategy)
app.post('/api/growth', async (req, res) => {
  try {
    const { channelUrl, niche, uploadFrequency, uiLang } = req.body as {
      channelUrl?: unknown;
      niche?: unknown;
      uploadFrequency?: unknown;
      uiLang?: unknown;
    };

    if (typeof channelUrl !== 'string' || !channelUrl.trim()) {
      res.status(400).json({
        error: 'Please enter a valid YouTube channel URL or @handle.',
      });
      return;
    }

    const parsed = parseYouTubeUrl(channelUrl);
    if (!parsed.valid) {
      res.status(400).json({
        error:
          'Invalid YouTube URL. Please enter a link like https://youtube.com/@channelname, /channel/UC..., or a YouTube video link.',
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini AI service is not configured in server secrets.',
      });
      return;
    }

    const realData = await fetchOfficialPublicYouTubeData(parsed);
    const responseLang =
      uiLang === 'hi'
        ? 'Hindi (Devanagari script — हिंदी, clear modern creator language)'
        : 'English';
    const nicheStr =
      typeof niche === 'string' && niche.trim()
        ? niche.trim()
        : 'Creator / Educational YouTube Channel';
    const freqStr =
      typeof uploadFrequency === 'string' && uploadFrequency.trim()
        ? uploadFrequency.trim()
        : '3 videos per week';

    const verifiedContext =
      realData.dataSource === 'youtube_data_api_v3'
        ? `VERIFIED OFFICIAL YOUTUBE DATA API v3 METRICS:
Channel Title: ${realData.channelTitle}
Handle: ${realData.channelHandle}
Subscribers: ${realData.subscriberCount ?? 'Hidden'}
Total Views: ${realData.viewCount ?? 'Unknown'}
Total Videos: ${realData.videoCount ?? 'Unknown'}
Description: ${(realData.description || '').slice(0, 400)}
Recent Public Videos: ${JSON.stringify(realData.recentVideos)}`
        : realData.dataSource === 'public_oembed'
          ? `VERIFIED PUBLIC YOUTUBE OEMBED DATA:
Channel Name: ${realData.channelTitle}
Sample Video Title: ${realData.oEmbedVideoTitle}
Note: Live subscriber/view counts were not fetched because YOUTUBE_API_KEY is not configured.`
          : `NO LIVE API METRICS AVAILABLE (YOUTUBE_API_KEY not configured).
Channel URL: ${parsed.normalizedUrl}
Parsed Handle/ID: ${realData.channelHandle}
Do NOT invent or guess subscriber numbers, view counts, CTR percentages, or private YouTube Studio metrics.`;

    const prompt = `Respond strictly in ${responseLang}.
You are a senior YouTube Growth Strategist analyzing a creator's channel.
${verifiedContext}
Creator Niche: ${nicheStr}
Current Upload Schedule: ${freqStr}

STRICT INTEGRITY RULE:
- NEVER fabricate fake subscriber counts, fake view averages, fake CTR %, or pretend you accessed private YouTube Studio analytics.
- When real public videos are listed above, analyze their actual titles & public view/like ratios in performanceReview.
- When no live metrics are present, give an honest, practical diagnostic checklist of what to inspect in YouTube Studio + strategic positioning in performanceReview.

Provide:
1. channelSummary: sharp positioning assessment.
2. performanceReview: honest review based ONLY on verified public data (or YouTube Studio self-audit guide if no live API metrics).
3. newVideoIdeas: 6 concrete next video ideas (mix of Shorts and Long) tailored to this channel & niche.
4. competitorAnalysis: 4 specific ways to stand out against top channels in this niche.
5. growthRecommendations: 5 high-impact, step-by-step growth actions.
6. uploadPlan: 7-day weekly content calendar (Monday through Sunday) balancing Shorts, Long-Form, and Community posts.`;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an ethical, data-honest YouTube growth advisor. Never hallucinate channel stats or private analytics.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            channelSummary: { type: Type.STRING },
            performanceReview: { type: Type.STRING },
            newVideoIdeas: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  format: { type: Type.STRING },
                  hook: { type: Type.STRING },
                  whyItWorks: { type: Type.STRING },
                },
                required: ['title', 'format', 'hook', 'whyItWorks'],
              },
            },
            competitorAnalysis: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            growthRecommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            uploadPlan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.STRING },
                  format: { type: Type.STRING },
                  topicAngle: { type: Type.STRING },
                  focus: { type: Type.STRING },
                },
                required: ['day', 'format', 'topicAngle', 'focus'],
              },
            },
          },
          required: [
            'channelSummary',
            'performanceReview',
            'newVideoIdeas',
            'competitorAnalysis',
            'growthRecommendations',
            'uploadPlan',
          ],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty response from AI. Please try again.' });
      return;
    }

    res.json({
      channelData: realData,
      parsedUrl: parsed.normalizedUrl,
      strategy: JSON.parse(raw),
    });
  } catch (err) {
    console.error('Error in /api/growth:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to analyze channel.',
    });
  }
});

// ISLAMIC CREATOR MODE: 10 Specialized Authentic Islamic YouTube Creator Tools
app.post('/api/islamic', async (req, res) => {
  try {
    const {
      toolId,
      input,
      format,
      outputLang,
      subOption,
      conversionDirection,
    } = req.body as {
      toolId?: unknown;
      input?: unknown;
      format?: unknown;
      outputLang?: unknown;
      subOption?: unknown;
      conversionDirection?: unknown;
    };

    const validTools = [
      'quran_seo',
      'sahih_hadith',
      'islamic_history',
      'seerat_studio',
      'naat_seo',
      'jummah_special',
      'islamic_shorts',
      'islamic_thumbnail',
      'hi_ur_converter',
      'islamic_titles',
    ] as const;

    if (
      typeof toolId !== 'string' ||
      !(validTools as readonly string[]).includes(toolId)
    ) {
      res.status(400).json({ error: 'Invalid Islamic Creator tool selected.' });
      return;
    }

    if (typeof input !== 'string' || input.trim().length < 2) {
      res.status(400).json({
        error: 'Please enter a topic, Surah/Hadith subject, or text to continue.',
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini AI service is not configured in server secrets.',
      });
      return;
    }

    const isShorts = format === 'shorts';
    const langLabel = resolveOutputLangLabel(outputLang);
    const subOptionStr =
      typeof subOption === 'string' && subOption.trim()
        ? subOption.trim()
        : '';
    const direction =
      conversionDirection === 'ur_to_hi' ? 'ur_to_hi' : 'hi_to_ur';

    const authenticityCharter = `NON-NEGOTIABLE ISLAMIC AUTHENTICITY RULES:
1. NEVER invent Quran verses, Arabic Ayah text, or fake Surah/verse numbers. Cite exact Surah name and Ayah number ONLY when 100% certain; if a creator requests a general topic, cite authentic well-known Surah/Ayah references and remind them in arabicNote to cross-check exact diacritics (Tashkeel) against a verified printed Mushaf.
2. NEVER invent Hadith, narrators, or Hadith reference numbers. Every Hadith cited MUST have a real, verifiable reference (Collection name, Book/Chapter, and standard numbering such as Sahih al-Bukhari or Sahih Muslim). If you are not 100% sure of an exact Hadith number, state "Verify exact number in printed edition" rather than guessing.
3. ALWAYS clearly distinguish **Sahih al-Bukhari** from other Hadith collections (Sahih Muslim, Sunan Abu Dawud, Jami at-Tirmidhi, Sunan Ibn Majah, Musnad Ahmad) in the references array using the exact sourceType label.
4. NEVER invent historical Islamic events, battles, or Hijri dates. Clearly distinguish primary Quran/Sahih Bukhari narrations from classical Seerah/History works (Ibn Hisham, Ibn Kathir, Al-Tabari, Ar-Raheeq Al-Makhtum).
5. EXPLICITLY label any disputed, weak (Da'if), or unverified historical reports inside unverifiedWarning. If all cited content is well-established, clearly state what requires Mushaf/scholarly verification.
6. NEVER depict Prophets (ﷺ / عليه السلام) or Sahaba visually. Every visual scene prompt and thumbnail concept MUST strictly use non-figurative Islamic aesthetics (mosque arches, calligraphy, glowing lanterns, desert horizons, antique parchment, starry skies, Islamic geometric illumination).
7. Always preserve full respect and honorifics: Prophet Muhammad ﷺ, other Prophets عليه السلام, Companions رضي الله عنه / عنها.`;

    const toolInstructions: Record<string, string> = {
      quran_seo: `TOOL 1: QURAN VIDEO SEO GENERATOR.
Topic/Surah: "${input.trim()}"
Style Focus: ${subOptionStr || 'Recitation & Tafsir Reflection'}
Video Format: ${isShorts ? 'YouTube Shorts (9:16, <60s)' : 'Long Video (16:9)'}
Output Language: ${langLabel}
Generate:
- headline: Clear Surah/Theme SEO summary title.
- primaryContent: Respectful video intro script & Tafsir guidance grounded in authentic Quranic context (NO invented verses).
- arabicNote: Exact verified Surah name(s) and Ayah range(s) to check in Mushaf (never fabricate Arabic).
- titles: 6 respectful, high-search YouTube titles.
- description: Complete ready-to-paste YouTube description with Surah reflection, listening etiquette, and timestamps outline.
- hashtags: 10 relevant Islamic & Quran hashtags (include #Shorts if Shorts mode).
- tags: 16 searchable YouTube tags under 480 total characters.
- references: Verified Quran Surah/Ayah references (sourceType: "Quran") and any relevant Sahih al-Bukhari virtue Hadith ONLY if authentically verified.
- sourceClassification: Clear note explaining Quranic & Tafsir sources.
- unverifiedWarning: Caution against weak virtue reports if any exist for this Surah, or verification reminder.
- scenePrompts: 3 respectful non-figurative visual cues (mosque light, Mushaf stand, nature sky).
- thumbnailTexts: 4 dignified 2-4 word thumbnail headlines.
- thumbnailConcept: Respectful emerald/gold non-figurative thumbnail design.
- practicalTips: 4 audio, Tajweed-verification, and SEO tips.
- whatsappShareText: Short respectful WhatsApp share message.`,

      sahih_hadith: `TOOL 2: SAHIH HADITH VIDEO SCRIPT GENERATOR.
Topic/Hadith Subject: "${input.trim()}"
Preferred Collection Focus: ${subOptionStr || 'Sahih al-Bukhari Primary'}
Video Format: ${isShorts ? 'YouTube Shorts (45-60s)' : 'Long Educational Video (5-8 min)'}
Output Language: ${langLabel}
Generate:
- headline: Authentic Hadith episode title.
- primaryContent: Complete video script ([0:00 HOOK], [HADITH NARRATION & REFERENCE], [MEANING & PRACTICAL LESSON], [OUTRO DUA & CTA]).
- arabicNote: Verified short well-known Arabic Hadith text if 100% certain, otherwise clear instruction of the exact Bab/Book in Sahih al-Bukhari or Sahih Muslim to copy verified Arabic from.
- titles: 5 respectful high-retention titles.
- description: Ready-to-paste YouTube description including exact Hadith reference citation.
- hashtags: 10 relevant hashtags.
- tags: 14 searchable tags.
- references: Exact Hadith citations strictly separating "Sahih al-Bukhari" from "Sahih Muslim" or "Other Hadith Collection" with Book/Chapter and authenticity grade.
- sourceClassification: Explicit statement distinguishing whether the primary narration is from Sahih al-Bukhari or another collection.
- unverifiedWarning: Clear authenticity check note (flag any popular weak narrations on this topic so the creator avoids them).
- scenePrompts: 4 non-figurative documentary B-roll visual prompts.
- thumbnailTexts: 4 crisp thumbnail headlines.
- thumbnailConcept: Emerald & gold calligraphy-inspired thumbnail concept.
- practicalTips: 4 respectful voiceover, pacing, and on-screen reference citation tips.
- whatsappShareText: Short shareable Hadith reminder with exact reference.`,

      islamic_history: `TOOL 3: ISLAMIC HISTORY DOCUMENTARY GENERATOR.
Historical Topic / Era: "${input.trim()}"
Documentary Style: ${subOptionStr || 'Cinematic Historical Documentary'}
Video Format: ${isShorts ? 'YouTube Shorts Mini-Doc (60s)' : 'Long Documentary (8-12 min)'}
Output Language: ${langLabel}
Generate:
- headline: Documentary title.
- primaryContent: Full structured documentary script with Chapter markers ([PROLOGUE / HOOK], [HISTORICAL CONTEXT], [KEY TURNING POINT], [VERIFIED CHRONOLOGY], [LEGACY & CONCLUSION]).
- arabicNote: Key historical Arabic terms/place names with brief meanings (e.g., Hijrah, Bayt al-Hikmah).
- titles: 5 compelling documentary YouTube titles.
- description: Ready-to-paste documentary description with chapters and source bibliography.
- hashtags: 10 historical hashtags.
- tags: 14 searchable tags.
- references: Clear list separating "Quran" / "Sahih al-Bukhari" from "Classical Seerah / History" (e.g., Ibn Kathir Al-Bidayah wan-Nihayah, Ibn Hisham, Al-Tabari).
- sourceClassification: Transparent breakdown of what comes from Sahih Hadith vs. classical historiography.
- unverifiedWarning: Explicitly label any disputed dates, debated details, or popular unverified stories around this historical topic.
- scenePrompts: 6 cinematic non-figurative documentary scenes (maps, desert horizons, historic citadels, antique ink manuscripts, lanterns — zero Prophet depictions).
- thumbnailTexts: 4 documentary thumbnail text hooks.
- thumbnailConcept: Emerald/gold documentary thumbnail concept.
- practicalTips: 4 pacing, map animation, and sound-design tips.
- whatsappShareText: Short documentary promo message.`,

      seerat_studio: `TOOL 4: SEERAT-UN-NABI ﷺ CONTENT STUDIO.
Seerah Event / Theme: "${input.trim()}"
Content Angle: ${subOptionStr || 'Reverent Storytelling & Lessons'}
Video Format: ${isShorts ? 'YouTube Shorts (60s)' : 'Long Seerah Episode (7-10 min)'}
Output Language: ${langLabel}
Generate:
- headline: Reverent Seerah episode title (always include ﷺ appropriately).
- primaryContent: Deeply respectful Seerah script/outline covering authentic context, noble character lessons from Prophet Muhammad ﷺ, and modern practical application.
- arabicNote: Authentic Salawat / key Seerah term note.
- titles: 5 dignified, high-engagement Seerah titles.
- description: Ready-to-paste YouTube description with Seerah source notes.
- hashtags: 10 Seerah hashtags.
- tags: 14 searchable Seerah tags.
- references: Strictly separate "Sahih al-Bukhari" narrations from "Classical Seerah / History" (Ibn Hisham, Ar-Raheeq Al-Makhtum, Ibn Sa'd).
- sourceClassification: Clear explanation distinguishing Sahih Bukhari reports from Seerah biographies.
- unverifiedWarning: Explicitly label any widely circulated yet weak or unverified Seerah reports on this event so creators avoid spreading them.
- scenePrompts: 5 reverent, strictly non-figurative scenes (Makkah/Madinah dawn skyline silhouettes, Hijaz desert valleys, olive groves, glowing lanterns, geometric light — NEVER depict Prophet Muhammad ﷺ or human figures).
- thumbnailTexts: 4 dignified Seerah thumbnail lines.
- thumbnailConcept: Emerald and gold respectful calligraphy-focused thumbnail concept.
- practicalTips: 4 narration tone, reverence, and visual etiquette tips.
- whatsappShareText: Short respectful Seerah reflection.`,

      naat_seo: `TOOL 5: NAAT AND NASHEED SEO GENERATOR.
Naat / Nasheed Title or Theme: "${input.trim()}"
Vocal Style: ${subOptionStr || 'Acapella / Vocals Only'}
Video Format: ${isShorts ? 'YouTube Shorts Clip (9:16)' : 'Full Audio/Lyric Video (16:9)'}
Output Language: ${langLabel}
Generate:
- headline: Naat/Nasheed SEO campaign summary.
- primaryContent: Respectful video presentation guide, pinned comment template, and lyric-card visual pacing guide (do NOT fabricate copyrighted full lyrics).
- arabicNote: Respectful Durood / Hamd opening line suggestion for the intro card.
- titles: 6 searchable, dignified Naat/Nasheed YouTube titles.
- description: Complete ready-to-paste YouTube description with Poet/Kalaam, Reciter/Naat Khwan, and Audio Credit placeholders.
- hashtags: 12 Naat & Nasheed hashtags (include #Shorts if Shorts mode).
- tags: 18 high-search Naat/Nasheed tags under 480 characters.
- references: If referencing classical praise themes, keep honest (sourceType: "Verification Required" if poet attribution needs confirmation).
- sourceClassification: Reminder to verify original poet (Shayar) credit and ensure lyrics align with sound Islamic creed (Aqeedah).
- unverifiedWarning: Note advising creators to double-check poet attribution and meaning of Urdu/Arabic couplets before publishing.
- scenePrompts: 4 serene non-figurative lyric-video backdrops (Madinah green dome dusk silhouette, calligraphic particles, lantern bokeh, misty emerald courtyard).
- thumbnailTexts: 4 clean Naat thumbnail headlines.
- thumbnailConcept: Emerald & antique gold thumbnail concept.
- practicalTips: 4 audio EQ, vocal clarity, and YouTube Shorts looping tips.
- whatsappShareText: Respectful share caption for WhatsApp status.`,

      jummah_special: `TOOL 6: JUMMAH SPECIAL CONTENT GENERATOR.
Jummah Topic / Focus: "${input.trim()}"
Content Type: ${subOptionStr || 'Jummah Reminder & Sunnah Guide'}
Video Format: ${isShorts ? 'Jummah Shorts / Status (30-60s)' : 'Jummah Long Reminder (5-7 min)'}
Output Language: ${langLabel}
Generate:
- headline: Jummah Special episode title.
- primaryContent: Complete Jummah video script including verified Friday Sunnahs (Ghusl, Surah Al-Kahf, abundant Durood, Dua before Maghrib, early arrival to Masjid) tailored to the user's focus.
- arabicNote: Verified concise Durood Shareef / Jummah Sunnah reminder note.
- titles: 6 Jummah Special YouTube titles.
- description: Complete Jummah YouTube description with Sunnah checklist.
- hashtags: 12 Jummah Mubarak & Friday reminder hashtags.
- tags: 16 searchable Jummah tags.
- references: Verified Hadith references for Friday virtues, clearly separating "Sahih al-Bukhari" from "Sahih Muslim" and "Other Hadith Collection".
- sourceClassification: Clear distinction of Bukhari vs. Muslim/Sunan narrations for Jummah Sunnahs.
- unverifiedWarning: Reminder to avoid unverified "forward to 10 people" Jummah chains or unauthenticated Friday rituals.
- scenePrompts: 4 peaceful Friday mosque atmosphere scenes (morning sunlight through mosque arches, emerald prayer mats, glowing courtyard, calligraphic text cards).
- thumbnailTexts: 4 crisp Jummah thumbnail hooks.
- thumbnailConcept: Emerald & gold Jummah Special thumbnail concept.
- practicalTips: 4 Thursday-evening / Friday-morning optimal upload timing and engagement tips.
- whatsappShareText: Clean, authentic Jummah reminder ready to share on WhatsApp.`,

      islamic_shorts: `TOOL 7: ISLAMIC SHORTS SCRIPT GENERATOR.
Shorts Topic / Reminder: "${input.trim()}"
Hook Style: ${subOptionStr || 'Question & Reflection Hook'}
Video Format: YouTube Shorts (9:16 vertical, strictly 35-55 seconds, ~90-130 spoken words)
Output Language: ${langLabel}
Generate:
- headline: Punchy Islamic Short title.
- primaryContent: Timed vertical script with [0:00-0:03 HOOK], [0:03-0:18 AUTHENTIC CORE], [0:18-0:42 REAL-LIFE APPLICATION], [0:42-0:55 REFLECTION & CTA] + on-screen caption markers.
- arabicNote: Short authentic phrase or verification note if citing Quran/Hadith.
- titles: 5 high-retention Shorts titles (under 60 chars).
- description: Compact Shorts description + pinned comment question.
- hashtags: 10 Shorts hashtags (always include #Shorts #IslamicShorts).
- tags: 12 concise Shorts tags.
- references: Exact Quran or Hadith references used (distinguishing Sahih al-Bukhari vs. other collections; zero fabricated citations).
- sourceClassification: Brief verification summary.
- unverifiedWarning: Explicit warning if any aspect needs Mushaf/Hadith verification before publishing.
- scenePrompts: 5 rapid-cut vertical 9:16 non-figurative scenes (every 8-10 seconds for retention).
- thumbnailTexts: 4 bold 2-3 word Shorts cover text hooks.
- thumbnailConcept: Vertical 9:16 emerald/gold cover design.
- practicalTips: 4 Shorts retention, subtitle typography, and loop-ending tips.
- whatsappShareText: Short WhatsApp status caption.`,

      islamic_thumbnail: `TOOL 8: ISLAMIC THUMBNAIL GENERATOR (TEXT, CALLIGRAPHY DIRECTION & CANVAS PRESET).
Video Topic / Title: "${input.trim()}"
Visual Style: ${subOptionStr || 'Emerald & Gold Documentary'}
Video Format: ${isShorts ? 'YouTube Shorts Cover (9:16)' : 'YouTube HD Thumbnail (16:9)'}
Output Language: ${langLabel}
Generate:
- headline: Thumbnail creative brief title.
- primaryContent: Detailed respectful visual composition guide (focal point, typography hierarchy, lighting contrast, emerald/gold color balance, safe zones for mobile YouTube feed). STRICTLY NO depictions of Prophets or human figures of Prophets/Sahaba.
- arabicNote: Optional short dignified Arabic calligraphy word/motif suggestion (e.g., سبحان الله, السيرة النبوية, التاريخ الإسلامي) to pair visually.
- titles: 3 companion video titles that complement (do not merely repeat) the thumbnail text.
- description: Short visual A/B testing note explaining why two different thumbnail angles work.
- hashtags: 6 relevant hashtags.
- tags: 6 topic keywords.
- references: Any relevant visual etiquette note (sourceType: "Verification Required" if historical landmark accuracy should be verified).
- sourceClassification: Strictly non-figurative Islamic visual design guidelines followed.
- unverifiedWarning: Reminder never to use AI-generated faces for Prophets or Companions in thumbnails.
- scenePrompts: 3 non-figurative background photography/art prompts creators can use.
- thumbnailTexts: 6 high-CTR 2-4 word thumbnail headline variations strictly in ${langLabel}.
- thumbnailConcept: Populate primaryText (2-4 punchy words in ${langLabel}), secondaryText (3-6 supporting words in ${langLabel}), badgeText (1-2 word kicker), suggestedPalette ("islamic"), and detailed artDirection.
- practicalTips: 5 mobile-feed readability, contrast, and respectful Islamic branding tips.
- whatsappShareText: Brief creative summary.`,

      hi_ur_converter: `TOOL 9: HINDI TO URDU & URDU TO HINDI CONTENT CONVERSION.
Conversion Direction: ${
        direction === 'hi_to_ur'
          ? 'HINDI (Devanagari — हिंदी) → URDU (Nastaliq/Arabic script — اردو)'
          : 'URDU (Nastaliq/Arabic script — اردو) → HINDI (Devanagari — हिंदी)'
      }
Content Type: ${subOptionStr || 'YouTube Script / Narration'}
Source Text:
"""
${input.trim()}
"""
Requirements:
- Convert the entire text faithfully, naturally, and accurately into the target script (${
        direction === 'hi_to_ur' ? 'authentic Urdu script (اردو)' : 'clear Devanagari Hindi (हिंदी)'
      }).
- Preserve ALL Islamic honorifics (ﷺ, عليه السلام, رضي الله عنه / عنها), Quran/Hadith citations, and exact religious meaning without altering or inventing any verse or Hadith!
- Put the full converted text cleanly in primaryContent.
- Put a helpful Roman/Hinglish pronunciation & difficult-word glossary in transliterationGuide so creators can read it smoothly during voiceover recording.
- Put a concise headline describing the conversion.
- Put 3 converted YouTube title options based on the text in titles.
- Put a short converted YouTube description in description.
- Put 6 relevant hashtags in the target language in hashtags, and 6 tags in tags.
- Put any Islamic reference preservation notes in references (or empty array if none in source text).
- Put sourceClassification: "Faithful script & vocabulary conversion preserving original Islamic terminology."
- Put unverifiedWarning: "This tool converts your provided text faithfully; please independently verify any Quranic or Hadith quotes present in your original draft."
- scenePrompts: [] (empty array).
- thumbnailTexts: 3 short target-language thumbnail text lines derived from the converted text.
- thumbnailConcept: primaryText, secondaryText, badgeText in target script, suggestedPalette: "islamic", artDirection: "Clean emerald and gold typography card."
- practicalTips: 3 voiceover pronunciation (Talaffuz / उच्चारण) tips for the converted script.
- whatsappShareText: The converted text ready to share.`,

      islamic_titles: `TOOL 10: ISLAMIC VIDEO TITLE AND HASHTAG GENERATOR.
Video Topic: "${input.trim()}"
Content Category: ${subOptionStr || 'General Islamic Reminder / Education'}
Video Format: ${isShorts ? 'YouTube Shorts (9:16)' : 'Long Video (16:9)'}
Output Language: ${langLabel}
Generate:
- headline: Title & Hashtag Strategy Summary.
- primaryContent: Brief guide on choosing dignified, high-CTR Islamic titles without sensational clickbait or unverified claims.
- arabicNote: Key Arabic term spelling guide if relevant to search queries.
- titles: 10 distinct, respectful, high-CTR Islamic YouTube titles strictly in ${langLabel} (mix of curiosity, educational search, reflection, and storytelling angles — each under 72 characters).
- description: Ready-to-paste compact SEO intro paragraph.
- hashtags: 15 curated, high-discovery Islamic YouTube hashtags (include #Shorts if Shorts mode).
- tags: 16 searchable YouTube tags/keywords under 480 total characters.
- references: Only include if the topic directly refers to a verified Quran Surah or Sahih Hadith; otherwise return an empty array.
- sourceClassification: Authentic Islamic content packaging guidelines (zero deceptive clickbait).
- unverifiedWarning: Never promise unverified miracles or fabricated rewards in titles or thumbnails.
- scenePrompts: [] (empty array).
- thumbnailTexts: 5 bold 2-4 word thumbnail text hooks matching the top titles.
- thumbnailConcept: Emerald & gold high-CTR thumbnail concept.
- practicalTips: 4 title-to-thumbnail pairing and search-ranking tips for Islamic channels.
- whatsappShareText: Top title + hashtags ready to copy.`,
    };

    const prompt = `${authenticityCharter}

${toolInstructions[toolId]}`;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an authentic, respectful Islamic content advisor and YouTube strategist for Hindi, Urdu, English, and Hinglish creators. Accuracy and scholarly honesty always outweigh quantity. Never fabricate Quran verses, Hadith, references, or historical events, and never depict Prophets visually.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            primaryContent: { type: Type.STRING },
            arabicNote: { type: Type.STRING },
            titles: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  angle: { type: Type.STRING },
                },
                required: ['title', 'angle'],
              },
            },
            description: { type: Type.STRING },
            hashtags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            references: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sourceType: {
                    type: Type.STRING,
                    description:
                      'One of: Quran, Sahih al-Bukhari, Sahih Muslim, Other Hadith Collection, Classical Seerah / History, Verification Required',
                  },
                  citation: { type: Type.STRING },
                  authenticityLabel: { type: Type.STRING },
                  notes: { type: Type.STRING },
                },
                required: [
                  'sourceType',
                  'citation',
                  'authenticityLabel',
                  'notes',
                ],
              },
            },
            sourceClassification: { type: Type.STRING },
            unverifiedWarning: { type: Type.STRING },
            scenePrompts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timestamp: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING },
                  cameraCue: { type: Type.STRING },
                  audioCue: { type: Type.STRING },
                },
                required: [
                  'timestamp',
                  'visualPrompt',
                  'cameraCue',
                  'audioCue',
                ],
              },
            },
            thumbnailTexts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            thumbnailConcept: {
              type: Type.OBJECT,
              properties: {
                primaryText: { type: Type.STRING },
                secondaryText: { type: Type.STRING },
                badgeText: { type: Type.STRING },
                suggestedPalette: { type: Type.STRING },
                artDirection: { type: Type.STRING },
              },
              required: [
                'primaryText',
                'secondaryText',
                'badgeText',
                'suggestedPalette',
                'artDirection',
              ],
            },
            transliterationGuide: { type: Type.STRING },
            practicalTips: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            whatsappShareText: { type: Type.STRING },
          },
          required: [
            'headline',
            'primaryContent',
            'arabicNote',
            'titles',
            'description',
            'hashtags',
            'tags',
            'references',
            'sourceClassification',
            'unverifiedWarning',
            'scenePrompts',
            'thumbnailTexts',
            'thumbnailConcept',
            'transliterationGuide',
            'practicalTips',
            'whatsappShareText',
          ],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty response from AI. Please try again.' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json({
      toolId,
      ...parsed,
    });
  } catch (err) {
    console.error('Error in /api/islamic:', err);
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Failed to generate Islamic Creator output.',
    });
  }
});

const NO_WS_VITE_CLIENT_SHIM = `
const sheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
export function updateStyle(id, content) {
  if (!("document" in globalThis)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
  }
  sheetsMap.delete(id);
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return \`\${pathname}?\${queryToInject}\${search ? "&" + search.slice(1) : ""}\${hash || ""}\`;
}
export class ErrorOverlay {}
`;

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Prevent Vite 8's default /@vite/client from opening a WebSocket when HMR is disabled
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(NO_WS_VITE_CLIENT_SHIM);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SUPER YOUTUBE STUDIO server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
