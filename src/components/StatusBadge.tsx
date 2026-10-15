import React from 'react';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  const norm = String(status || '').toLowerCase();

  let label = status;
  let colorStyles = 'bg-slate-800 text-slate-300 border-slate-700';

  // Bid request & Lot statuses
  if (norm === 'pending') {
    label = 'Pending Approval';
    colorStyles = 'bg-amber-950/60 text-amber-300 border-amber-800/80';
  } else if (norm === 'approved') {
    label = 'Approved';
    colorStyles = 'bg-blue-950/60 text-blue-300 border-blue-800/80';
  } else if (norm === 'locked') {
    label = 'Locked for Execution';
    colorStyles = 'bg-purple-950/60 text-purple-300 border-purple-800/80';
  } else if (norm === 'bid_placed') {
    label = 'Bid Placed at Auction';
    colorStyles = 'bg-indigo-950/60 text-indigo-300 border-indigo-800/80';
  } else if (norm === 'won') {
    label = 'Won';
    colorStyles = 'bg-emerald-950/60 text-emerald-300 border-emerald-700/80 font-bold';
  } else if (norm === 'lost') {
    label = 'Outbid / Lost';
    colorStyles = 'bg-rose-950/60 text-rose-300 border-rose-800/80';
  } else if (norm === 'rejected') {
    label = 'Rejected';
    colorStyles = 'bg-rose-950/70 text-rose-300 border-rose-800';
  } else if (norm === 'cancelled') {
    label = 'Cancelled';
    colorStyles = 'bg-slate-900 text-slate-400 border-slate-800';
  } else if (norm === 'suspended') {
    label = 'Account Suspended';
    colorStyles = 'bg-red-950 text-red-300 border-red-800';
  } else if (norm === 'verified') {
    label = 'Verified & Credited';
    colorStyles = 'bg-emerald-950/60 text-emerald-300 border-emerald-700';
  } else if (norm === 'pending_verification') {
    label = 'Pending Bank Verification';
    colorStyles = 'bg-amber-950/60 text-amber-300 border-amber-800';
  } else if (norm === 'active') {
    label = 'Active Auction';
    colorStyles = 'bg-emerald-950/60 text-emerald-300 border-emerald-800';
  } else if (norm === 'ended') {
    label = 'Auction Ended';
    colorStyles = 'bg-slate-800 text-slate-400 border-slate-700';
  } else if (norm === 'issued') {
    label = 'Issued';
    colorStyles = 'bg-blue-950/60 text-blue-300 border-blue-800';
  } else if (norm === 'paid') {
    label = 'Paid in Full';
    colorStyles = 'bg-emerald-950/60 text-emerald-300 border-emerald-800';
  } else if (norm === 'partially_paid') {
    label = 'Partially Paid';
    colorStyles = 'bg-amber-950/60 text-amber-300 border-amber-800';
  } else if (norm === 'booked') {
    label = 'Vessel Booked';
    colorStyles = 'bg-sky-950/60 text-sky-300 border-sky-800';
  } else if (norm === 'loaded') {
    label = 'Vehicle Loaded';
    colorStyles = 'bg-indigo-950/60 text-indigo-300 border-indigo-800';
  } else if (norm === 'departed') {
    label = 'Vessel Departed';
    colorStyles = 'bg-teal-950/60 text-teal-300 border-teal-800';
  } else if (norm === 'arrived') {
    label = 'Arrived at Destination';
    colorStyles = 'bg-emerald-950/60 text-emerald-300 border-emerald-800';
  } else if (norm === 'pending_booking') {
    label = 'Pending Booking';
    colorStyles = 'bg-slate-800 text-slate-300 border-slate-700';
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colorStyles} ${className}`}
    >
      {label}
    </span>
  );
};
