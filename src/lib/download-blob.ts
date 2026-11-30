/** Initiate a browser download and release its URL even if clicking fails.
 * A successful return means the request was initiated, not that a file was saved.
 */
export function downloadBlob(filename:string,blob:Blob){
 const url=URL.createObjectURL(blob);
 let anchor:HTMLAnchorElement|undefined;
 try{
  anchor=document.createElement("a");
  anchor.href=url;anchor.download=filename;
  document.body.appendChild(anchor);
  anchor.click();
 }finally{
  try{anchor?.remove();}finally{window.setTimeout(()=>URL.revokeObjectURL(url),1000);}
 }
}
