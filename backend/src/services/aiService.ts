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
    signal: AbortSignal.timeout(4000),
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
    const [{ data: transactions }, { data: budgets }] = await Promise.all([
      supabase
        .from('transactions')
        .select('type, amount, description, merchant, date, categories(name)')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .limit(50),
      supabase
        .from('budgets')
        .select('amount, month, year')
        .eq('user_id', userId),
    ]);

    const txList = transactions || [];

    try {
      const txSummary = txList.slice(0, 10).map(t =>
        `${t.type}: ₹${t.amount} - ${(t.categories as any)?.name || 'Unknown'} - ${t.description || t.merchant || ''}`
      ).join('\n') || 'No transactions yet.';

      const geminiPrompt = `You are a helpful financial assistant for an expense tracker app. Answer the user's question based on their recent transactions and app features (Add Transaction, Budgets, Goals, Subscriptions, Financial Health, What-If Planner, Receipt Scanner).

Recent transactions:
${txSummary}

User question: "${prompt}"

Provide a concise, helpful, directly relevant response in 2-4 sentences. If they ask to add an amount or perform an action, give clear step-by-step instructions.`;

      const result = await callGemini(geminiPrompt);
      if (result && result.trim().length > 0) {
        return { reply: result.trim() };
      }
    } catch {
      // Fall through to smart context-aware local assistant
    }

    return { reply: this.smartChatFallback(prompt, txList, budgets || []) };
  }

  private smartChatFallback(prompt: string, txList: any[], budgets: any[]): string {
    const q = prompt.toLowerCase().trim();
    const totalIncome = txList.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const totalExpense = txList.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    const balance = totalIncome - totalExpense;

    const categoryTotals: Record<string, number> = {};
    let biggestTx: any = null;
    txList.filter(t => t.type === 'expense').forEach(t => {
      const cat = (t.categories as any)?.name || 'Other';
      const amt = Number(t.amount || 0);
      categoryTotals[cat] = (categoryTotals[cat] || 0) + amt;
      if (!biggestTx || amt > Number(biggestTx.amount || 0)) biggestTx = t;
    });
    const topCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0];

    // 1. Add / log / record transaction intent (e.g. "add 600", "add 900 for food", "how to add")
    const amountMatch = prompt.match(/\d+(\.\d+)?/);
    if (/\b(add|log|record|enter|create|new)\b/.test(q) && (amountMatch || /expense|income|transaction|money|amount/.test(q))) {
      const amtText = amountMatch ? `₹${amountMatch[0]}` : 'your amount';
      const guessedCat = this.categorizeTextFallback(prompt);
      const catHint = guessedCat.category_name !== 'Other Expense'
        ? ` and choose **${guessedCat.category_name}** (${guessedCat.type})`
        : ' and select a category (e.g., Food & Dining, Transport, Bills)';
      return `To add ${amtText}:\n1) Open the **Add** tab (bottom bar on Android, or **Add Transaction** in the Web sidebar).\n2) Select **Expense** or **Income**.\n3) Enter **${amountMatch ? amountMatch[0] : 'the amount'}**${catHint}.\n4) Tap **Save Transaction** — it will sync automatically across Web and Android!`;
    }

    // 2. Greetings / small talk
    if (/^(hi+|hello+|hey+|good\s*(morning|afternoon|evening)|how are you\??|what'?s up\??)[!.\s]*$/.test(q)) {
      if (txList.length === 0) {
        return `Hi! I'm doing great and ready to help. You don't have any transactions recorded yet—open the **Add** tab to log your first expense or income, and I'll start analyzing your spending!`;
      }
      return `Hi! I'm doing great. Here's your quick snapshot: **₹${totalIncome.toLocaleString('en-IN')}** income, **₹${totalExpense.toLocaleString('en-IN')}** expenses, and **₹${balance.toLocaleString('en-IN')}** balance across ${txList.length} recent transactions. Ask me about your top spending, budgets, or how to add a transaction!`;
    }

    // 3. Biggest / top / where did I spend
    if (/spend|spent|expense|biggest|most|top|category|where|breakdown/.test(q)) {
      if (txList.filter(t => t.type === 'expense').length === 0) {
        return `You haven't logged any expenses yet. Go to **Add Transaction** to record an expense, and I'll show your top categories and spending breakdown.`;
      }
      const topStr = topCategory ? `Your highest spending category is **${topCategory[0]}** (₹${topCategory[1].toLocaleString('en-IN')}). ` : '';
      const bigStr = biggestTx ? `Your largest single expense was **₹${Number(biggestTx.amount).toLocaleString('en-IN')}** (${biggestTx.merchant || biggestTx.description || 'Expense'}).` : '';
      return `Your total recorded expenses are **₹${totalExpense.toLocaleString('en-IN')}**. ${topStr}${bigStr}`.trim();
    }

    // 4. Balance / income / summary
    if (/balance|income|earn|total|summary|overview/.test(q)) {
      return `Your current summary: **Total Income:** ₹${totalIncome.toLocaleString('en-IN')} | **Total Expenses:** ₹${totalExpense.toLocaleString('en-IN')} | **Net Balance:** ₹${balance.toLocaleString('en-IN')}.`;
    }

    // 5. Budget / limit
    if (/budget|limit|overspend/.test(q)) {
      const now = new Date();
      const totalBudget = budgets
        .filter(b => Number(b.month) === now.getMonth() + 1 && Number(b.year) === now.getFullYear())
        .reduce((s, b) => s + Number(b.amount || 0), 0);
      if (totalBudget > 0) {
        const pct = Math.round((totalExpense / totalBudget) * 100);
        return `Your monthly budget is **₹${totalBudget.toLocaleString('en-IN')}**, and you've spent **₹${totalExpense.toLocaleString('en-IN')}** (${pct}% used). You can adjust limits anytime in the **Budgets** section.`;
      }
      return `You haven't set a budget for this month yet. Open **Budgets** (Sidebar on Web, or Smart Features on Android Home) and tap **+** to set a monthly spending limit.`;
    }

    // 6. Save / savings / tips
    if (/save|saving|tip|reduce|cut/.test(q)) {
      const tipCat = topCategory ? `Start by trimming **${topCategory[0]}** (currently ₹${topCategory[1].toLocaleString('en-IN')}). ` : '';
      return `${tipCat}You can also test monthly cuts in the **What-If Planner** or set a target in **Goals** to automate your savings.`;
    }

    // 7. Goals / Subscriptions / Health / What-if / Receipt
    if (/goal|target/.test(q)) {
      return `Open **Goals** from the Web sidebar or Android **Smart Features** grid to create a savings target and track your progress bar.`;
    }
    if (/sub|recurring|netflix|spotify/.test(q)) {
      return `Open **Subscriptions** to track recurring monthly/yearly bills and upcoming renewal dates.`;
    }
    if (/health|score/.test(q)) {
      return `Open **Financial Health** to view your 0–100 wellness score based on your savings rate, emergency buffer, and budget adherence.`;
    }
    if (/receipt|scan|ocr|voice/.test(q)) {
      return `On **Add Transaction** (or **Receipt Scanner** on Web), you can upload a receipt photo for automatic OCR extraction or use Voice Input to auto-fill details.`;
    }

    return `I've checked your ${txList.length} recent transactions (Income: ₹${totalIncome.toLocaleString('en-IN')}, Expenses: ₹${totalExpense.toLocaleString('en-IN')}). Try asking things like *"How much did I spend?"*, *"Add 600 for food"*, *"What is my budget?"*, or *"How can I save more?"*.`;
  }
}

export const aiService = new AIService();
