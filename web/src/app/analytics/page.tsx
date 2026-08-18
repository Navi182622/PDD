export default function AnalyticsPage() {
  return (
    <div className="p-6 md:p-10 space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
        <p className="text-muted-foreground">Deep dive into your spending habits with AI insights.</p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="p-6 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 border border-border shadow-sm">
          <h3 className="font-semibold text-lg flex items-center gap-2">✨ AI Insights</h3>
          <p className="text-muted-foreground mt-2">
            Based on your recent activity, you are spending 15% more on dining out this month. Consider cooking at home to stay within your $400 budget.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm min-h-[300px] flex items-center justify-center">
          <p className="text-muted-foreground">Spending by Category Chart Placeholder</p>
        </div>
      </div>
    </div>
  );
}
