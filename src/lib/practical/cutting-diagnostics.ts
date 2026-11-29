import type {CompiledPracticalModel} from "@/lib/practical/compiler";
import {auditCutParts} from "@/lib/practical/geometry-audit";
import {auditLayout} from "@/lib/layout-audit";
/** One conservative gate for the existing cutting-related UI and package exports. */
export function cuttingDiagnostics(plan:CompiledPracticalModel){
 const geometry=[...plan.geometryIssues,...auditCutParts(plan.cutParts)].map(i=>i.partId+":"+i.code);
 const layouts=plan.nesting.flatMap(g=>auditLayout(plan.cutParts.filter(p=>p.materialId===g.materialId&&p.thicknessMm===g.thicknessMm),g.sheets).map(i=>g.materialId+":"+g.thicknessMm+":"+i.code+":"+i.id));
 return [...new Set([...geometry,...plan.invariantViolations,...layouts])];
}
