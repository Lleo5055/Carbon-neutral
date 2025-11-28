// app/dashboard/layout.tsx
import React from 'react';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // page.tsx inside each sub-route handles the UI
  return <>{children}</>;
}
