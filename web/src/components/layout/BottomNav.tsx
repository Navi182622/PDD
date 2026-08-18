"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Home, List, PlusCircle, BarChart3, User } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { name: "Home", href: "/", icon: Home },
  { name: "Transactions", href: "/transactions", icon: List },
  { name: "Add", href: "/add", icon: PlusCircle },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "Profile", href: "/profile", icon: User },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 border-t border-border bg-card/80 glass z-50 px-2 pb-safe">
      <ul className="flex items-center justify-around h-full">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          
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
                  <item.icon className={cn("w-6 h-6 transition-transform", isActive && "transform -translate-y-1")} />
                  {isActive && (
                    <motion.span 
                      layoutId="bottom-nav-active"
                      className="text-[10px] font-medium absolute bottom-2"
                    >
                      {item.name}
                    </motion.span>
                  )}
                </motion.div>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
