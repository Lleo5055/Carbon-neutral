// app/dashboard/emissions/view-emissions/DownloadReportButton.tsx
"use client";

import React from "react";

export default function DownloadReportButton({
  pdfHref,
}: {
  pdfHref: string;
}) {
  const handleClick = async () => {
    try {
      const res = await fetch(pdfHref, { method: "GET" });

      if (!res.ok) {
        alert("Could not generate PDF report. Please try again.");
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);

      // Open PDF in same tab
      window.location.href = url;

      // Give browser time to load the PDF viewer
      setTimeout(() => {
        window.print();
      }, 800);

    } catch (err) {
      console.error(err);
      alert("Failed to download report.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="h-[32px] px-4 rounded-full border text-xs font-medium bg-white text-slate-700 border-slate-300 hover:bg-slate-900 hover:text-white flex items-center justify-center"
    >
      Download report (PDF)
    </button>
  );
}
