'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Users, X, Send, UserCircle } from 'lucide-react';
import { API_BASE } from '@/components/api';

interface Comment {
  id: string;
  user: string;
  text: string;
  timestamp: string;
}

export default function CollaborationPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');

  // Fetch from DB
  useEffect(() => {
    if (isOpen) {
      fetch(`${API_BASE}/collaboration/notes`)
        .then(res => res.json())
        .then(data => setComments(data || []))
        .catch(console.error);
    }
  }, [isOpen]);

  const handleSend = async () => {
    if (!newComment.trim()) return;
    
    try {
      const res = await fetch(`${API_BASE}/collaboration/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_name: 'You', text: newComment })
      });
      if (res.ok) {
        const comment = await res.json();
        setComments([...comments, comment]);
        setNewComment('');
      }
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-24 right-6 p-3 bg-ocean text-white rounded-full shadow-lg hover:bg-ocean/90 transition-colors z-40"
        title="Collaboration"
      >
        <Users className="h-6 w-6" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-24 right-6 w-80 bg-white dark:bg-gray-900 border border-ink/10 dark:border-white/10 rounded-lg shadow-xl z-50 flex flex-col overflow-hidden"
          >
            <div className="p-4 border-b border-ink/10 dark:border-white/10 flex items-center justify-between bg-gray-50 dark:bg-gray-950">
              <div className="flex items-center gap-2 font-medium">
                <MessageSquare className="h-4 w-4 text-ocean" />
                Team Notes
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-ink/50 dark:text-white/50 hover:text-ink dark:hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 flex-1 h-64 overflow-y-auto flex flex-col gap-4">
              {comments.map((comment) => (
                <div key={comment.id} className="flex gap-3">
                  <UserCircle className="h-8 w-8 text-ink/30 dark:text-white/30 shrink-0" />
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{comment.user}</span>
                      <span className="text-xs text-ink/50 dark:text-white/50">{comment.timestamp}</span>
                    </div>
                    <p className="text-sm text-ink/80 dark:text-white/80 mt-1">{comment.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3 border-t border-ink/10 dark:border-white/10 bg-gray-50 dark:bg-gray-950">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Type a note..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  className="flex-1 bg-white dark:bg-gray-900 border border-ink/10 dark:border-white/10 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ocean"
                />
                <button
                  onClick={handleSend}
                  disabled={!newComment.trim()}
                  className="p-2 bg-ocean text-white rounded-md hover:bg-ocean/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
