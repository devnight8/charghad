/**
 * Zero-dependency .xlsx and .csv reader for modern browsers (and Node v22+).
 * Parses ZIP Central Directory + Deflate-raw via native DecompressionStream,
 * then extracts sharedStrings and the first worksheet grid via XML DOMParser.
 */

interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

const textDecoder = new TextDecoder('utf-8');

function findEndOfCentralDirectory(view: DataView, byteLength: number): number {
  const minOffset = Math.max(0, byteLength - 65557);
  for (let offset = byteLength - 22; offset >= minOffset; offset--) {
    if (view.getUint32(offset, true) === 0x06054b50) {
      return offset;
    }
  }
  return -1;
}

function readZipDirectory(buffer: ArrayBuffer): Map<string, ZipEntry> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const eocdOffset = findEndOfCentralDirectory(view, bytes.byteLength);
  if (eocdOffset < 0) {
    throw new Error('ساختار فایل اکسل (.xlsx) معتبر نیست.');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const entries = new Map<string, ZipEntry>();

  let pos = cdOffset;
  for (let i = 0; i < totalEntries && pos + 46 <= bytes.byteLength; i++) {
    if (view.getUint32(pos, true) !== 0x02014b50) break;
    const method = view.getUint16(pos + 10, true);
    const compressedSize = view.getUint32(pos + 20, true);
    const uncompressedSize = view.getUint32(pos + 24, true);
    const fileNameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localHeaderOffset = view.getUint32(pos + 42, true);
    const nameBytes = bytes.subarray(pos + 46, pos + 46 + fileNameLen);
    const name = textDecoder.decode(nameBytes).replace(/\\/g, '/');

    entries.set(name, {
      name,
      method,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });
    pos += 46 + fileNameLen + extraLen + commentLen;
  }

  return entries;
}

async function inflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('مرورگر شما از باز کردن فایل اکسل پشتیبانی نمی‌کند. لطفاً فایل را با فرمت CSV ذخیره و آپلود کنید.');
  }
  const stream = new DecompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  const safeCopy = new Uint8Array(compressed.byteLength);
  safeCopy.set(compressed);
  // Start writing concurrently while reading so large XML entries never deadlock backpressure
  const writePromise = writer.write(safeCopy).then(() => writer.close());

  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  await writePromise;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

async function readZipEntryText(buffer: ArrayBuffer, entry: ZipEntry): Promise<string> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const lh = entry.localHeaderOffset;
  if (lh + 30 > bytes.byteLength || view.getUint32(lh, true) !== 0x04034b50) {
    throw new Error(`خطا در خواندن بخش داخلی فایل اکسل: ${entry.name}`);
  }
  const fileNameLen = view.getUint16(lh + 26, true);
  const extraLen = view.getUint16(lh + 28, true);
  const dataStart = lh + 30 + fileNameLen + extraLen;
  const compressed = bytes.subarray(dataStart, dataStart + entry.compressedSize);

  if (entry.method === 0) {
    return textDecoder.decode(compressed);
  }
  if (entry.method === 8) {
    const raw = await inflateRaw(compressed);
    return textDecoder.decode(raw);
  }
  throw new Error(`روش فشرده‌سازی پشتیبانی‌نشده (${entry.method}) در فایل اکسل.`);
}

function columnRefToIndex(ref: string): number {
  const letters = ref.replace(/[^A-Za-z]/g, '').toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, col - 1);
}

function parseXml(xml: string): Document {
  const parser = new DOMParser();
  return parser.parseFromString(xml, 'application/xml');
}

function collectTextNodes(el: Element): string {
  const nodes = el.getElementsByTagName('t');
  if (nodes.length === 0) return el.textContent ?? '';
  let out = '';
  for (let i = 0; i < nodes.length; i++) {
    out += nodes[i].textContent ?? '';
  }
  return out;
}

function parseCsvText(csvText: string): string[][] {
  const clean = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(field.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

export interface SpreadsheetSheetData {
  sheetName: string;
  sheetNames: string[];
  rows: string[][];
}

export async function readSpreadsheetFile(
  file: File,
  preferredSheetIndex = 0,
): Promise<SpreadsheetSheetData> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.csv')) {
    const text = await file.text();
    return {
      sheetName: file.name,
      sheetNames: [file.name],
      rows: parseCsvText(text),
    };
  }
  if (lower.endsWith('.xls') && !lower.endsWith('.xlsx')) {
    throw new Error('فرمت قدیمی .xls پشتیبانی نمی‌شود. فایل را در اکسل با فرمت .xlsx ذخیره کنید.');
  }

  const buffer = await file.arrayBuffer();
  return parseXlsxBuffer(buffer, preferredSheetIndex);
}

export async function parseXlsxBuffer(
  buffer: ArrayBuffer,
  preferredSheetIndex = 0,
): Promise<SpreadsheetSheetData> {
  const entries = readZipDirectory(buffer);

  // 1. Read shared strings table if present
  const sharedStrings: string[] = [];
  const ssEntry = entries.get('xl/sharedStrings.xml');
  if (ssEntry) {
    const ssXml = await readZipEntryText(buffer, ssEntry);
    const ssDoc = parseXml(ssXml);
    const siNodes = ssDoc.getElementsByTagName('si');
    for (let i = 0; i < siNodes.length; i++) {
      sharedStrings.push(collectTextNodes(siNodes[i]));
    }
  }

  // 2. Discover sheet names and relationship targets
  const relMap = new Map<string, string>();
  const relsEntry = entries.get('xl/_rels/workbook.xml.rels');
  if (relsEntry) {
    const relsDoc = parseXml(await readZipEntryText(buffer, relsEntry));
    const relNodes = relsDoc.getElementsByTagName('Relationship');
    for (let i = 0; i < relNodes.length; i++) {
      const id = relNodes[i].getAttribute('Id') ?? '';
      const target = (relNodes[i].getAttribute('Target') ?? '').replace(/^\/+/, '');
      if (id && target) {
        const normalized = target.startsWith('xl/') ? target : `xl/${target}`;
        relMap.set(id, normalized);
      }
    }
  }

  const sheets: Array<{ name: string; path: string }> = [];
  const wbEntry = entries.get('xl/workbook.xml');
  if (wbEntry) {
    const wbDoc = parseXml(await readZipEntryText(buffer, wbEntry));
    const sheetNodes = wbDoc.getElementsByTagName('sheet');
    for (let i = 0; i < sheetNodes.length; i++) {
      const node = sheetNodes[i];
      const name = node.getAttribute('name') ?? `Sheet${i + 1}`;
      const rId = node.getAttribute('r:id') ?? node.getAttribute('id') ?? '';
      const target = relMap.get(rId) ?? `xl/worksheets/sheet${i + 1}.xml`;
      if (entries.has(target)) {
        sheets.push({ name, path: target });
      }
    }
  }
  if (sheets.length === 0) {
    const fallback = Array.from(entries.keys())
      .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
      .sort();
    for (const path of fallback) {
      sheets.push({ name: path.replace(/^.*\//, ''), path });
    }
  }
  if (sheets.length === 0) {
    throw new Error('هیچ شیتی داخل فایل اکسل پیدا نشد.');
  }

  const safeIdx = Math.min(Math.max(0, preferredSheetIndex), sheets.length - 1);
  const chosen = sheets[safeIdx];
  const sheetEntry = entries.get(chosen.path);
  if (!sheetEntry) {
    throw new Error('خواندن شیت اول فایل اکسل ممکن نشد.');
  }

  const sheetDoc = parseXml(await readZipEntryText(buffer, sheetEntry));
  const rowNodes = sheetDoc.getElementsByTagName('row');
  const rows: string[][] = [];
  let maxCol = 0;

  for (let r = 0; r < rowNodes.length; r++) {
    const rowEl = rowNodes[r];
    const cellNodes = rowEl.getElementsByTagName('c');
    const rowValues: string[] = [];
    let nextAutoCol = 0;

    for (let c = 0; c < cellNodes.length; c++) {
      const cell = cellNodes[c];
      const ref = cell.getAttribute('r') ?? '';
      const colIdx = ref ? columnRefToIndex(ref) : nextAutoCol;
      nextAutoCol = colIdx + 1;
      const cellType = cell.getAttribute('t') ?? '';

      let value = '';
      if (cellType === 's') {
        const vEl = cell.getElementsByTagName('v')[0];
        const idx = vEl ? Number(vEl.textContent ?? '-1') : -1;
        value = idx >= 0 && idx < sharedStrings.length ? sharedStrings[idx] : '';
      } else if (cellType === 'inlineStr') {
        const isEl = cell.getElementsByTagName('is')[0];
        value = isEl ? collectTextNodes(isEl) : '';
      } else if (cellType === 'str' || cellType === 'b') {
        const vEl = cell.getElementsByTagName('v')[0];
        value = vEl ? (vEl.textContent ?? '') : '';
      } else {
        const vEl = cell.getElementsByTagName('v')[0];
        value = vEl ? (vEl.textContent ?? '') : '';
      }

      rowValues[colIdx] = value.trim();
      if (colIdx > maxCol) maxCol = colIdx;
    }

    if (rowValues.some((cellVal) => cellVal && cellVal.trim() !== '')) {
      rows.push(rowValues);
    }
  }

  // Normalize all rows to equal column length
  const normalizedRows = rows.map((row) => {
    const out: string[] = [];
    for (let i = 0; i <= maxCol; i++) {
      out.push(row[i] ?? '');
    }
    return out;
  });

  return {
    sheetName: chosen.name,
    sheetNames: sheets.map((s) => s.name),
    rows: normalizedRows,
  };
}
