import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleString("en-IN");
};

const getFeedbackRows = (feedback = []) => {
  return feedback.map((item, index) => ({
    no: index + 1,
    message: item.message || "",
    category: item.category || "General",
    upvotes: Number(item.upvotes || 0),
    date: formatDate(
      item.createdAt || item.created_at || item.timestamp
    ),
  }));
};

const PDF_COLORS = {
  navy: [23, 59, 101],
  blue: [35, 105, 180],
  grey: [100, 116, 139],
  border: [218, 228, 239],
  lightBlue: [239, 246, 253],
  green: [20, 130, 91],
  lightGreen: [234, 247, 240],
  orange: [190, 105, 48],
  lightOrange: [253, 244, 234],
  purple: [105, 76, 145],
  lightPurple: [245, 240, 252],
};

const addPDFSectionHeading = (doc, title, y, margin, pageWidth) => {
  doc.setFillColor(...PDF_COLORS.blue);
  doc.roundedRect(margin, y - 4.5, 1.5, 7, 0.5, 0.5, "F");

  doc.setFont("times", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...PDF_COLORS.navy);
  doc.text(title, margin + 5, y);

  doc.setDrawColor(...PDF_COLORS.border);
  doc.setLineWidth(0.25);
  doc.line(margin + 5, y + 3, pageWidth - margin, y + 3);

  return y + 9;
};

const addPDFMetricCards = (doc, metrics, y, margin, contentWidth) => {
  const gap = 3;
  const cardWidth = (contentWidth - gap * 3) / 4;

  metrics.forEach((metric, index) => {
    const x = margin + index * (cardWidth + gap);

    doc.setFillColor(...metric.background);
    doc.roundedRect(x, y, cardWidth, 23, 2, 2, "F");

    doc.setFont("times", "bold");
    doc.setFontSize(20);
    doc.setTextColor(...metric.color);
    doc.text(
      String(metric.value),
      x + cardWidth / 2,
      y + 10,
      { align: "center" }
    );

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6);
    doc.setTextColor(...PDF_COLORS.grey);
    doc.text(
      metric.label,
      x + cardWidth / 2,
      y + 17,
      { align: "center" }
    );
  });

  return y + 31;
};


export function downloadFeedbackPDF(room, feedback = [], stats) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const title = room?.title || "Anonymous Feedback Meeting";
  const roomCode = room?.code || "N/A";
  const description = room?.description || "No description provided";

  const rows = getFeedbackRows(feedback);

  const totalResponses = feedback.length;

  const totalUpvotes = feedback.reduce(
    (sum, item) => sum + (Number(item.upvotes) || 0),
    0
  );

  const averageUpvotes = totalResponses
    ? (totalUpvotes / totalResponses).toFixed(1)
    : "0.0";

  const categories = {};

  feedback.forEach((item) => {
    const category = item.category || "General";
    categories[category] = (categories[category] || 0) + 1;
  });

  const categoryCount = Object.keys(categories).length;
  const generatedAt = formatDate(new Date());

  let y = 12;

  // =====================================
  // 1. PROFESSIONAL BRAND HEADER
  // =====================================

  doc.setFont("times", "bold");
  doc.setFontSize(30);
  doc.setTextColor(...PDF_COLORS.navy);

  doc.text("WHISPER", pageWidth / 2, y + 9, {
    align: "center",
  });

  doc.setDrawColor(...PDF_COLORS.blue);
  doc.setLineWidth(0.4);

  doc.line(margin + 10, y + 5, 61, y + 5);
  doc.line(
    pageWidth - 61,
    y + 5,
    pageWidth - margin - 10,
    y + 5
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...PDF_COLORS.grey);

  doc.text(
    "A N O N Y M O U S   F E E D B A C K   P L A T F O R M",
    pageWidth / 2,
    y + 16,
    { align: "center" }
  );

  y += 24;

  doc.setFont("times", "bold");
  doc.setFontSize(19);
  doc.setTextColor(...PDF_COLORS.navy);

  doc.text(
    "Meeting Feedback Report",
    pageWidth / 2,
    y,
    { align: "center" }
  );

  y += 6;

  doc.setFont("helvetica", "italic");
  doc.setFontSize(9);
  doc.setTextColor(...PDF_COLORS.grey);

  doc.text(
    "Summary of Anonymous Feedback and Meeting Insights",
    pageWidth / 2,
    y,
    { align: "center" }
  );

  y += 10;

  // =====================================
  // 2. MEETING INFORMATION STRIP
  // =====================================

  doc.setFillColor(...PDF_COLORS.lightBlue);

  doc.roundedRect(
    margin,
    y,
    contentWidth,
    19,
    2,
    2,
    "F"
  );

  const columns = [
    { x: margin + 5, label: "ROOM CODE", value: roomCode },
    { x: margin + 67, label: "STATUS", value: "Meeting Ended" },
    { x: margin + 125, label: "GENERATED ON", value: generatedAt },
  ];

  columns.forEach((item, index) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(...PDF_COLORS.grey);
    doc.text(item.label, item.x, y + 6);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(index === 2 ? 7 : 9);
    doc.setTextColor(
      ...(index === 1 ? PDF_COLORS.green : PDF_COLORS.navy)
    );

    doc.text(
      item.value,
      item.x,
      y + 13
    );
  });

  y += 28;

  // =====================================
  // 3. MEETING OVERVIEW
  // =====================================

  y = addPDFSectionHeading(
    doc,
    "1. Meeting Overview",
    y,
    margin,
    pageWidth
  );

  const overviewRows = [
    ["Meeting Title", title],
    ["Description", description],
    ["Total Responses", String(totalResponses)],
    ["Total Upvotes", String(totalUpvotes)],
    ["Total Categories", String(categoryCount)],
    ["Report Generated", generatedAt],
  ];

  autoTable(doc, {
    startY: y,
    body: overviewRows,
    theme: "plain",

    margin: {
      left: margin + 3,
      right: margin + 3,
    },

    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: PDF_COLORS.navy,
      lineColor: PDF_COLORS.border,
      lineWidth: 0.15,
      overflow: "linebreak",
    },

    columnStyles: {
      0: {
        cellWidth: 43,
        fontStyle: "bold",
        textColor: PDF_COLORS.grey,
      },
      1: {
        cellWidth: "auto",
      },
    },
  });

  y = doc.lastAutoTable.finalY + 10;

  // =====================================
  // 4. KEY INSIGHTS
  // =====================================

  y = addPDFSectionHeading(
    doc,
    "2. Key Insights",
    y,
    margin,
    pageWidth
  );

  y = addPDFMetricCards(
    doc,
    [
      {
        value: totalResponses,
        label: "TOTAL RESPONSES",
        background: PDF_COLORS.lightBlue,
        color: PDF_COLORS.navy,
      },
      {
        value: totalUpvotes,
        label: "TOTAL UPVOTES",
        background: PDF_COLORS.lightGreen,
        color: PDF_COLORS.green,
      },
      {
        value: categoryCount,
        label: "CATEGORIES",
        background: PDF_COLORS.lightOrange,
        color: PDF_COLORS.orange,
      },
      {
        value: averageUpvotes,
        label: "AVG. UPVOTES",
        background: PDF_COLORS.lightPurple,
        color: PDF_COLORS.purple,
      },
    ],
    y,
    margin,
    contentWidth
  );

  // =====================================
  // 5. CATEGORY BREAKDOWN
  // =====================================

  y = addPDFSectionHeading(
    doc,
    "3. Feedback Category Breakdown",
    y,
    margin,
    pageWidth
  );

  const categoryRows = Object.entries(categories).map(
    ([category, count]) => [
      category,
      String(count),
      `${((count / (totalResponses || 1)) * 100).toFixed(1)}%`,
    ]
  );

  autoTable(doc, {
    startY: y,

    head: [[
      "CATEGORY",
      "RESPONSES",
      "PERCENTAGE",
    ]],

    body: categoryRows.length
      ? categoryRows
      : [["No categories", "0", "0.0%"]],

    theme: "grid",

    margin: {
      left: margin,
      right: margin,
    },

    styles: {
      font: "helvetica",
      fontSize: 8,
      cellPadding: 3,
      textColor: PDF_COLORS.navy,
      lineColor: PDF_COLORS.border,
      lineWidth: 0.2,
    },

    headStyles: {
      fillColor: PDF_COLORS.lightBlue,
      textColor: PDF_COLORS.navy,
      fontStyle: "bold",
    },

    columnStyles: {
      0: { cellWidth: 75 },
      1: { halign: "center" },
      2: { halign: "center" },
    },
  });

  y = doc.lastAutoTable.finalY + 10;

  // =====================================
  // 6. DETAILED FEEDBACK
  // =====================================

  y = addPDFSectionHeading(
    doc,
    "4. Detailed Feedback",
    y,
    margin,
    pageWidth
  );

  autoTable(doc, {
    startY: y,

    head: [[
      "NO.",
      "FEEDBACK",
      "CATEGORY",
      "UPVOTES",
      "SUBMITTED AT",
    ]],

    body: rows.length
      ? rows.map((item) => [
          item.no,
          item.message,
          item.category,
          item.upvotes,
          item.date,
        ])
      : [["-", "No feedback submitted", "-", "0", "-"]],

    theme: "grid",

    margin: {
      left: margin,
      right: margin,
      bottom: 20,
    },

    styles: {
      font: "helvetica",
      fontSize: 7.5,
      cellPadding: 2.8,
      textColor: PDF_COLORS.navy,
      lineColor: PDF_COLORS.border,
      lineWidth: 0.2,
      overflow: "linebreak",
      valign: "middle",
    },

    headStyles: {
      fillColor: PDF_COLORS.blue,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 7,
    },

    alternateRowStyles: {
      fillColor: [247, 250, 254],
    },

    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      1: { cellWidth: 65 },
      2: { cellWidth: 28, halign: "center" },
      3: { cellWidth: 19, halign: "center" },
      4: { cellWidth: 60, fontSize: 6.5 },
    },
  });

  // =====================================
  // 7. FOOTER ON EVERY PAGE
  // =====================================

  const pageCount = doc.internal.getNumberOfPages();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);

    doc.setDrawColor(...PDF_COLORS.border);
    doc.setLineWidth(0.3);

    doc.line(
      margin,
      pageHeight - 13,
      pageWidth - margin,
      pageHeight - 13
    );

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...PDF_COLORS.navy);

    doc.text("WHISPER", margin, pageHeight - 8);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(...PDF_COLORS.grey);

    doc.text(
      "Meeting Feedback Report",
      margin + 23,
      pageHeight - 8
    );

    doc.text(
      `Page ${i} of ${pageCount}`,
      pageWidth - margin,
      pageHeight - 8,
      { align: "right" }
    );
  }

  // =====================================
  // 8. DOWNLOAD
  // =====================================

  const safeTitle = title.replace(/[^a-z0-9]/gi, "_");

  doc.save(`WHISPER_${safeTitle}_Report.pdf`);
}

export function downloadFeedbackExcel(room, feedback, stats) {
  const rows = getFeedbackRows(feedback);

  const workbook = XLSX.utils.book_new();

  const summary = [
    ["WHISPER MEETING REPORT"],
    [],
    ["Meeting Title", room?.title || "N/A"],
    ["Room Code", room?.code || "N/A"],
    ["Status", "Meeting Ended"],
    ["Total Responses", feedback.length],
    ["Generated On", formatDate(new Date())],
  ];

  if (room?.description) {
    summary.push(["Description", room.description]);
  }

  if (stats && typeof stats === "object") {
    summary.push([]);
    summary.push(["Additional Analytics"]);
    Object.entries(stats).forEach(([key, value]) => {
      if (
        value === null ||
        ["string", "number", "boolean"].includes(typeof value)
      ) {
        summary.push([key, value]);
      }
    });
  }

  const summarySheet = XLSX.utils.aoa_to_sheet(summary);

  const feedbackSheet = XLSX.utils.json_to_sheet(
    rows.map((item) => ({
      "Serial No.": item.no,
      "Feedback": item.message,
      "Category": item.category,
      "Upvotes": item.upvotes,
      "Submitted At": item.date,
    }))
  );

  summarySheet["!cols"] = [
    { wch: 25 },
    { wch: 45 },
  ];

  feedbackSheet["!cols"] = [
    { wch: 12 },
    { wch: 65 },
    { wch: 20 },
    { wch: 12 },
    { wch: 25 },
  ];

  XLSX.utils.book_append_sheet(workbook, summarySheet, "Meeting Summary");
  XLSX.utils.book_append_sheet(workbook, feedbackSheet, "All Feedback");

  const safeTitle = (room?.title || "Meeting")
    .replace(/[^a-z0-9]/gi, "_");

  XLSX.writeFile(
    workbook,
    `Whisper_${safeTitle}_Report.xlsx`
  );
}