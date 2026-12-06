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

  // Toggle the menu when ⌘K is pressed
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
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
    <div className="cmdk-overlay" onClick={() => setOpen(false)}>
      <Command.Dialog 
        open={open} 
        onOpenChange={setOpen} 
        label="Global Command Menu"
        onClick={(e) => e.stopPropagation()} // Prevent clicking inside from closing
        className="cmdk-dialog dark:bg-gray-900 dark:text-white"
        shouldFilter={false} // We handle filtering manually so we can show/hide our custom search group easily
      >
        <Command.Input 
          placeholder="Type a command or search for cases..." 
          className="dark:bg-gray-800 dark:text-white"
          value={searchQuery}
          onValueChange={setSearchQuery}
        />
        <Command.List className="dark:bg-gray-900">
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
      </Command.Dialog>
    </div>
  );
}
