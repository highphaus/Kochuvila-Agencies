import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'react-router-dom';
import { Search, Package, Phone, MapPin, Calendar, CheckCircle2, Loader2, Truck, Copy, Check, ExternalLink } from 'lucide-react';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { fetchOrderById } from '@/lib/api';
import { formatINR } from '@/lib/utils';
import { Order } from '@/types';

export default function TrackOrderPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('orderNumber')?.trim() || '';
  const [query, setQuery] = useState(initialQuery);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(Boolean(initialQuery));
  const [copiedTracking, setCopiedTracking] = useState(false);

  const loadOrder = (orderNum: string) => {
    if (!orderNum) return;
    setLoading(true);
    setHasSearched(true);
    fetchOrderById(orderNum)
      .then((data) => {
        setOrder(data);
      })
      .catch(() => {
        setOrder(null);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    if (initialQuery) {
      loadOrder(initialQuery);
    }
  }, [initialQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setSearchParams({ orderNumber: query.trim() });
      loadOrder(query.trim());
    }
  };

  const phone = '919745111141';
  const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(
    `Hello Kochuvila Agencies, I am inquiring about the delivery timeline of order: ${query || ''}`
  )}`;

  return (
    <div className="bg-[#f8fbfe] min-h-screen py-10 sm:py-16">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center max-w-xl mx-auto mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-primary">
            Doorstep Tracking
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-brand-dark font-display mt-1">
            Track Your Kochuvila Order
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            Enter your order reference number (e.g. KCH-2026-9041) to view real-time delivery status from our Trivandrum showroom.
          </p>
        </div>

        {/* Search Input Box */}
        <div className="bg-white rounded-3xl p-6 border border-brand-border shadow-card mb-8">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
              <input
                type="text"
                aria-label="Order Number"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter Order Number (e.g. KCH-2026-9041)"
                required
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30 font-medium uppercase"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 bg-brand-primary hover:bg-brand-primaryHover text-white text-xs sm:text-sm font-bold rounded-xl shadow-button transition-all flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Track Order
            </button>
          </form>

          <div className="mt-3 text-[11px] text-slate-600 flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold">Sample order ID to test:</span>
            <button
              type="button"
              onClick={() => {
                setQuery('KCH-2026-9041');
                setSearchParams({ orderNumber: 'KCH-2026-9041' });
                loadOrder('KCH-2026-9041');
              }}
              className="font-mono text-brand-primary font-bold hover:underline bg-blue-50 px-2 py-0.5 rounded cursor-pointer"
            >
              KCH-2026-9041
            </button>
          </div>
        </div>

        {/* Results Container */}
        {hasSearched && !loading && !order && (
          <div className="bg-white rounded-3xl p-10 border border-brand-border text-center shadow-card space-y-4">
            <Package className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">
              Order "{query}" Not Found
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Please double check the order number from your receipt or contact our showroom helpline for manual verification.
            </p>
            <a
              href="tel:+919745111141"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-primary hover:underline"
            >
              <Phone className="w-4 h-4" />
              Call Showroom Helpline: +91 97451 11141
            </a>
          </div>
        )}

        {order && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-border shadow-card space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-brand-border gap-2">
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Order Reference
                  </span>
                  <p className="text-xl font-black text-brand-dark font-display">
                    {order.orderNumber}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Current Status:</span>
                  <span className="px-3 py-1 bg-brand-primary text-white text-xs font-bold rounded-full shadow-xs">
                    {order.orderStatus}
                  </span>
                </div>
              </div>

              {/* Courier & Tracking Consignment Card */}
              {(order.trackingId || order.courierService) && (
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-50/90 via-sky-50/50 to-slate-50 border border-blue-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-brand-primary text-white flex items-center justify-center shrink-0 shadow-sm">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-black uppercase tracking-wider text-brand-primary bg-white px-2 py-0.5 rounded-md border border-blue-200">
                          {order.courierService || 'Logistics Partner'}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">Consignment Dispatched</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-slate-600 font-bold">Tracking ID:</span>
                        <span className="font-mono text-sm font-black text-black select-all">
                          {order.trackingId || 'N/A'}
                        </span>
                        {order.trackingId && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(order.trackingId!);
                              setCopiedTracking(true);
                              setTimeout(() => setCopiedTracking(false), 2000);
                            }}
                            className="p-1 rounded text-slate-500 hover:text-brand-primary hover:bg-white transition-colors"
                            title="Copy Tracking ID"
                          >
                            {copiedTracking ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {order.trackingUrl && (
                    <a
                      href={order.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-deepBlue text-white font-bold text-xs shadow-xs transition-all whitespace-nowrap self-start sm:self-center"
                    >
                      <span>Track on Courier Site</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}

              {/* Progress Stepper Timeline */}
              <div className="pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-6">
                  Delivery Timeline
                </h4>
                <div className="relative pl-6 sm:pl-8 border-l-2 border-brand-primary/30 space-y-8 my-4">
                  {order.timeline && order.timeline.length > 0 ? (
                    order.timeline.map((event, idx) => (
                      <div key={idx} className="relative group">
                        <div className="absolute -left-[31px] sm:-left-[39px] top-0 w-5 h-5 rounded-full bg-brand-primary text-white flex items-center justify-center text-[10px] shadow-xs">
                          <CheckCircle2 className="w-3.5 h-3.5 fill-brand-primary text-white" />
                        </div>
                        <div>
                          <p className="text-xs sm:text-sm font-bold text-slate-900">
                            {event.status}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {new Date(event.timestamp).toLocaleString('en-IN', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </p>
                          {event.notes && (
                            <p className="text-xs text-slate-600 mt-1 bg-slate-50 p-2 rounded-lg border border-slate-100">
                              {event.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">Order placed and confirmed.</p>
                  )}
                </div>
              </div>

              {/* Destination & Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-brand-border text-xs">
                <div>
                  <h5 className="font-bold text-slate-900 mb-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-brand-primary" />
                    Delivery Destination
                  </h5>
                  <p className="text-slate-700 font-medium">{order.customer.fullName}</p>
                  <p className="text-slate-500">{order.customer.address.street}</p>
                  <p className="text-slate-500">
                    {order.customer.address.city}, {order.customer.address.district} - {order.customer.address.pincode}
                  </p>
                  <p className="text-slate-700 mt-1">Phone: {order.customer.phone}</p>
                </div>

                <div>
                  <h5 className="font-bold text-slate-900 mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-brand-primary" />
                    Order Summary
                  </h5>
                  <p className="text-slate-500">
                    Payment Method: <strong className="text-slate-800">{order.paymentMethod.toUpperCase()}</strong> ({order.paymentStatus})
                  </p>
                  <p className="text-slate-500">
                    Items Count: {order.items.length} units
                  </p>
                  <p className="text-slate-900 font-bold text-sm mt-1">
                    Total: {formatINR(order.totalAmount)}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <span className="text-emerald-950 font-medium text-center sm:text-left">
                Need urgent delivery coordination or time scheduling?
              </span>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-xl font-bold shadow-xs transition-colors whitespace-nowrap"
              >
                <WhatsAppIcon className="w-4 h-4 fill-current" />
                <span>WhatsApp Showroom Support</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
