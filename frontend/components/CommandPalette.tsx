'use client';

import React, { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { useRouter } from 'next/navigation';
import { Search, Map, Activity, FileText, Settings, FileBox, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE } from '@/components/api';
import './CommandPalette.css'; // We'll add some basic styling

type CaseResult = {
  id: number;
  case_number: string;
  status: string;
};

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  // Toggle the menu when ⌘K is pressed, close on Escape, or open via header button
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onOpenEvent = () => setOpen(true);

    document.addEventListener('keydown', down);
    window.addEventListener('open-command-palette', onOpenEvent);
    return () => {
      document.removeEventListener('keydown', down);
      window.removeEventListener('open-command-palette', onOpenEvent);
    };
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<CaseResult[]>([]);

  useEffect(() => {
    if (!open) return;
    
    const handler = setTimeout(async () => {
      if (!searchQuery.trim()) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const resp = await fetch(`${API_BASE}/cases?court=${encodeURIComponent(searchQuery)}&page_size=5`);
        const data = await resp.json();
        setResults(data.items || []);
      } catch (err) {
        console.error('Failed to search cases', err);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(handler);
  }, [searchQuery, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[16vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Menu"
      onClick={() => setOpen(false)}
    >
      <div
        className="cmdk-dialog w-full max-w-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command
          label="Global Command Menu"
          shouldFilter={false}
        >
          <Command.Input
            autoFocus
            placeholder="Type a command or search for cases..."
            value={searchQuery}
            onValueChange={setSearchQuery}
          />
          <Command.List>
          <Command.Empty>
            {loading ? (
               <div className="flex items-center justify-center py-6 text-ink/50 dark:text-white/50">
                 <Loader2 className="w-5 h-5 animate-spin" />
               </div>
            ) : "No results found."}
          </Command.Empty>
          
          {searchQuery.length > 0 && results.length > 0 && (
             <Command.Group heading="Cases Search Results">
               {results.map(item => (
                 <Command.Item 
                   key={item.id} 
                   onSelect={() => { 
                     router.push(`/cases/${item.id}`);
                     setOpen(false); 
                     setSearchQuery('');
                   }}
                 >
                   <FileBox className="mr-2 h-4 w-4" />
                   {item.case_number} <span className="ml-2 text-xs text-ink/50 dark:text-white/50">({item.status})</span>
                 </Command.Item>
               ))}
             </Command.Group>
          )}

          {searchQuery.length === 0 && (
            <>
              <Command.Group heading="Navigation">
                <Command.Item onSelect={() => { router.push('/hub'); setOpen(false); }}>
                  <Activity className="mr-2 h-4 w-4" />
                  Unified Hub
                </Command.Item>
                <Command.Item onSelect={() => { router.push('/heatmap'); setOpen(false); }}>
                  <Map className="mr-2 h-4 w-4" />
                  Geospatial Map
                </Command.Item>
                <Command.Item onSelect={() => { router.push('/search'); setOpen(false); }}>
                  <Search className="mr-2 h-4 w-4" />
                  Advanced Search
                </Command.Item>
              </Command.Group>

              <Command.Group heading="Quick Actions">
                <Command.Item onSelect={() => { router.push('/corrections'); setOpen(false); }}>
                  <FileText className="mr-2 h-4 w-4" />
                  Submit OCR Correction
                </Command.Item>
                <Command.Item onSelect={() => { 
                    const isDark = document.documentElement.classList.contains('dark');
                    if (isDark) document.documentElement.classList.remove('dark');
                    else document.documentElement.classList.add('dark');
                    setOpen(false);
                }}>
                  <Settings className="mr-2 h-4 w-4" />
                  Toggle Theme
                </Command.Item>
              </Command.Group>
            </>
          )}
        </Command.List>
      </Command>
      </div>
    </div>
  );
}
