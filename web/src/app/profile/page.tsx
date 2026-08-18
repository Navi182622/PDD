export default function ProfilePage() {
  return (
    <div className="p-6 md:p-10 space-y-6 max-w-2xl mx-auto">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Profile & Settings</h1>
        <p className="text-muted-foreground">Manage your account and preferences.</p>
      </header>

      <div className="p-6 rounded-2xl bg-card border border-border shadow-sm flex items-center gap-6">
        <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center text-primary text-3xl font-bold">
          U
        </div>
        <div>
          <h2 className="text-xl font-bold">User Name</h2>
          <p className="text-muted-foreground">user@example.com</p>
          <span className="inline-block mt-2 px-3 py-1 bg-accent/20 text-accent rounded-full text-xs font-medium">Pro Plan</span>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-semibold text-lg">Preferences</h3>
        <div className="p-4 rounded-xl border border-border bg-card flex justify-between items-center cursor-pointer hover:bg-muted/50 transition-colors">
          <span>Dark Mode</span>
          <div className="w-10 h-6 bg-primary rounded-full relative">
            <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div>
          </div>
        </div>
        <div className="p-4 rounded-xl border border-border bg-card flex justify-between items-center cursor-pointer hover:bg-muted/50 transition-colors">
          <span>Notifications</span>
          <span className="text-muted-foreground">Enabled</span>
        </div>
        <div className="p-4 rounded-xl border border-border bg-card flex justify-between items-center cursor-pointer hover:bg-muted/50 transition-colors">
          <span className="text-red-500 font-medium">Sign Out</span>
        </div>
      </div>
    </div>
  );
}
