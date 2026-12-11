"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Home, List, PlusCircle, BarChart3, User } from "lucide-react";
import { cn } from "@/lib/utils";

// Mobile bottom nav: exactly 5 primary tabs (Home, Transactions, Add, Analytics, Profile)
const navItems = [
  { name: "Home", href: "/", icon: Home },
  { name: "Transactions", href: "/transactions", icon: List },
  { name: "Add", href: "/add", icon: PlusCircle, isCenter: true },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "Profile", href: "/profile", icon: User },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 border-t border-border bg-card/90 backdrop-blur-md z-50 px-2">
      <ul className="flex items-center justify-around h-full">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));

          if (item.isCenter) {
            return (
              <li key={item.name} className="relative h-full flex-1 flex items-center justify-center">
                <Link href={item.href}>
                  <motion.div
                    whileTap={{ scale: 0.85 }}
                    className="w-12 h-12 rounded-full bg-primary flex items-center justify-center shadow-lg shadow-primary/40 -mt-4"
                  >
                    <item.icon className="w-6 h-6 text-primary-foreground" />
                  </motion.div>
                </Link>
              </li>
            );
          }

          return (
            <li key={item.name} className="relative h-full flex-1">
              <Link href={item.href} className="flex flex-col items-center justify-center h-full w-full">
                <motion.div
                  whileTap={{ scale: 0.8 }}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 w-full",
                    isActive ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  <item.icon className={cn("w-5 h-5 transition-transform", isActive && "scale-110")} />
                  <span className={cn("text-[10px] font-medium", isActive ? "text-primary" : "text-muted-foreground")}>
                    {item.name}
                  </span>
                </motion.div>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
