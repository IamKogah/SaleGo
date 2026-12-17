'use strict';
// Offline review only. The operator supplies the full, deduplicated admission
// history (including closed agreements) and private policy for each review.
// This function cannot reserve a place, publish a benefit or renew an agreement.
function review({history, candidate, capacity, durationDays, start, approved, verified}) {
  const validId = id => typeof id === 'string' && id.length > 0 && id.trim() === id;
  if (!Array.isArray(history) || !validId(candidate) ||
      !Number.isSafeInteger(capacity) || capacity < 1 ||
      !Number.isSafeInteger(durationDays) || durationDays < 1 ||
      typeof start !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(start)) {
    return {status:'invalid'};
  }
  const end = new Date(start + 'T00:00:00Z');
  if (!Number.isFinite(end.getTime()) || end.toISOString().slice(0,10) !== start)
    return {status:'invalid'};
  // Calendar dates, independent of daylight-saving changes in Chile.
  end.setUTCDate(end.getUTCDate() + durationDays - 1);
  if (!Number.isFinite(end.getTime()) || end.getUTCFullYear() > 9999)
    return {status:'invalid'};
  const ids = new Set(history);
  if (![...ids].every(validId) || ids.size !== history.length || ids.size > capacity)
    return {status:'audit'};
  if (ids.has(candidate)) return {status:'duplicate'};
  if (ids.size === capacity) return {status:'waitlist'};
  if (approved !== true || verified !== true) return {status:'pending'};
  return {status:'manual-review', endInclusive:end.toISOString().slice(0,10)};
}
module.exports = {review};
