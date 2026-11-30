import {describe,expect,it} from "vitest";
import {safeCsv} from "@/lib/safe-csv";
describe("CSV export safety",()=>{
 const cell=(v:string|number)=>safeCsv([[v]]).slice(1);
 it("quotes formulas and control prefixes but preserves numeric negative values",()=>{
  for(const v of ["=1+1","+1","-1","@SUM(1)","   =1","\ttext","\rtext","\ntext","＝1","\u200b=1","\u0001=1"])expect(cell(v)).toBe('"'+ "'"+v+'"');
  expect(cell(-1)).toBe('"-1"');
  expect(cell(0)).toBe('"0"');
  expect(cell(NaN)).toBe('"UNKNOWN"');
  expect(cell(Infinity)).toBe('"UNKNOWN"');
 });
 it("escapes quote and separator content and keeps UTF-8 BOM",()=>{
  expect(cell('Šapice; "a"')).toBe('"Šapice; ""a"""');
  expect(safeCsv([["a","b"],[1,2]])).toBe('\uFEFF"a";"b"\r\n"1";"2"');
 });
});

describe("existing engineered CSV format",()=>{
 it("keeps comma separation and applies the same text protection",()=>{
  expect(safeCsv([["a","b"],[1,-2]],",")).toBe('\uFEFF"a","b"\r\n"1","-2"');
  expect(safeCsv([["=1",NaN]],",")).toBe("\uFEFF\"'=1\",\"UNKNOWN\"");
 });
});
