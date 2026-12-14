const fs = require("fs/promises");
const path = require("path");
const mammoth = require("mammoth");
const pdfParse = require("pdf-parse");

const extractPages = async (filePath, fileType) => {
  const buffer = await fs.readFile(filePath);

  const extension = (
    fileType || path.extname(filePath)
  ).toLowerCase().replace(/^\./, "");

  if (extension === "pdf") {
    const pages = [];

    await pdfParse(buffer, {
      pagerender: async (page) => {
        const text = await page.getTextContent();

        let content = "";
        let previousY;
        for (const item of text.items) {
          const y = item.transform?.[5];
          if (content && previousY !== undefined && y !== undefined && Math.abs(y - previousY) > 2) {
            content += "\n";
          } else if (content && !content.endsWith("\n")) {
            content += " ";
          }
          content += item.str || "";
          if (item.hasEOL) content += "\n";
          previousY = y;
        }

        pages.push({
          pageNumber: page.pageNumber || pages.length + 1,
          content: content
        });

        return content;
      }
    });

    return pages;
  }

  if (extension === "docx") {
    const result = await mammoth.extractRawText({ buffer });

    return [
      {
        pageNumber: 1,
        content: result.value
      }
    ];
  }

  if (["txt", "csv", "md"].includes(extension)) {
    return [
      {
        pageNumber: 1,
        content: buffer.toString("utf8")
      }
    ];
  }

  throw new Error("Unsupported file type");
};

module.exports = { extractPages };