import {practicalModelSchema, type PracticalModel} from "@/lib/practical/domain";
import {compilePracticalModel, type CompiledPracticalModel} from "@/lib/practical/compiler";
import {deterministicFingerprint} from "@/lib/fingerprint";
import {materialLibrary} from "@/data/material-library";
import {auditCutParts} from "@/lib/practical/geometry-audit";

/** Bounded template variants only, never free-form or canonical models. */
export type VariantInput = {widthMm: number; depthMm: number; frontHeightMm: number; rearHeightMm: number; insulationMaterialId?: string; insulationThicknessMm?: number};
export type VariantResult = {ok: true; plan: CompiledPracticalModel; baseSlug: string} | {ok: false; errors: string[]};
export function eligibleTemplate(model: PracticalModel): boolean {
  const p = model.params;
  return p.family === "PANEL_BOX" && p.chambers === 1 && p.entrance.count === 1 && p.hasFloor &&
    !p.secondaryOpening && !model.emergencyOnly && model.structureType === "SLEEPING_SHELTER" &&
    model.designClass !== "REUSE" && !!p.insulation && !!p.lining && !!p.roofCoveringId;
}
export function variantBounds(base: number) {
  return {min: base, max: Math.floor(base*1.1)};
}
export function compileTemplateVariant(base: PracticalModel, input: VariantInput): VariantResult {
  if (!eligibleTemplate(base) || base.params.family !== "PANEL_BOX") return {ok:false,errors:["TEMPLATE_NOT_SUPPORTED"]};
  const p = base.params;
  for (const key of ["widthMm","depthMm","frontHeightMm","rearHeightMm"] as const) {
    const range = variantBounds(p.outer[key]);
    if (!Number.isInteger(input[key]) || input[key] < range.min || input[key] > range.max) return {ok:false,errors:["OUT_OF_TEMPLATE_RANGE:"+key]};
  }
  if (input.frontHeightMm <= input.rearHeightMm || (input.frontHeightMm-input.rearHeightMm)*p.outer.depthMm < (p.outer.frontHeightMm-p.outer.rearHeightMm)*input.depthMm) return {ok:false,errors:["ROOF_FALL_REDUCED"]};
  // Preserve shell, lining, floor, roof and openings. Only compatible rigid-foam options
  // with sourced conductivity, typical thickness and no reduction of layer resistance.
  const originalInsulation=p.insulation!;
  const id=input.insulationMaterialId??originalInsulation.materialId;
  const thickness=input.insulationThicknessMm??originalInsulation.thicknessMm;
  const oldMaterial=materialLibrary[originalInsulation.materialId],candidate=materialLibrary[id];
  const changed=id!==originalInsulation.materialId||thickness!==originalInsulation.thicknessMm;
  if(changed&&(!["eps","xps"].includes(id)||!["eps","xps"].includes(originalInsulation.materialId)||!candidate||!oldMaterial||candidate.thermal.status!=="KNOWN"||oldMaterial.thermal.status!=="KNOWN"||candidate.animalFacing==="NEVER"||!candidate.typicalThicknessesMm.includes(thickness)||thickness>100||thickness/candidate.thermal.lambdaPlanningWmK+1e-8<originalInsulation.thicknessMm/oldMaterial.thermal.lambdaPlanningWmK))return {ok:false,errors:["INSULATION_NOT_SUPPORTED"]};
  const outer={widthMm:input.widthMm,depthMm:input.depthMm,frontHeightMm:input.frontHeightMm,rearHeightMm:input.rearHeightMm};
  const insulation={materialId:id,thicknessMm:thickness};
  const identity = deterministicFingerprint({base:base.id,version:base.version,outer,insulation});
  const draft = practicalModelSchema.safeParse({...base,id:"variant-"+identity,slug:"variant-"+identity,validationState:"DATA_VALIDATED",sourceIds:[...new Set([...base.sourceIds,...(candidate?.sourceIds??[])])],params:{...p,outer,insulation}});
  if (!draft.success) return {ok:false,errors:["INVALID_SCHEMA"]};
  try {
    const plan = compilePracticalModel(draft.data);
    const errors = [...plan.invariantViolations,...auditCutParts(plan.cutParts).map((x)=>x.code+":"+x.partId)];
    // Inspect unsegmented geometry too: sheet segmentation replaces opening outlines with blanks.
    errors.push(...plan.geometryIssues.map((x)=>x.code+":"+x.partId));
    const reference = compilePracticalModel(base);
    const inside = plan.envelope.interior, original = reference.envelope.interior;
    if (!inside || !original || inside.widthMm < original.widthMm || inside.depthMm < original.depthMm || inside.heightMm-(input.frontHeightMm-input.rearHeightMm)/2 < original.heightMm-(p.outer.frontHeightMm-p.outer.rearHeightMm)/2) errors.push("CLEAR_SPACE_REDUCED");
    if (plan.cutParts.some((part)=>!Number.isFinite(part.widthMm) || !Number.isFinite(part.heightMm) || part.widthMm<=0 || part.heightMm<=0)) errors.push("INVALID_PART");
    if (errors.length) return {ok:false,errors};
    return {ok:true,plan,baseSlug:base.slug};
  } catch {return {ok:false,errors:["COMPILATION_FAILED"]};}
}
