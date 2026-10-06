"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Home, List, PlusCircle, BarChart3, User, Sparkles, Target,
  Wallet, CreditCard, Heart, Receipt, Bell, Dices, Search
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

const navItems = [
  { name: "Dashboard", href: "/", icon: Home },
  { name: "Transactions", href: "/transactions", icon: List },
  { name: "Add Transaction", href: "/add", icon: PlusCircle },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "AI Coach", href: "/ai", icon: Sparkles },
  { name: "Goals", href: "/goals", icon: Target },
  { name: "Budgets", href: "/budgets", icon: Wallet },
  { name: "Subscriptions", href: "/subscriptions", icon: CreditCard },
  { name: "Financial Health", href: "/health", icon: Heart },
  { name: "What-If", href: "/whatif", icon: Dices },
  { name: "Receipt Scanner", href: "/receipts", icon: Receipt },
  { name: "Notifications", href: "/notifications", icon: Bell },
  { name: "Profile", href: "/profile", icon: User },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();

  const displayName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split('@')[0] || 'User';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <aside className="hidden md:flex flex-col w-64 h-screen fixed left-0 top-0 border-r border-border bg-card/50 backdrop-blur-sm z-50 overflow-y-auto">
      <div className="p-6 border-b border-border/50 flex-shrink-0">
        <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
          SmartTracker
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">AI Expense Tracker</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));

          return (
            <Link key={item.name} href={item.href} className="block relative">
              <motion.div
                whileHover={{ scale: 1.01, x: 2 }}
                whileTap={{ scale: 0.98 }}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors relative z-10 text-sm",
                  isActive ? "text-primary-foreground font-semibold" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute inset-0 bg-primary rounded-xl -z-10 shadow-lg shadow-primary/25"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <item.icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.name}</span>
              </motion.div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border/50 flex-shrink-0">
        <Link href="/profile">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">
              {initial}
            </div>
            <div className="text-sm min-w-0">
              <p className="font-medium truncate">{displayName}</p>
              <p className="text-xs text-muted-foreground truncate">{user?.email || 'Signed In'}</p>
            </div>
          </div>
        </Link>
      </div>
    </aside>
  );
}
