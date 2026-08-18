export default function AddPage() {
  return (
    <div className="p-6 md:p-10 space-y-6 max-w-3xl mx-auto">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Add Record</h1>
        <p className="text-muted-foreground">Log a new expense, income, or scan a receipt.</p>
      </header>

      <div className="p-6 rounded-2xl bg-card border border-border shadow-sm min-h-[400px]">
        <div className="flex gap-4 border-b border-border pb-4 mb-6">
          <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium">Expense</button>
          <button className="px-4 py-2 text-muted-foreground hover:bg-muted rounded-lg font-medium">Income</button>
          <button className="px-4 py-2 text-muted-foreground hover:bg-muted rounded-lg font-medium ml-auto flex items-center gap-2">
            📷 Scan Receipt
          </button>
        </div>
        
        <form className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Amount</label>
            <input type="number" placeholder="$0.00" className="w-full p-3 rounded-xl border border-border bg-background text-2xl font-bold focus:ring-2 focus:ring-primary outline-none transition-all" />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Category</label>
            <select className="w-full p-3 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary outline-none transition-all">
              <option>Select Category</option>
              <option>Food & Dining</option>
              <option>Transportation</option>
            </select>
          </div>

          <button type="button" className="w-full py-3 mt-4 bg-primary text-primary-foreground rounded-xl font-bold hover:bg-primary/90 transition-colors">
            Save Transaction
          </button>
        </form>
      </div>
    </div>
  );
}
