import {describe,expect,it} from "vitest";
import {catalogEntries} from "@/lib/catalog/entries";
import {catalogDisplayEntry} from "@/lib/catalog/display-entry";
describe("catalog display payload",()=>{
 it("preserves catalog display fields for every existing model and excludes unused compiler fields",()=>{
  const entries=catalogEntries();
  expect(entries.length).toBeGreaterThan(0);
  for(const entry of entries){
   const result=catalogDisplayEntry(entry);
   expect(result).toEqual({id:entry.id,slug:entry.slug,nameSr:entry.nameSr,nameEn:entry.nameEn,descriptionSr:entry.descriptionSr,descriptionEn:entry.descriptionEn,animal:entry.animal,animalSizeClass:entry.animalSizeClass,capacity:entry.capacity,designClass:entry.designClass,structureType:entry.structureType,seasons:entry.seasons,emergencyOnly:entry.emergencyOnly,difficulty:entry.difficulty,tools:entry.tools,buildTimeMinutes:entry.buildTimeMinutes,heated:entry.heated,insulation:entry.insulation,coverage:entry.coverage,validationState:entry.validationState,footprint:entry.footprint,thermalStatus:entry.thermalStatus,usesReusedMaterial:entry.usesReusedMaterial,sketch:entry.sketch});
   expect(result).not.toHaveProperty("requiredMaterials");
   expect(result).not.toHaveProperty("sourceIds");
  }
  expect(JSON.stringify(entries.map(catalogDisplayEntry)).length).toBeLessThan(JSON.stringify(entries).length);
 });
});
