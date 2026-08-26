import { supabase } from '../config/supabase';
import { AIInsight, CategorizeResult, VoiceParseResult } from '../types';

// =============================================
// AI Service — Gemini API Integration
// Falls back to rule-based when API key is not configured
// =============================================

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

async function callGemini(prompt: string): Promise<string> {
  if (!GEMINI_API_KEY || GEMINI_API_KEY === 'your-gemini-api-key') {
    throw new Error('GEMINI_API_KEY not configured');
  }

  const response = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1024,
      }
    })
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API error: ${response.status} ${err}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

export class AIService {
  /**
   * Generate AI insights from user's transaction history
   */
  public async getInsights(userId: string): Promise<AIInsight[]> {
    try {
      const { data: transactions } = await supabase
        .from('transactions')
        .select('*, categories(name)')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .limit(50);

      const insights: AIInsight[] = [];

      if (!transactions || transactions.length === 0) {
        insights.push({
          id: 'welcome-1',
          user_id: userId,
          title: 'Welcome to Smart AI Tracker',
          message: 'Add your first transaction to receive personalized AI spending insights and budget alerts.',
          type: 'tip',
          created_at: new Date().toISOString()
        });
        return insights;
      }

      // Try Gemini-powered insights
      try {
        const txSummary = transactions.slice(0, 20).map(t =>
          `${t.type}: ${t.amount} - ${t.categories?.name || 'Unknown'} - ${t.description || t.merchant || ''}`
        ).join('\n');

        const prompt = `Analyze these recent financial transactions and provide exactly 3 actionable insights. Each insight should have a title and a brief message (1-2 sentences max). Format as JSON array: [{"title":"...", "message":"...", "type":"tip|warning|achievement|anomaly"}]

Transactions:
${txSummary}

Return ONLY the JSON array, no other text.`;

        const result = await callGemini(prompt);
        const parsed = JSON.parse(result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim());

        if (Array.isArray(parsed)) {
          return parsed.map((item: any, i: number) => ({
            id: `ai-${i}`,
            user_id: userId,
            title: item.title || 'Financial Insight',
            message: item.message || '',
            type: item.type || 'tip',
            created_at: new Date().toISOString()
          }));
        }
      } catch {
        // Fall back to rule-based insights
      }

      // Rule-based fallback insights
      const totalExpense = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);

      const foodExpense = transactions
        .filter(t => t.type === 'expense' && (
          t.categories?.name?.toLowerCase().includes('food') ||
          t.description?.toLowerCase().includes('food') ||
          t.merchant?.toLowerCase().includes('swiggy') ||
          t.merchant?.toLowerCase().includes('zomato')
        ))
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);

      if (totalExpense > 0 && foodExpense > 0) {
        const foodPct = Math.round((foodExpense / totalExpense) * 100);
        if (foodPct > 30) {
          insights.push({
            id: 'food-alert',
            user_id: userId,
            title: 'High Dining Out Ratio',
            message: `Food & Dining accounts for ${foodPct}% of your expenses. Cooking at home could save ₹${Math.round(foodExpense * 0.35)} this month.`,
            type: 'warning',
            created_at: new Date().toISOString()
          });
        }
      }

      // Anomaly: large single transaction
      const highest = transactions.find(t => t.type === 'expense' && Number(t.amount) > 5000);
      if (highest) {
        insights.push({
          id: 'anomaly-1',
          user_id: userId,
          title: 'Large Purchase Detected',
          message: `₹${highest.amount} at ${highest.merchant || highest.description || 'Merchant'} — keep an eye on category limits.`,
          type: 'anomaly',
          created_at: new Date().toISOString()
        });
      }

      insights.push({
        id: 'tip-1',
        user_id: userId,
        title: 'Smart Savings Tip',
        message: 'Setting up automated transfers on paydays increases monthly savings rates by 22%.',
        type: 'tip',
        created_at: new Date().toISOString()
      });

      return insights;
    } catch (err) {
      console.error('AIService getInsights error:', err);
      return [{
        id: 'fallback-1',
        user_id: userId,
        title: 'Financial Tip',
        message: 'Track daily micro-expenses to stay under monthly budget targets.',
        type: 'tip',
        created_at: new Date().toISOString()
      }];
    }
  }

  /**
   * Auto-categorize text using Gemini or rule-based fallback
   */
  public async categorizeText(text: string): Promise<CategorizeResult> {
    try {
      const prompt = `Categorize this financial transaction description into exactly one category.
Available categories: Food & Dining, Transportation, Shopping, Bills, Entertainment, Health, Education, Salary, Freelance, Investment, Gift, Other Expense, Other Income.

Transaction: "${text}"

Return ONLY a JSON object: {"category_name":"...", "confidence": 0.0-1.0, "type": "expense"|"income"}`;

      const result = await callGemini(prompt);
      const parsed = JSON.parse(result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim());
      return {
        category_name: parsed.category_name || 'Other Expense',
        confidence: parsed.confidence || 0.7,
        type: parsed.type || 'expense'
      };
    } catch {
      return this.categorizeTextFallback(text);
    }
  }

  private categorizeTextFallback(text: string): CategorizeResult {
    const query = text.toLowerCase();
    if (/swiggy|zomato|food|restaurant|lunch|dinner|cafe|starbucks|biryani|pizza/.test(query)) {
      return { category_name: 'Food & Dining', confidence: 0.95, type: 'expense' };
    }
    if (/uber|ola|metro|flight|train|cab|petrol|fuel|bus|auto/.test(query)) {
      return { category_name: 'Transportation', confidence: 0.92, type: 'expense' };
    }
    if (/amazon|flipkart|clothes|mall|shoes|shopping|myntra/.test(query)) {
      return { category_name: 'Shopping', confidence: 0.90, type: 'expense' };
    }
    if (/bill|electricity|water|wifi|recharge|bescom|rent|internet/.test(query)) {
      return { category_name: 'Bills', confidence: 0.94, type: 'expense' };
    }
    if (/movie|pvr|netflix|spotify|cinema|game|concert/.test(query)) {
      return { category_name: 'Entertainment', confidence: 0.91, type: 'expense' };
    }
    if (/hospital|doctor|medicine|pharmacy|health|medical/.test(query)) {
      return { category_name: 'Health', confidence: 0.93, type: 'expense' };
    }
    if (/salary|payroll|stipend|credit|pay/.test(query)) {
      return { category_name: 'Salary', confidence: 0.98, type: 'income' };
    }
    if (/freelance|project|client|contract/.test(query)) {
      return { category_name: 'Freelance', confidence: 0.90, type: 'income' };
    }
    return { category_name: 'Other Expense', confidence: 0.60, type: 'expense' };
  }

  /**
   * Parse a natural language voice transcript into structured transaction data
   */
  public async parseVoiceTranscript(transcript: string): Promise<VoiceParseResult> {
    try {
      const prompt = `Parse this spoken expense/income description into structured data.

Transcript: "${transcript}"

Extract and return ONLY a JSON object with these fields:
{
  "amount": <number or null>,
  "type": "expense" or "income",
  "category": "<category name or null>",
  "merchant": "<merchant/store name or null>",
  "payment_method": "<UPI|Cash|Card|Bank Transfer or null>",
  "description": "<clean description>",
  "date": "<YYYY-MM-DD or null if not mentioned>",
  "confidence": <0.0 to 1.0>
}

If "today" is mentioned, use today's date. If amount is in rupees/rs, extract the number.`;

      const result = await callGemini(prompt);
      const parsed = JSON.parse(result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim());

      return {
        amount: parsed.amount || undefined,
        type: parsed.type || 'expense',
        category: parsed.category || undefined,
        merchant: parsed.merchant || undefined,
        payment_method: parsed.payment_method || undefined,
        description: parsed.description || transcript,
        date: parsed.date || new Date().toISOString().split('T')[0],
        confidence: parsed.confidence || 0.7,
        raw_transcript: transcript
      };
    } catch {
      return this.parseVoiceFallback(transcript);
    }
  }

  private parseVoiceFallback(transcript: string): VoiceParseResult {
    const query = transcript.toLowerCase();
    const numbers = transcript.match(/\d+(\.\d+)?/g);
    const amount = numbers ? parseFloat(numbers[0]) : undefined;

    let type: 'income' | 'expense' = 'expense';
    if (/received|earned|salary|income|credited/.test(query)) type = 'income';

    let payment_method: string | undefined;
    if (/upi|gpay|phonepe|paytm/.test(query)) payment_method = 'UPI';
    else if (/cash/.test(query)) payment_method = 'Cash';
    else if (/card|credit|debit/.test(query)) payment_method = 'Card';

    const categorized = this.categorizeTextFallback(transcript);

    return {
      amount,
      type,
      category: categorized.category_name,
      merchant: undefined,
      payment_method,
      description: transcript,
      date: /today/.test(query) ? new Date().toISOString().split('T')[0] : undefined,
      confidence: 0.5,
      raw_transcript: transcript
    };
  }

  /**
   * Detect spending anomalies
   */
  public async getAnomalies(userId: string): Promise<any[]> {
    const { data: transactions } = await supabase
      .from('transactions')
      .select('*, categories(name)')
      .eq('user_id', userId)
      .eq('type', 'expense')
      .order('date', { ascending: false })
      .limit(100);

    if (!transactions || transactions.length < 5) return [];

    const amounts = transactions.map(t => Number(t.amount));
    const avg = amounts.reduce((s, a) => s + a, 0) / amounts.length;
    const stdDev = Math.sqrt(amounts.reduce((s, a) => s + Math.pow(a - avg, 2), 0) / amounts.length);
    const threshold = avg + 2 * stdDev;

    return transactions
      .filter(t => Number(t.amount) > threshold)
      .map(t => ({
        transaction_id: t.id,
        amount: t.amount,
        merchant: t.merchant || t.description,
        category: t.categories?.name,
        date: t.date,
        deviation: ((Number(t.amount) - avg) / stdDev).toFixed(1),
        message: `₹${t.amount} is ${((Number(t.amount) / avg - 1) * 100).toFixed(0)}% above your average spending of ₹${avg.toFixed(0)}.`
      }));
  }

  /**
   * Get budget recommendations based on historical spending
   */
  public async getBudgetRecommendations(userId: string): Promise<any[]> {
    const { data: transactions } = await supabase
      .from('transactions')
      .select('amount, categories(name)')
      .eq('user_id', userId)
      .eq('type', 'expense')
      .gte('date', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);

    if (!transactions || transactions.length === 0) {
      return [{ category: 'General', recommended_amount: 5000, reason: 'Start with a general budget and adjust based on spending.' }];
    }

    const categoryTotals: Record<string, number[]> = {};
    transactions.forEach(t => {
      const cat = (t.categories as any)?.name || 'Other';
      if (!categoryTotals[cat]) categoryTotals[cat] = [];
      categoryTotals[cat].push(Number(t.amount));
    });

    return Object.entries(categoryTotals).map(([category, amounts]) => {
      const monthlyAvg = amounts.reduce((s, a) => s + a, 0) / 3;
      const recommended = Math.ceil(monthlyAvg * 1.1 / 100) * 100; // Round up to nearest 100, +10% buffer
      return {
        category,
        monthly_average: Math.round(monthlyAvg),
        recommended_amount: recommended,
        reason: `Based on 3-month average of ₹${Math.round(monthlyAvg)} with 10% buffer.`
      };
    });
  }

  /**
   * Conversational chat query
   */
  public async chatQuery(userId: string, prompt: string): Promise<{ reply: string }> {
    try {
      const { data: transactions } = await supabase
        .from('transactions')
        .select('type, amount, description, merchant, categories(name)')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .limit(20);

      const txSummary = transactions?.slice(0, 10).map(t =>
        `${t.type}: ₹${t.amount} - ${(t.categories as any)?.name || 'Unknown'} - ${t.description || t.merchant || ''}`
      ).join('\n') || 'No transactions yet.';

      const geminiPrompt = `You are a helpful financial assistant for an expense tracker app. Answer the user's question based on their recent transactions.

Recent transactions:
${txSummary}

User question: "${prompt}"

Provide a concise, helpful response in 2-3 sentences. Be specific with numbers when possible.`;

      const result = await callGemini(geminiPrompt);
      return { reply: result.trim() };
    } catch {
      // Fallback
      const q = prompt.toLowerCase();
      if (/save|saving/.test(q)) {
        return { reply: 'To boost savings: 1) Follow the 50/30/20 rule, 2) Set monthly category budget alerts, 3) Review recurring subscriptions.' };
      }
      if (/budget|limit/.test(q)) {
        return { reply: 'Check your budget status under the Analytics tab. Set category-specific budgets to track spending limits.' };
      }
      return { reply: 'I am your Smart AI Expense Assistant. Ask me about spending analysis, category limits, or savings recommendations!' };
    }
  }
}

export const aiService = new AIService();
