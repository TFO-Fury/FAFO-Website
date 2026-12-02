import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDb } from '../_lib/firebase-admin.js';
import { requireAdmin } from '../_lib/auth.js';
import { analyticsRange } from '../_lib/date-range.js';
import { getStaffUserIds } from '../_lib/staff.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const caller = await requireAdmin(req, res);
  if (!caller) return;

  try {
    const firestore = await getDb();
    // days=-1 previous month, 0 this month, -2 this year, N trailing days (see ../_lib/date-range.ts).
    const { days = '30' } = req.query as { days?: string };
    const { start: cutoff, end: rangeEnd } = analyticsRange(days);

    let ordersQuery = firestore.collection('orders').where('createdAt', '>=', cutoff);
    if (rangeEnd) ordersQuery = ordersQuery.where('createdAt', '<', rangeEnd);
    const snapshot = await ordersQuery
      .orderBy('createdAt', 'desc')
      .limit(500)
      .get();

    // Staff orders are almost all $0 comp grants; leave them out of the customer order list.
    const staffIds = await getStaffUserIds(firestore);
    const orders = snapshot.docs.filter(doc => !staffIds.has(doc.data().userId)).map(doc => {
      const d = doc.data();
      return {
        id: doc.id,
        userId: d.userId,
        email: d.email,
        userEmail: d.userEmail || null,
        plan: d.plan,
        className: d.className,
        amount: d.amount,
        currency: d.currency,
        source: d.source,
        paymentProvider: d.paymentProvider,
        paymentStatus: d.paymentStatus,
        transactionId: d.transactionId,
        excludedFromRevenue: !!d.excludedFromRevenue,
        createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt
      };
    });

    return res.status(200).json({ success: true, orders, count: orders.length });
  } catch (err: any) {
    console.error('[AnalyticsOrders] Error:', err);
    return res.status(500).json({ error: err.message || 'Internal error' });
  }
}
