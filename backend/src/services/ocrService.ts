import Tesseract from 'tesseract.js';
import { OCRResult } from '../types';

// =============================================
// OCR Service — Gemini Vision + Real Tesseract.js Fallback
// Extracts real text, merchant, amount, date, and category from receipt images
// =============================================

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

export class OCRService {
  /**
   * Process a receipt image using Gemini Vision API, falling back to real Tesseract.js OCR
   */
  public async processReceiptImage(imageBuffer: Buffer, mimeType: string): Promise<OCRResult> {
    try {
      if (!GEMINI_API_KEY || GEMINI_API_KEY === 'your-gemini-api-key') {
        throw new Error('GEMINI_API_KEY not configured');
      }

      const base64Image = imageBuffer.toString('base64');

      const response = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(4500),
        body: JSON.stringify({
          contents: [{
            parts: [
              {
                text: `Extract the following information from this receipt image and return ONLY a JSON object:
{
  "merchant": "<store/restaurant name>",
  "amount": <total amount as number>,
  "date": "<date in YYYY-MM-DD format>",
  "suggested_category": "<one of: Food & Dining, Transportation, Shopping, Bills, Entertainment, Health, Education, Other Expense>",
  "items": ["<item1>", "<item2>"],
  "raw_text": "<all visible text from receipt>",
  "confidence": <0.0 to 1.0>
}

If a field cannot be determined, use reasonable defaults. For date, use today if not visible. For amount, look for Total, Grand Total, or the largest amount.`
              },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Image
                }
              }
            ]
          }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 1024,
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Gemini Vision API error: ${response.status}`);
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = JSON.parse(text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim());

      return {
        merchant: (parsed.merchant || 'Unknown Store').substring(0, 100),
        amount: Number(parsed.amount) || 0,
        date: parsed.date || new Date().toISOString().split('T')[0],
        suggested_category: parsed.suggested_category || 'Other Expense',
        items: parsed.items || [],
        raw_text: (parsed.raw_text || '').substring(0, 500),
        confidence: parsed.confidence || 0.8
      };
    } catch (err) {
      console.warn('Gemini Vision unavailable, running real Tesseract.js OCR:', (err as Error)?.message || err);
      const { data: { text, confidence } } = await Tesseract.recognize(imageBuffer, 'eng');
      const parsed = this.parseReceiptText(text || '');
      return {
        ...parsed,
        confidence: confidence ? Math.round((confidence / 100) * 100) / 100 : parsed.confidence
      };
    }
  }

  /**
   * Parse raw OCR text into structured merchant, amount, date, items, and category
   */
  public parseReceiptText(text: string): OCRResult {
    const raw = text || '';
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    // 1. Merchant extraction: first meaningful text line (skip pure numbers/dates/headers)
    let merchant = 'Receipt Merchant';
    for (const line of lines.slice(0, 5)) {
      const cleaned = line.replace(/[^a-zA-Z0-9\s&'.-]/g, '').trim();
      if (cleaned.length >= 3 && !/^(tax\s*invoice|invoice|receipt|bill|date|gst|tin|ph|tel)/i.test(cleaned) && /[a-zA-Z]{2,}/.test(cleaned)) {
        merchant = cleaned;
        break;
      }
    }

    // 2. Amount extraction: prioritize Grand Total / Total / Net Payable / Amount Due lines
    let amount = 0;
    const totalLineAmounts: number[] = [];
    const allAmounts: number[] = [];

    for (const line of lines) {
      const matches = line.match(/(?:₹|rs\.?|inr|\$|€|£)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/gi);
      if (!matches) continue;

      const isTotalLine = /(grand\s*total|net\s*total|total\s*amount|amount\s*due|net\s*payable|payable|total\b)/i.test(line)
        && !/subtotal|sub\s*total|qty|tax|gst|cgst|sgst/i.test(line);

      for (const m of matches) {
        const numeric = parseFloat(m.replace(/[^0-9.]/g, ''));
        if (!isNaN(numeric) && numeric > 0 && numeric < 10_000_000) {
          allAmounts.push(numeric);
          if (isTotalLine) {
            totalLineAmounts.push(numeric);
          }
        }
      }
    }

    if (totalLineAmounts.length > 0) {
      amount = Math.max(...totalLineAmounts);
    } else if (allAmounts.length > 0) {
      // Fallback to largest decimal amount if present, otherwise largest amount
      const decimals = raw.match(/\d+[.,]\d{2}/g)?.map(n => parseFloat(n.replace(',', '.'))).filter(n => !isNaN(n) && n > 0) || [];
      amount = decimals.length > 0 ? Math.max(...decimals) : Math.max(...allAmounts);
    }

    // 3. Date extraction
    let date = new Date().toISOString().split('T')[0];
    const isoMatch = raw.match(/\b(\d{4}[-/]\d{1,2}[-/]\d{1,2})\b/);
    const dmyMatch = raw.match(/\b(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})\b/);
    if (isoMatch) {
      const parsedDate = new Date(isoMatch[1]);
      if (!isNaN(parsedDate.getTime())) date = parsedDate.toISOString().split('T')[0];
    } else if (dmyMatch) {
      const day = parseInt(dmyMatch[1], 10);
      const month = parseInt(dmyMatch[2], 10);
      let year = parseInt(dmyMatch[3], 10);
      if (year < 100) year += 2000;
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      }
    }

    // 4. Line items extraction (lines with a trailing price)
    const items: string[] = [];
    for (const line of lines) {
      if (/total|subtotal|tax|gst|cgst|sgst|discount|change|cash|upi|card|date|thank/i.test(line)) continue;
      const itemMatch = line.match(/^([a-zA-Z][a-zA-Z0-9\s&.-]{2,35})\s+(?:₹|rs\.?|\$)?\s*\d+(?:\.\d{1,2})?$/i);
      if (itemMatch) {
        items.push(itemMatch[1].trim());
      }
    }

    // 5. Category suggestion
    let suggested_category = 'Other Expense';
    const lowerRaw = raw.toLowerCase();
    if (/food|restaurant|cafe|coffee|pizza|burger|biryani|swiggy|zomato|bakery|hotel|tea|dinner|lunch|grocery|supermarket|mart/.test(lowerRaw)) {
      suggested_category = 'Food & Dining';
    } else if (/uber|ola|fuel|petrol|diesel|taxi|metro|bus|flight|train|parking|toll/.test(lowerRaw)) {
      suggested_category = 'Transportation';
    } else if (/amazon|flipkart|walmart|target|mall|apparel|fashion|store|myntra|electronics/.test(lowerRaw)) {
      suggested_category = 'Shopping';
    } else if (/electric|water|utility|bill|recharge|internet|wifi|broadband|airtel|jio|rent/.test(lowerRaw)) {
      suggested_category = 'Bills';
    } else if (/hospital|pharmacy|doctor|medical|health|clinic|apollo|medplus/.test(lowerRaw)) {
      suggested_category = 'Health';
    } else if (/movie|pvr|inox|netflix|spotify|cinema|ticket/.test(lowerRaw)) {
      suggested_category = 'Entertainment';
    }

    return {
      merchant: merchant.substring(0, 100),
      amount: Math.round(amount * 100) / 100,
      date,
      suggested_category,
      items: items.slice(0, 10),
      raw_text: raw.substring(0, 500),
      confidence: raw.trim().length > 0 ? 0.75 : 0.2
    };
  }
}

export const ocrService = new OCRService();
