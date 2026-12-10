import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';
import { GoogleGenAI, Type } from '@google/genai';

const ai = new GoogleGenAI();
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];

interface StructuredSummary {
  overview: string;
  takeaways: {
    heading: string;
    detail: string;
  }[];
}

function is503Error(err: unknown): boolean {
  if (typeof err === 'object' && err !== null) {
    if ('status' in err && err.status === 503) return true;
    if ('code' in err && err.code === 503) return true;
  }
  return err instanceof Error && err.message.includes('503');
}

async function summarizeWithRetry(promptText: string): Promise<StructuredSummary> {
  let lastError: unknown;

  for (const model of MODELS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: String(promptText),
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                overview: {
                  type: Type.STRING,
                  description: 'A crisp 2-3 sentence executive overview without markdown symbols.',
                },
                takeaways: {
                  type: Type.ARRAY,
                  description: '3 to 5 key takeaways.',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      heading: {
                        type: Type.STRING,
                        description: 'Short 2-4 word title for the takeaway (no colons or asterisks).',
                      },
                      detail: {
                        type: Type.STRING,
                        description: '1-2 sentence explanation (no markdown asterisks).',
                      },
                    },
                    required: ['heading', 'detail'],
                  },
                },
              },
              required: ['overview', 'takeaways'],
            },
          },
        });

        if (response.text) {
          return JSON.parse(response.text) as StructuredSummary;
        }
      } catch (err: unknown) {
        lastError = err;
        if (!is503Error(err)) {
          throw err;
        }
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
        }
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Gemini models are temporarily overloaded (503). Please try again in a moment.');
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const { url } = JSON.parse(rawBody) as { url?: string };

    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'Please provide a valid URL.' }, { status: 400 });
    }

    const formattedUrl =
      url.startsWith('http://') || url.startsWith('https://')
        ? url.trim()
        : `https://${url.trim()}`;

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(formattedUrl);
    } catch {
      return NextResponse.json({ error: 'Invalid URL format.' }, { status: 400 });
    }

    const pageResponse = await fetch(formattedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AIWebScraperBot/1.0)',
      },
    });

    if (!pageResponse.ok) {
      return NextResponse.json(
        { error: `Failed to fetch webpage (Status: ${pageResponse.status})` },
        { status: 400 }
      );
    }

    const html = await pageResponse.text();
    const $ = cheerio.load(html);

    $('script, style, nav, footer, header, iframe, noscript, svg').remove();

    const pageTitle = $('title').text().trim() || parsedUrl.hostname;
    const rawText = ($('main').text() || $('article').text() || $('body').text())
      .replace(/\s+/g, ' ')
      .trim();

    if (!rawText || rawText.length < 50) {
      return NextResponse.json(
        {
          error:
            'Could not extract meaningful text from this page (it may require JavaScript rendering).',
        },
        { status: 422 }
      );
    }

    const truncatedText = rawText.slice(0, 15000);

    const promptText = `Analyze and summarize the following webpage content cleanly. Do not use any markdown formatting characters like ** or #.

Webpage Title: ${pageTitle}
Content:
${truncatedText}`;

    const structured = await summarizeWithRetry(promptText);

    return NextResponse.json({
      title: pageTitle,
      domain: parsedUrl.hostname.replace(/^www\./, ''),
      url: formattedUrl,
      overview: structured.overview,
      takeaways: structured.takeaways,
    });
  } catch (error: unknown) {
    console.error('Summarization error:', error);
    const message = error instanceof Error ? error.message : 'An unexpected error occurred.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}