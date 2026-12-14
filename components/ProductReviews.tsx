'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Star, ThumbsUp, CheckCircle2, MessageSquare } from 'lucide-react';

interface Review {
  id: string;
  name: string;
  location: string;
  rating: number;
  date: string;
  title: string;
  comment: string;
  verified: boolean;
  helpfulCount: number;
}

interface ProductReviewsProps {
  productId?: string;
  productName: string;
}

const DEMO_REVIEW_IDS = new Set(['rev-01', 'rev-02', 'rev-03', 'rev-1', 'rev-2', 'rev-3']);

function getApiBase(): string {
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return '/api';
    }
  }
  return (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) || '/api';
}

export default function ProductReviews({ productId, productName }: ProductReviewsProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(false);
  const [helpfulMap, setHelpfulMap] = useState<Record<string, boolean>>({});
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newName, setNewName] = useState('');
  const [newLocation, setNewLocation] = useState('Kerala, India');
  const [newTitle, setNewTitle] = useState('');
  const [newComment, setNewComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    const apiBase = getApiBase();
    const query = productId ? `?productId=${encodeURIComponent(productId)}` : '';
    setLoading(true);

    fetch(`${apiBase}/reviews${query}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!active || !Array.isArray(data)) return;
        const normalized: Review[] = data
          .filter((r: any) => r && !DEMO_REVIEW_IDS.has(String(r._id || r.id || '')))
          .map((r: any) => ({
            id: String(r._id || r.id || `rev-${Math.random()}`),
            name: String(r.userName || 'Verified Customer'),
            location: 'Kerala, India',
            rating: Math.min(5, Math.max(1, Number(r.rating) || 5)),
            date: r.createdAt
              ? new Date(r.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Recent',
            title: String(r.headline || 'Customer Review'),
            comment: String(r.comment || ''),
            verified: Boolean(r.verifiedPurchase),
            helpfulCount: 0,
          }));
        setReviews(normalized);
      })
      .catch(() => {
        if (active) setReviews([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId]);

  const handleHelpful = (id: string) => {
    if (helpfulMap[id]) return;
    setHelpfulMap((prev) => ({ ...prev, [id]: true }));
    setReviews((prev) =>
      prev.map((r) => (r.id === id ? { ...r, helpfulCount: r.helpfulCount + 1 } : r))
    );
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newComment.trim()) return;

    const newRev: Review = {
      id: `rev-${Date.now()}`,
      name: newName.trim(),
      location: newLocation.trim() || 'Kerala, India',
      rating: newRating,
      date: 'Just now',
      title: newTitle.trim() || 'Customer Review',
      comment: newComment.trim(),
      verified: false,
      helpfulCount: 0,
    };

    setReviews((prev) => [newRev, ...prev]);
    setShowReviewForm(false);
    setSubmitted(true);
    setNewName('');
    setNewTitle('');
    setNewComment('');

    const apiBase = getApiBase();
    fetch(`${apiBase}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId,
        productName,
        userName: newRev.name,
        rating: newRating,
        headline: newRev.title,
        comment: newRev.comment,
      }),
    }).catch((err) => console.warn('Could not persist review to backend:', err));
  };

  const { averageRating, distribution } = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      return {
        averageRating: 0,
        distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, pct: 0 })),
      };
    }
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return {
      averageRating: sum / total,
      distribution: [5, 4, 3, 2, 1].map((stars) => {
        const count = reviews.filter((r) => Math.round(r.rating) === stars).length;
        return { stars, pct: Math.round((count / total) * 100) };
      }),
    };
  }, [reviews]);

  return (
    <section className="mt-12 sm:mt-16 bg-white rounded-3xl p-5 sm:p-10 border border-brand-border shadow-card">
      <div className="border-b border-brand-border pb-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-primary">
            Customer Feedback
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-black font-display uppercase tracking-tight mt-0.5">
            Ratings &amp; Customer Reviews
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Customer feedback for {productName}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowReviewForm(!showReviewForm)}
          className="px-5 py-2.5 bg-brand-primary hover:bg-brand-deepBlue text-white text-xs font-bold rounded-xl transition-all shadow-button w-full sm:w-auto flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>{showReviewForm ? 'Close Form' : 'Write a Review'}</span>
        </button>
      </div>

      {submitted && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>Thank you! Your review has been published.</span>
        </div>
      )}

      {/* Review Form */}
      {showReviewForm && (
        <form
          onSubmit={handleSubmitReview}
          className="mb-8 p-4 sm:p-6 rounded-2xl bg-[#F5F7F9] border border-brand-border space-y-4 animate-fade-in text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="font-black text-sm text-black uppercase tracking-tight">
              Share Your Experience
            </h3>
            <button
              type="button"
              onClick={() => setShowReviewForm(false)}
              className="text-slate-400 hover:text-black font-bold cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 font-bold uppercase text-[10px] mb-1">
                Your Rating
              </label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setNewRating(star)}
                    className="p-1 hover:scale-110 transition-transform cursor-pointer"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= newRating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 font-black text-slate-800 text-sm">{newRating} Stars</span>
              </div>
            </div>

            <div>
              <label className="block text-slate-600 font-bold uppercase text-[10px] mb-1">
                Your Name *
              </label>
              <input
                type="text"
                required
                placeholder="Enter your name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 font-bold uppercase text-[10px] mb-1">
                Location (District in Kerala)
              </label>
              <input
                type="text"
                placeholder="e.g. Trivandrum, Kerala"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-bold uppercase text-[10px] mb-1">
                Review Headline
              </label>
              <input
                type="text"
                placeholder="Summary of your experience"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 font-bold uppercase text-[10px] mb-1">
              Detailed Comments *
            </label>
            <textarea
              required
              rows={3}
              placeholder="Share your feedback on delivery, installation, and performance..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-2.5 bg-brand-primary hover:bg-brand-deepBlue text-white font-bold rounded-xl shadow-button transition-all cursor-pointer"
            >
              Post Review
            </button>
          </div>
        </form>
      )}

      {/* Ratings Overview (only populated from actual reviews) */}
      {reviews.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center pb-8 border-b border-brand-border">
          <div className="md:col-span-4 text-center md:text-left space-y-2">
            <div className="flex items-baseline justify-center md:justify-start gap-2">
              <span className="text-4xl sm:text-5xl font-black text-black font-display">
                {averageRating.toFixed(1)}
              </span>
              <span className="text-slate-400 text-sm font-semibold">/ 5.0</span>
            </div>
            <div className="flex items-center justify-center md:justify-start gap-1 text-amber-400">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-5 h-5 ${
                    i < Math.round(averageRating) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Based on {reviews.length} customer {reviews.length === 1 ? 'review' : 'reviews'}
            </p>
          </div>

          <div className="md:col-span-8 space-y-2">
            {distribution.map((d) => (
              <div key={d.stars} className="flex items-center gap-3 text-xs">
                <span className="w-12 font-bold text-slate-700 flex items-center gap-1">
                  <span>{d.stars}</span>
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                </span>
                <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full transition-all duration-500"
                    style={{ width: `${d.pct}%` }}
                  />
                </div>
                <span className="w-10 text-right text-slate-400 font-semibold text-[11px]">
                  {d.pct}%
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Reviews List */}
      <div className={reviews.length > 0 ? 'pt-8 space-y-6' : 'pt-2'}>
        {loading ? (
          <p className="text-xs text-slate-500 py-4 text-center">Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 text-center space-y-2">
            <p className="text-sm font-bold text-slate-800">No customer reviews yet</p>
            <p className="text-xs text-slate-500">
              Purchased this product? Click &ldquo;Write a Review&rdquo; above to share your experience.
            </p>
          </div>
        ) : (
          reviews.map((r) => (
            <div
              key={r.id}
              className="pb-6 border-b border-slate-100 last:border-b-0 space-y-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5 bg-emerald-600 text-white font-bold px-2 py-0.5 rounded text-[11px]">
                    <span>{r.rating}</span>
                    <Star className="w-3 h-3 fill-white" />
                  </div>
                  <h3 className="font-bold text-black text-xs sm:text-sm">
                    {r.title}
                  </h3>
                </div>

                <span className="text-[11px] text-slate-400">{r.date}</span>
              </div>

              <p className="text-slate-700 leading-relaxed font-normal text-xs sm:text-sm">
                {r.comment}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-800">{r.name}</span>
                  <span>•</span>
                  <span>{r.location}</span>
                  {r.verified && (
                    <>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Verified Purchase
                      </span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleHelpful(r.id)}
                  className={`flex items-center gap-1 text-[11px] font-semibold transition-colors px-2.5 py-1 rounded-lg border cursor-pointer ${
                    helpfulMap[r.id]
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'text-slate-500 hover:text-black border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <ThumbsUp className="w-3 h-3" />
                  <span>Helpful ({r.helpfulCount})</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
