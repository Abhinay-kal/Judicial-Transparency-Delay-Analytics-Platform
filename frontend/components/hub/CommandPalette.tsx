"use client";

import React, { useEffect, useState } from "react";
import { Command } from "cmdk";
import { Search, Gavel, Briefcase, FileText, LayoutDashboard } from "lucide-react";
import type { HubSectionKey } from "@/app/hub/page";

// Simplified types for the palette
type PaletteItem = {
  id: string;
  type: "section" | "judge" | "advocate" | "case";
  title: string;
  subtitle?: string;
  action: () => void;
};

interface CommandPaletteProps {
  setSection: (section: HubSectionKey) => void;
  // Raw data from the parent
  judges: any[];
  advocates: any[];
}

export function CommandPalette({ setSection, judges, advocates }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const sections: PaletteItem[] = [
    { id: "s1", type: "section", title: "Overview", action: () => setSection("overview") },
    { id: "s2", type: "section", title: "Case Search", action: () => setSection("search") },
    { id: "s3", type: "section", title: "Judges", action: () => setSection("judges") },
    { id: "s4", type: "section", title: "Advocates", action: () => setSection("advocates") },
    { id: "s5", type: "section", title: "Analytics", action: () => setSection("analytics") },
  ];

  const judgeItems: PaletteItem[] = judges.map(j => ({
    id: `j-${j.id}`,
    type: "judge",
    title: j.name,
    subtitle: "Judge",
    action: () => {
      // Setup URL params or state to select judge
      setSection("judges");
      setOpen(false);
      // Let the judges page handle URL param via some state (we can just redirect or trigger event)
      const url = new URL(window.location.href);
      url.searchParams.set("section", "judges");
      url.searchParams.set("judge_id", j.id.toString());
      window.history.pushState({}, "", url.toString());
      window.dispatchEvent(new Event("popstate"));
    }
  }));

  const advItems: PaletteItem[] = advocates.map(a => ({
    id: `a-${a.id}`,
    type: "advocate",
    title: a.full_name,
    subtitle: `Advocate • UID: ${a.advocate_uid}`,
    action: () => {
      setSection("advocates");
      setOpen(false);
    }
  }));

  const allItems = [...sections, ...judgeItems, ...advItems];
  
  // Basic filtering handled by cmdk, but we provide all items
  return (
    <>
      <button 
        onClick={() => setOpen(true)}
        className="hidden md:flex items-center gap-2 px-3 py-2 text-sm text-ink/60 bg-white border border-ink/10 rounded-lg hover:border-ink/30 transition-colors w-64 shadow-sm"
      >
        <Search className="w-4 h-4" />
        <span>Search anything...</span>
        <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border border-ink/10 bg-ink/5 px-1.5 font-mono text-[10px] font-medium text-ink/60">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] sm:pt-[20vh] bg-ink/40 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setOpen(false)}>
          <div 
            className="w-full max-w-xl bg-white rounded-xl shadow-2xl border border-ink/10 overflow-hidden flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <Command 
              className="flex w-full flex-col bg-transparent"
              label="Global Command Menu"
            >
              <div className="flex items-center border-b border-ink/10 px-4">
                <Search className="w-5 h-5 text-ink/40 mr-2" />
                <Command.Input 
                  className="flex h-14 w-full bg-transparent py-3 text-sm outline-none placeholder:text-ink/40 disabled:cursor-not-allowed disabled:opacity-50 text-ink font-medium"
                  placeholder="Type a command or search..." 
                  value={search}
                  onValueChange={setSearch}
                  autoFocus
                />
              </div>
              <Command.List className="max-h-[300px] overflow-y-auto p-2 scrollbar-thin">
                <Command.Empty className="py-6 text-center text-sm text-ink/60">
                  No results found.
                </Command.Empty>

                <Command.Group heading="Navigation" className="text-xs font-medium text-ink/50 px-2 py-2">
                  {sections.map(item => (
                    <Command.Item
                      key={item.id}
                      onSelect={() => {
                        item.action();
                        setOpen(false);
                      }}
                      className="relative flex cursor-pointer select-none items-center rounded-md px-2 py-2 text-sm outline-none hover:bg-ocean/10 aria-selected:bg-ocean/10 aria-selected:text-ocean text-ink transition-colors"
                    >
                      <LayoutDashboard className="mr-2 h-4 w-4 text-ink/50" />
                      {item.title}
                    </Command.Item>
                  ))}
                </Command.Group>

                {search.length > 1 && (
                  <>
                    <Command.Group heading="Judges" className="text-xs font-medium text-ink/50 px-2 py-2 mt-2">
                      {judgeItems.slice(0, 10).map(item => (
                        <Command.Item
                          key={item.id}
                          onSelect={item.action}
                          className="relative flex cursor-pointer select-none items-center rounded-md px-2 py-2 text-sm outline-none hover:bg-ocean/10 aria-selected:bg-ocean/10 aria-selected:text-ocean text-ink transition-colors"
                        >
                          <Gavel className="mr-2 h-4 w-4 text-ink/50" />
                          <div className="flex flex-col">
                            <span>{item.title}</span>
                          </div>
                        </Command.Item>
                      ))}
                    </Command.Group>

                    <Command.Group heading="Advocates" className="text-xs font-medium text-ink/50 px-2 py-2 mt-2">
                      {advItems.slice(0, 10).map(item => (
                        <Command.Item
                          key={item.id}
                          onSelect={item.action}
                          className="relative flex cursor-pointer select-none items-center rounded-md px-2 py-2 text-sm outline-none hover:bg-ocean/10 aria-selected:bg-ocean/10 aria-selected:text-ocean text-ink transition-colors"
                        >
                          <Briefcase className="mr-2 h-4 w-4 text-ink/50" />
                          <div className="flex flex-col">
                            <span>{item.title}</span>
                            <span className="text-xs text-ink/50">{item.subtitle}</span>
                          </div>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  </>
                )}
              </Command.List>
            </Command>
          </div>
        </div>
      )}
    </>
  );
}
