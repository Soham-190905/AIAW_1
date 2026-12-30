/** Tells Excel that the file is UTF-8. Browsers remove it when they read the response as text. */
const BYTE_ORDER_MARK = '\uFEFF';

const RELEASE_AFTER_MS = 10_000;

export function saveCsv(csv: string, fileName: string): void {
  const text = csv.startsWith(BYTE_ORDER_MARK) ? csv : BYTE_ORDER_MARK + csv;
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Much later, because some browsers start the download only after this code has finished.
  setTimeout(() => URL.revokeObjectURL(url), RELEASE_AFTER_MS);
}

/** The rows below the header. Line breaks inside quoted values don't start a new row. */
export function countRows(csv: string): number {
  return (
    csv
      .replace(/"[^"]*"/g, '')
      .trimEnd()
      .split('\r\n').length - 1
  );
}

/** Leaves out everything that a file name can't contain, in any language. */
export function csvFileName(eventName: string): string {
  const name = eventName.replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  return [name, 'participants.csv'].filter(Boolean).join('-');
}
