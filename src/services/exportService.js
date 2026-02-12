const PDFDocument = require("pdfkit");
const { Parser } = require("json2csv");

/**
 * Export Service for generating exports
 */
const ExportService = {
  /**
   * Export bookmarks to JSON
   */
  toJSON(bookmarks) {
    return JSON.stringify(bookmarks, null, 2);
  },

  /**
   * Export bookmarks to CSV
   */
  toCSV(bookmarks) {
    if (!bookmarks || bookmarks.length === 0) {
      return "No bookmarks to export";
    }

    const fields = [
      { label: "Highlighted Text", value: "highlighted_text" },
      { label: "Explanation", value: "explanation" },
      { label: "Page Number", value: "page_number" },
      { label: "PDF Name", value: "pdf_name" },
      { label: "Difficulty Mode", value: "difficulty_mode" },
      { label: "Tags", value: (row) => JSON.stringify(row.tags || []) },
      { label: "Is Favorite", value: "is_favorite" },
      { label: "Created At", value: "created_at" },
    ];

    const parser = new Parser({ fields });
    return parser.parse(bookmarks);
  },

  /**
   * Export bookmarks to PDF
   */
  toPDF(bookmarks, userEmail = "") {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          margin: 50,
          size: "A4",
        });
        const chunks = [];

        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);

        // Title
        doc.fontSize(24).font("Helvetica-Bold");
        doc.text("PDF Explainer Bookmarks", { align: "center" });
        doc.moveDown();

        // Subtitle
        doc.fontSize(12).font("Helvetica");
        doc.text(`Exported for: ${userEmail}`, { align: "center" });
        doc.text(`Date: ${new Date().toLocaleDateString()}`, {
          align: "center",
        });
        doc.moveDown(2);

        if (!bookmarks || bookmarks.length === 0) {
          doc.fontSize(14).text("No bookmarks to export.", { align: "center" });
          doc.end();
          return;
        }

        // Bookmarks
        bookmarks.forEach((bookmark, index) => {
          // Check if we need a new page
          if (doc.y > 700) {
            doc.addPage();
          }

          // Bookmark number and PDF name
          doc.fontSize(14).font("Helvetica-Bold");
          doc.text(`${index + 1}. ${bookmark.pdf_name || "Unknown PDF"}`, {
            continued: false,
          });

          if (bookmark.page_number) {
            doc.fontSize(10).font("Helvetica");
            doc.text(`Page ${bookmark.page_number}`, {
              indent: 20,
              color: "#666666",
            });
          }

          doc.moveDown(0.5);

          // Highlighted text
          doc.fontSize(11).font("Helvetica-Bold");
          doc.text("Highlighted:", { indent: 20 });
          doc.font("Helvetica");
          doc.text(`"${this.truncateText(bookmark.highlighted_text, 300)}"`, {
            indent: 20,
            width: 460,
          });

          doc.moveDown(0.5);

          // Explanation
          doc.fontSize(11).font("Helvetica-Bold");
          doc.text("Explanation:", { indent: 20 });
          doc.font("Helvetica");
          doc.text(this.truncateText(bookmark.explanation, 500), {
            indent: 20,
            width: 460,
          });

          // Tags
          if (bookmark.tags && bookmark.tags.length > 0) {
            doc.moveDown(0.3);
            doc.fontSize(9).font("Helvetica");
            doc.text(`Tags: ${bookmark.tags.join(", ")}`, {
              indent: 20,
              color: "#888888",
            });
          }

          // Separator
          doc.moveDown();
          doc
            .strokeColor("#eeeeee")
            .lineWidth(0.5)
            .moveTo(50, doc.y)
            .lineTo(545, doc.y)
            .stroke();
          doc.moveDown();
        });

        // Footer
        doc.fontSize(9).font("Helvetica");
        doc.text(
          `Total bookmarks: ${bookmarks.length}`,
          50,
          doc.page.height - 50,
          { align: "center" },
        );

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  },

  /**
   * Truncate text for PDF export
   */
  truncateText(text, maxLength) {
    if (!text) return "";
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  },

  /**
   * Get content type for format
   */
  getContentType(format) {
    const types = {
      json: "application/json",
      csv: "text/csv",
      pdf: "application/pdf",
    };
    return types[format] || "application/octet-stream";
  },

  /**
   * Get file extension for format
   */
  getExtension(format) {
    return format || "json";
  },
};

module.exports = ExportService;
