export default function Home() {
  return (
    <div className="p-6 md:p-10 space-y-6">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's your financial overview.</p>
        </div>
      </header>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Metric Cards placeholders */}
        {[
          { label: "Total Balance", value: "$12,450.00", change: "+2.5%" },
          { label: "Monthly Income", value: "$4,200.00", change: "+10%" },
          { label: "Monthly Expense", value: "$1,850.00", change: "-5%" },
          { label: "Active Budgets", value: "3", change: "On Track" },
        ].map((stat, i) => (
          <div key={i} className="p-6 rounded-2xl bg-card border border-border shadow-sm">
            <h3 className="text-sm font-medium text-muted-foreground">{stat.label}</h3>
            <p className="text-2xl font-bold mt-2">{stat.value}</p>
            <p className="text-xs text-accent mt-1">{stat.change} from last month</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="lg:col-span-2 p-6 rounded-2xl bg-card border border-border shadow-sm min-h-[300px]">
          <h3 className="font-semibold mb-4">Cash Flow Overview</h3>
          <div className="flex items-center justify-center h-[200px] text-muted-foreground bg-muted/20 rounded-xl border border-dashed border-border">
            Chart Placeholder
          </div>
        </div>
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm min-h-[300px]">
          <h3 className="font-semibold mb-4">Recent Transactions</h3>
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex justify-between items-center pb-2 border-b border-border/50 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                    🛍️
                  </div>
                  <div>
                    <p className="font-medium text-sm">Groceries</p>
                    <p className="text-xs text-muted-foreground">Today</p>
                  </div>
                </div>
                <p className="font-semibold text-sm">-$85.00</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
