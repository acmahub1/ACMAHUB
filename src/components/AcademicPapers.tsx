import React, { useState, useEffect } from "react";
import { Search, Bookmark, BookmarkCheck, FileText, ExternalLink, Lightbulb, RefreshCw, Trash2 } from "lucide-react";
import { collection, query, where, getDocs, addDoc, deleteDoc, doc, setDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { safeFetchJson } from "../lib/api";
import { PaperBookmark } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface PapersProps {
  currentUserId: string;
}

interface AcademicPaper {
  id: string;
  title: string;
  authors: string;
  year: number;
  abstract: string;
  skills: string[];
  url: string;
}

export default function AcademicPapers({ currentUserId }: PapersProps) {
  const [searchQuery, setSearchQuery] = useState("Zero Knowledge Proofs");
  const [papers, setPapers] = useState<AcademicPaper[]>([]);
  const [aiInsight, setAiInsight] = useState("");
  const [searching, setSearching] = useState(false);
  const [bookmarks, setBookmarks] = useState<PaperBookmark[]>([]);
  const [loadingBookmarks, setLoadingBookmarks] = useState(false);

  // Local storage-backed Recent Searches state
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    const saved = localStorage.getItem("academic_recent_searches");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse recent searches", e);
      }
    }
    return ["Zero Knowledge Proofs", "Neural Networks", "Post-Quantum Cryptography"];
  });

  const addToRecentSearches = (q: string) => {
    const cleaned = q.trim();
    if (!cleaned) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase());
      const updated = [cleaned, ...filtered].slice(0, 6);
      localStorage.setItem("academic_recent_searches", JSON.stringify(updated));
      return updated;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem("academic_recent_searches");
  };

  const handleRecentSearchClick = (q: string) => {
    setSearchQuery(q);
    handleSearch(q);
  };

  // Load bookmarks on mount
  useEffect(() => {
    async function fetchBookmarks() {
      setLoadingBookmarks(true);
      try {
        const q = query(collection(db, "bookmarks"), where("userId", "==", currentUserId));
        const querySnapshot = await getDocs(q);
        const list: PaperBookmark[] = [];
        querySnapshot.forEach((d) => {
          list.push({ id: d.id, ...d.data() } as PaperBookmark);
        });
        setBookmarks(list);
      } catch (err) {
        console.error("Error loading bookmarks:", err);
      } finally {
        setLoadingBookmarks(false);
      }
    }
    fetchBookmarks();
    handleSearch(); // Run initial query
  }, [currentUserId]);

  const handleSearch = async (queryToSearch?: string) => {
    const targetQuery = queryToSearch !== undefined ? queryToSearch : searchQuery;
    if (!targetQuery.trim()) return;
    setSearching(true);
    try {
      const response = await fetch("/api/gemini/search-papers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: targetQuery })
      });
      const data = await safeFetchJson(response);
      setPapers(data.papers || []);
      setAiInsight(data.aiInsight || "");
      addToRecentSearches(targetQuery);
    } catch (err) {
      console.error("Error searching papers:", err);
    } finally {
      setSearching(false);
    }
  };

  const handleAddBookmark = async (paper: AcademicPaper) => {
    // Check if already bookmarked
    if (bookmarks.some(b => b.paperId === paper.id)) return;

    try {
      const newBookmark = {
        userId: currentUserId,
        paperId: paper.id,
        title: paper.title,
        authors: paper.authors,
        summary: paper.abstract,
        url: paper.url,
        savedAt: new Date().toLocaleString()
      };

      const docRef = await addDoc(collection(db, "bookmarks"), newBookmark);
      setBookmarks(prev => [...prev, { id: docRef.id, ...newBookmark }]);
    } catch (err) {
      console.error("Error adding bookmark:", err);
    }
  };

  const handleRemoveBookmark = async (id: string) => {
    try {
      await deleteDoc(doc(db, "bookmarks", id));
      setBookmarks(prev => prev.filter(b => b.id !== id));
    } catch (err) {
      console.error("Error deleting bookmark:", err);
    }
  };

  return (
    <div id="academic-papers-root" className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-slate-200">
      
      {/* Search Console & Results */}
      <div className="lg:col-span-8 space-y-6">
        
        {/* Search Input Card - Frosted Glass */}
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 shadow-xl space-y-3">
          <h3 className="font-bold text-lg text-white">Academic Paper Engine</h3>
          <p className="text-xs text-slate-400">Search global scholarly journals for literature review. Gemini AI summaries compile complex abstracts into digestible skills.</p>
          
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder="Search topics (e.g., Cryptography, Neural Networks, Cyber Defense...)"
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all font-medium placeholder-slate-500"
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={searching || !searchQuery.trim()}
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-xl text-sm font-bold transition-all duration-200 shadow-lg cursor-pointer disabled:opacity-50 flex items-center gap-2 shrink-0"
            >
              {searching ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Analyzing Database...
                </>
              ) : (
                <>Search</>
              )}
            </button>
          </div>
        </div>

        {/* AI Insight banner - Frosted Accent */}
        {aiInsight && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-white/10 rounded-2xl p-5 shadow-lg flex gap-4 items-start backdrop-blur-md"
          >
            <div className="p-2 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-xl shrink-0">
              <Lightbulb className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h4 className="text-xs font-mono font-bold text-indigo-300 uppercase tracking-wider mb-1">Scholar AI Insight</h4>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">{aiInsight}</p>
            </div>
          </motion.div>
        )}

        {/* Papers Results list */}
        <div className="space-y-4">
          {searching ? (
            <div className="text-center py-20 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md">
              <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin mx-auto mb-3" />
              <p className="text-xs font-mono text-slate-400">Gemini Academic AI indexing repositories...</p>
            </div>
          ) : papers.length > 0 ? (
            papers.map((paper) => {
              const isBookmarked = bookmarks.some(b => b.paperId === paper.id);
              
              return (
                <div key={paper.id} className="bg-white/5 border border-white/10 rounded-2xl p-5 shadow-md hover:border-indigo-500/50 transition-all duration-200 space-y-3 backdrop-blur-md">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <h4 className="font-bold text-white text-sm md:text-base leading-snug">{paper.title}</h4>
                      <div className="text-xs text-slate-400 font-medium mt-1">
                        Authors: <span className="text-indigo-400">{paper.authors}</span> &bull; Year: {paper.year}
                      </div>
                    </div>

                    <button
                      onClick={() => isBookmarked ? null : handleAddBookmark(paper)}
                      className={`p-2.5 rounded-xl border transition-all shrink-0 cursor-pointer ${
                        isBookmarked
                          ? "bg-green-500/20 border-green-500/30 text-green-400"
                          : "bg-white/5 border-white/10 hover:border-indigo-500/50 text-slate-400 hover:text-white"
                      }`}
                      title={isBookmarked ? "Bookmarked!" : "Bookmark for offline review"}
                    >
                      {isBookmarked ? (
                        <BookmarkCheck className="w-4 h-4" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed bg-black/20 p-4 rounded-xl border border-white/5 font-mono">
                    {paper.abstract}
                  </p>

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap gap-2">
                      {paper.skills.map((skill, idx) => (
                        <span key={idx} className="text-[10px] bg-white/5 text-slate-400 border border-white/10 px-2 py-0.5 rounded font-mono font-medium">
                          {skill}
                        </span>
                      ))}
                    </div>

                    <a
                      href={paper.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-indigo-400 hover:text-indigo-300 font-mono flex items-center gap-1 shrink-0"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      arXiv source
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-20 bg-white/5 border border-white/10 rounded-2xl text-slate-500 font-mono text-xs backdrop-blur-md">
              Execute a search above to crawl peer-reviewed computer science literature.
            </div>
          )}
        </div>
      </div>

      {/* Sidebar with Recent Searches & Bookmarks */}
      <div className="lg:col-span-4 space-y-6">
        
        {/* Recent Searches Sidebar Panel */}
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 shadow-xl flex flex-col">
          <h4 className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-4 pb-2 border-b border-white/10 flex justify-between items-center">
            <span className="flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-indigo-400" />
              RECENT SEARCHES
            </span>
            {recentSearches.length > 0 && (
              <button
                onClick={clearRecentSearches}
                className="text-[9px] text-rose-400 hover:text-rose-300 font-mono flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                CLEAR ALL
              </button>
            )}
          </h4>

          <div className="flex flex-wrap gap-2">
            {recentSearches.length > 0 ? (
              recentSearches.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleRecentSearchClick(q)}
                  className={`text-[11px] px-3 py-1.5 rounded-xl border font-sans text-left transition-all cursor-pointer flex items-center justify-between gap-2 max-w-full truncate ${
                    searchQuery.toLowerCase() === q.toLowerCase()
                      ? "bg-indigo-600/20 border-indigo-500/50 text-white font-medium"
                      : "bg-white/5 border-white/5 text-slate-300 hover:border-indigo-500/30 hover:text-white"
                  }`}
                  title={`Search for "${q}"`}
                >
                  <span className="truncate">{q}</span>
                  <ExternalLink className="w-2.5 h-2.5 opacity-40 shrink-0" />
                </button>
              ))
            ) : (
              <div className="text-center py-4 text-slate-500 font-mono text-xs w-full">
                No recent searches.
              </div>
            )}
          </div>
        </div>

        {/* Bookmarked Papers Sidebar (Offline Viewing) */}
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 shadow-xl flex flex-col">
          <h4 className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-4 pb-2 border-b border-white/10 flex justify-between items-center">
            <span className="flex items-center gap-1.5">
              <Bookmark className="w-3.5 h-3.5 text-indigo-400" />
              BOOKMARKED PAPERS
            </span>
            <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded font-bold font-mono">OFFLINE</span>
          </h4>

          <div className="space-y-4 overflow-y-auto max-h-[400px] pr-1">
            {loadingBookmarks ? (
              <div className="text-center py-10">
                <RefreshCw className="w-5 h-5 text-indigo-400 animate-spin mx-auto mb-2" />
                <p className="text-[10px] font-mono text-slate-500">Loading library...</p>
              </div>
            ) : bookmarks.map((b) => (
              <div key={b.id} className="p-3.5 bg-white/5 rounded-xl border border-white/5 space-y-2 relative group hover:border-indigo-500/30 transition-all">
                <button
                  onClick={() => handleRemoveBookmark(b.id)}
                  className="absolute top-3.5 right-3.5 text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer p-0.5"
                  title="Remove Bookmark"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <h5 className="font-bold text-xs text-white line-clamp-2 pr-4 leading-snug">{b.title}</h5>
                <p className="text-[10px] text-slate-500 font-mono leading-none">By: {b.authors}</p>
                
                <p className="text-[10px] text-slate-400 leading-relaxed font-sans line-clamp-3 bg-black/20 p-2 rounded border border-white/5">
                  {b.summary}
                </p>

                <div className="flex justify-between items-center pt-1">
                  <span className="text-[8px] text-slate-500 font-mono">Saved: {b.savedAt.split(",")[0]}</span>
                  <a
                    href={b.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] text-indigo-400 hover:text-indigo-300 font-mono flex items-center gap-0.5"
                  >
                    Source <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>
            ))}
            {bookmarks.length === 0 && (
              <div className="text-center py-12 text-slate-500 font-mono text-xs">
                No articles bookmarked yet. Save scholarly entries here for later reading.
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
