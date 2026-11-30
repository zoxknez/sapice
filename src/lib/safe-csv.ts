/** UTF-8 CSV with explicit separator (semicolon by default). Quote every cell and neutralize formula-like
 * text, including leading control characters and full-width formula prefixes.
 * Numeric cells stay numeric; non-finite values are explicitly unknown.
 * Spreadsheet applications differ, so this is not a universal execution sandbox.
 */
export function safeCsv(rows:readonly (readonly (string|number)[])[],separator:","|";"=";"){
 return "\uFEFF"+rows.map(row=>row.map(value=>{
  const text=typeof value==="number"?(Number.isFinite(value)?String(value):"UNKNOWN"):value;
  // Intentionally detect spreadsheet formula prefixes after control characters.
  // eslint-disable-next-line no-control-regex
  const neutral=typeof value==="string"&&(/^[\s\u0000-\u001f\u007f\u200b\ufeff]*[=+\-@＝＋－＠]/u.test(text)||/^[\t\r\n]/.test(text))?"'"+text:text;
  return '"'+neutral.replace(/"/g,'""')+'"';
 }).join(separator)).join("\r\n");
}
