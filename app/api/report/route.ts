import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { supabase } from '../../../lib/supabaseClient';
import {
  EF_GRID_ELECTRICITY_KG_PER_KWH,
  EF_GENERIC_ROAD_FUEL_KG_PER_LITRE,
  EF_GENERIC_HFC_REFRIGERANT_KG_PER_KG,
} from '../../../lib/emissionFactors';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const period = searchParams.get('period') || 'all';
    const start = searchParams.get('start') || null;
    const end = searchParams.get('end') || null;

    // Load emissions from Supabase
    const { data, error } = await supabase
      .from('emissions')
      .select('*')
      .order('month', { ascending: true });

    if (error || !data) {
      return new NextResponse('Error loading data', { status: 500 });
    }

    // Prepare months
    const months = data.map((row: any) => ({
      monthLabel: row.month,
      electricity: Number(row.electricity_kw || 0),
      fuel: Number(row.fuel_liters || 0),
      refrig: Number(row.refrigerant_kg || 0),
      total: Number(row.total_co2e || 0),
    }));

    // Create PDF
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([842, 595]);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

    const { width, height } = page.getSize();
    const margin = 40;
    let y = height - 60;

    // Header
    page.drawRectangle({
      x: 0,
      y: height - 60,
      width,
      height: 60,
      color: rgb(0.07, 0.14, 0.27),
    });

    page.drawText('UAE SME Carbon Report', {
      x: margin,
      y: height - 40,
      size: 20,
      font: bold,
      color: rgb(1, 1, 1),
    });

    page.drawText(
      `Generated: ${new Date().toLocaleString('en-GB', {
        timeZone: 'Asia/Dubai',
      })}`,
      { x: margin, y: height - 55, size: 10, font, color: rgb(1, 1, 1) }
    );

    y -= 20;

    // Summary
    const totalCo2 = months.reduce((s, m) => s + m.total, 0);
    page.drawText(`Reporting period: ${period}`, { x: margin, y, font });
    y -= 20;

    page.drawText(`Total CO₂e: ${totalCo2.toFixed(2)} kg`, {
      x: margin,
      y,
      font,
    });
    y -= 20;

    // Table header
    y -= 10;
    page.drawRectangle({
      x: margin,
      y: y - 18,
      width: 760,
      height: 18,
      color: rgb(0.07, 0.14, 0.27),
    });

    page.drawText('Month', {
      x: margin + 5,
      y: y - 13,
      font: bold,
      color: rgb(1, 1, 1),
      size: 10,
    });
    page.drawText('Electricity', {
      x: margin + 150,
      y: y - 13,
      font: bold,
      color: rgb(1, 1, 1),
      size: 10,
    });
    page.drawText('Fuel', {
      x: margin + 260,
      y: y - 13,
      font: bold,
      color: rgb(1, 1, 1),
      size: 10,
    });
    page.drawText('Refrigerant', {
      x: margin + 350,
      y: y - 13,
      font: bold,
      color: rgb(1, 1, 1),
      size: 10,
    });
    page.drawText('Total CO₂e', {
      x: margin + 470,
      y: y - 13,
      font: bold,
      color: rgb(1, 1, 1),
      size: 10,
    });

    y -= 18;

    // Rows
    months.forEach((m, idx) => {
      if (idx % 2 === 0) {
        page.drawRectangle({
          x: margin,
          y: y - 18,
          width: 760,
          height: 18,
          color: rgb(0.95, 0.95, 0.97),
        });
      }

      page.drawText(m.monthLabel, {
        x: margin + 5,
        y: y - 13,
        font,
        size: 10,
      });

      page.drawText(String(m.electricity), {
        x: margin + 150,
        y: y - 13,
        font,
        size: 10,
      });

      page.drawText(String(m.fuel), {
        x: margin + 260,
        y: y - 13,
        font,
        size: 10,
      });

      page.drawText(String(m.refrig), {
        x: margin + 350,
        y: y - 13,
        font,
        size: 10,
      });

      page.drawText(String(m.total.toFixed(2)), {
        x: margin + 470,
        y: y - 13,
        font,
        size: 10,
      });

      y -= 18;
    });

    const bytes = await pdf.save();
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition':
          'attachment; filename="uae-sme-carbon-report.pdf"',
      },
    });
  } catch (err) {
    console.error(err);
    return new Response('Failed to generate report', { status: 500 });
  }
}
