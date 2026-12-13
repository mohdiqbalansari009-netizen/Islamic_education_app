/**
 * Dedicated Official YouTube Data API v3 & Public oEmbed Service.
 * Strictly isolated from Gemini AI, Quran, Hadith, and Islamic History tools.
 * Never fabricates private YouTube Studio analytics or simulated metrics.
 */

export interface ParsedYouTubeUrl {
  valid: boolean;
  kind: 'channel_id' | 'handle' | 'video' | 'custom';
  identifier: string;
  normalizedUrl: string;
}

export interface RealPublicChannelData {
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

export function isYouTubeApiConfigured(): boolean {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  return Boolean(key && key !== 'MY_YOUTUBE_API_KEY');
}

export function parseYouTubeUrl(rawUrl: string): ParsedYouTubeUrl {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) {
    return { valid: false, kind: 'custom', identifier: '', normalizedUrl: '' };
  }

  // Allow users to type @handle directly
  if (trimmed.startsWith('@') && trimmed.length >= 2 && trimmed.length <= 100) {
    const handle = trimmed.replace(/\s+/g, '');
    if (!/^@[A-Za-z0-9._-]+$/.test(handle)) {
      return { valid: false, kind: 'custom', identifier: '', normalizedUrl: '' };
    }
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

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, kind: 'custom', identifier: '', normalizedUrl: '' };
  }

  // Strict hostname allowlist prevents SSRF
  const host = parsed.hostname.toLowerCase();
  const allowedHosts = new Set([
    'youtube.com',
    'www.youtube.com',
    'm.youtube.com',
    'youtu.be',
  ]);
  if (!allowedHosts.has(host)) {
    return { valid: false, kind: 'custom', identifier: '', normalizedUrl: '' };
  }

  const pathname = parsed.pathname.replace(/\/+$/, '');

  if (host === 'youtu.be' && pathname.length > 1) {
    const vid = pathname.slice(1).split('/')[0];
    return {
      valid: true,
      kind: 'video',
      identifier: vid,
      normalizedUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(vid)}`,
    };
  }

  if (pathname === '/watch' && parsed.searchParams.get('v')) {
    const vid = parsed.searchParams.get('v')!;
    return {
      valid: true,
      kind: 'video',
      identifier: vid,
      normalizedUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(vid)}`,
    };
  }

  const shortsMatch = pathname.match(/^\/shorts\/([A-Za-z0-9_-]+)/);
  if (shortsMatch) {
    return {
      valid: true,
      kind: 'video',
      identifier: shortsMatch[1],
      normalizedUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(shortsMatch[1])}`,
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
      normalizedUrl: `https://www.youtube.com/${customMatch[1]}`,
    };
  }

  const fallbackSegment = pathname.replace(/^\//, '').split('/')[0] || 'channel';
  return {
    valid: true,
    kind: 'custom',
    identifier: fallbackSegment,
    normalizedUrl: `https://www.youtube.com/${encodeURIComponent(fallbackSegment)}`,
  };
}

export async function fetchOfficialPublicYouTubeData(
  parsedUrl: ParsedYouTubeUrl
): Promise<RealPublicChannelData> {
  const ytKey = isYouTubeApiConfigured() ? process.env.YOUTUBE_API_KEY!.trim() : '';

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
            'Public video title and channel name verified via YouTube oEmbed. Add an official YOUTUBE_API_KEY in server environment variables for public subscriber and recent video view counts.',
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
