"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface AppHeaderProps {
  chainId?: number;
  nodeStatus?: "online" | "offline" | "loading";
}

const NAV_ITEMS = [
  { href: "/", label: "Escrow" },
  { href: "/explorer", label: "Chain Explorer" },
  { href: "/lab", label: "Boundary Lab" },
];

export function AppHeader({ chainId = 31337, nodeStatus = "loading" }: AppHeaderProps) {
  const pathname = usePathname();
  const nodeColor =
    nodeStatus === "online" ? "#0B7A53" : nodeStatus === "offline" ? "#B42318" : "#9AA3AF";

  return (
    <header className="border-b border-[#E4E7EB] bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="text-[16px] font-semibold tracking-[-0.01em] text-[#0F1B2D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2447C9]"
          >
            Milestone escrow
          </Link>

          <nav aria-label="Primary navigation" className="flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative py-5 text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2447C9] ${
                    active
                      ? "font-medium text-[#0F1B2D]"
                      : "text-[#5D6878] hover:text-[#0F1B2D]"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0F1B2D]"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <p className="hidden items-center gap-2 text-[13px] text-[#5D6878] sm:flex">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: nodeColor }}
            aria-hidden="true"
          />
          Anvil, chain {chainId}
        </p>
      </div>
    </header>
  );
}
