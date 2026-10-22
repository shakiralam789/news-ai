export const instant = false;

import { Suspense } from 'react';
import MemberProfileClient from './member-profile-client';

export default async function MemberProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fafc]" />}>
      <MemberProfileClient userId={id} />
    </Suspense>
  );
}
