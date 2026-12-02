import type { Firestore } from 'firebase-admin/firestore';

// Owner + admins (the trusted tester is also an admin). Analytics leaves these
// accounts out so the charts reflect customers, not staff testing.
export const STAFF_ROLES = new Set(['owner', 'admin']);

export function isStaff(userData: any): boolean {
  return STAFF_ROLES.has(userData?.role);
}

export async function getStaffUserIds(firestore: Firestore): Promise<Set<string>> {
  const snap = await firestore.collection('users').where('role', 'in', [...STAFF_ROLES]).get();
  return new Set(snap.docs.map(d => d.id));
}
