import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Newspaper, Search, SortAsc, RefreshCw, ExternalLink,
  Clock, ChevronDown, ChevronUp, X, Filter,
} from 'lucide-react';
import { useNews } from '../../hooks/useDataPolling';
import { GlassCard, CardHeader, Skeleton, PulseRing } from '../ui';
import { ALL_NEWS_CATEGORIES, CATEGORY_COLORS } from '../../services/newsService';
import { NEWS_SORT_OPTIONS } from '../../constants';
import { cn } from '../../utils';

// ─── Article card ─────────────────────────────────────────────────────────────
function ArticleCard({ article, index }) {
  const [expanded, setExpanded] = useState(false);
  const cat = CATEGORY_COLORS[article.category] || CATEGORY_COLORS.All;
  const date = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : '';

  return (
    <motion.article
      layout
      id={`article-${index}`}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.4) }}
      className="group relative glass-card-hover rounded-xl border overflow-hidden cursor-pointer"
      style={{ borderColor: 'var(--border-subtle)' }}
      onClick={() => setExpanded(e => !e)}
    >
      {/* Left accent bar */}
      <div className={cn('absolute left-0 top-0 bottom-0 w-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300',
        article.category === 'Science' ? 'bg-emerald-400' :
          article.category === 'EVA' ? 'bg-violet-400' :
            article.category === 'Launch' ? 'bg-amber-400' :
              'bg-cyan-400'
      )} />

      <div className="flex gap-3 p-3.5">
        {/* Thumbnail */}
        {article.urlToImage && (
          <div className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden" style={{ background: 'var(--bg-card)' }}>
            <img
              src={article.urlToImage}
              alt={article.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              onError={e => { e.target.style.display = 'none'; }}
            />
          </div>
        )}

        <div className="flex-1 min-w-0">
          {/* Meta row */}
          <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
            <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full border', cat)}>{article.category}</span>
            <span className="text-xs text-muted-var flex items-center gap-1">
              <Clock className="w-2.5 h-2.5" />{article.relTime || date}
            </span>
            <span className="text-muted-var text-xs">·</span>
            <span className="text-xs text-secondary-var truncate max-w-[120px]">{article.source}</span>
            {article.author && article.author !== article.source && (
              <span className="text-xs text-muted-var truncate hidden sm:block">by {article.author}</span>
            )}
          </div>

          {/* Title */}
          <h4 className="text-sm font-semibold leading-snug text-primary-var line-clamp-2 group-hover:text-accent transition-colors">
            {article.title}
          </h4>

          {/* Actions */}
          <div className="flex items-center gap-2 mt-2">
            {article.url && (
              <a href={article.url} target="_blank" rel="noopener noreferrer"
                onClick={e => e.stopPropagation()}
                className="flex items-center gap-1 text-xs text-cyan-400 hover:underline font-medium"
              >
                <ExternalLink className="w-3 h-3" /> Read More
              </a>
            )}
            <button className="flex items-center gap-1 text-xs text-muted-var ml-auto"
              onClick={e => { e.stopPropagation(); setExpanded(v => !v); }}>
              {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              <span>{expanded ? 'Less' : 'More'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Expandable description */}
      <AnimatePresence>
        {expanded && article.description && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <p className="text-xs leading-relaxed px-4 pb-3.5 pt-0" style={{ color: 'var(--text-secondary)' }}>
              {article.description}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}

// ─── Main feed ────────────────────────────────────────────────────────────────
export function NewsFeed({ onRefresh }) {
  const {
    news, filteredNews, newsLoading, newsError,
    newsFilter, newsSearch, newsSort,
    setNewsFilter, setNewsSearch, setNewsSort,
  } = useNews();
  const [showFilters, setShowFilters] = useState(false);

  return (
    <GlassCard className="flex flex-col h-full" id="news-panel">
      <CardHeader title="Space Intelligence" subtitle={`${filteredNews.length} of ${news.length} articles`} icon={Newspaper} accent="emerald">
        <div className="flex items-center gap-1.5">
          <motion.button id="news-refresh" onClick={onRefresh}
            className="p-1.5 rounded-lg text-muted-var hover:text-emerald-400 hover:bg-emerald-400/10 border border-transparent hover:border-emerald-400/20 transition-all"
            whileTap={{ rotate: 180 }} transition={{ duration: 0.3 }} title="Refresh news">
            <RefreshCw className="w-3.5 h-3.5" />
          </motion.button>
          <PulseRing color="emerald" />
        </div>
      </CardHeader>

      {/* Search + Sort bar */}
      <div className="p-3 border-b space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-var" />
            <input
              id="news-search"
              type="text"
              placeholder="Search articles…"
              value={newsSearch}
              onChange={e => setNewsSearch(e.target.value)}
              className="dash-input pl-8 pr-8"
            />
            {newsSearch && (
              <button onClick={() => setNewsSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-var hover:text-primary-var">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {/* Sort dropdown */}
          <div className="relative">
            <select
              id="news-sort"
              value={newsSort}
              onChange={e => setNewsSort(e.target.value)}
              className="dash-input pr-6 appearance-none cursor-pointer text-xs"
              style={{ paddingRight: '1.75rem', minWidth: '130px' }}
            >
              {NEWS_SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <SortAsc className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-var pointer-events-none" />
          </div>
          <button id="toggle-filters" onClick={() => setShowFilters(v => !v)}
            className={cn('p-2 rounded-lg border text-xs transition-all',
              showFilters ? 'bg-emerald-400/10 border-emerald-400/25 text-emerald-400' : 'glass-card border-subtle text-muted-var hover:text-emerald-400'
            )}>
            <Filter className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Category filters */}
        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden">
              <div className="flex flex-wrap gap-1.5 pt-1">
                {ALL_NEWS_CATEGORIES.map(cat => {
                  const active = newsFilter === cat;
                  const c = CATEGORY_COLORS[cat] || CATEGORY_COLORS.All;
                  return (
                    <motion.button key={cat} id={`filter-${cat}`}
                      onClick={() => setNewsFilter(cat)}
                      className={cn('px-2.5 py-0.5 rounded-full text-xs font-medium border transition-all duration-200',
                        active ? c : 'text-muted-var bg-transparent border-subtle hover:text-secondary-var'
                      )}
                      whileTap={{ scale: 0.94 }}>
                      {cat}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Articles */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {newsLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="p-4 rounded-xl border space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex gap-3">
                <Skeleton className="w-20 h-20 rounded-lg flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-24 rounded-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              </div>
            </div>
          ))
        ) : newsError ? (
          <div className="flex items-center justify-center h-32 text-red-400 text-sm">{newsError}</div>
        ) : filteredNews.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 gap-3">
            <Search className="w-8 h-8 text-muted-var" />
            <p className="text-muted-var text-sm">No articles found</p>
            <button onClick={() => { setNewsFilter('All'); setNewsSearch(''); }}
              className="text-xs text-cyan-400 hover:underline">Clear filters</button>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {filteredNews.map((a, i) => <ArticleCard key={a.id || a.title} article={a} index={i} />)}
          </AnimatePresence>
        )}
      </div>
    </GlassCard>
  );
}
