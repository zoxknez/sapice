import type {CatalogEntry} from "@/lib/catalog/entries";
/** Explicit client-facing projection for catalog cards, filters and comparison.
 * Costs, source lists and other compiler-only fields remain on the server.
 */
export function catalogDisplayEntry(entry:CatalogEntry){
 const {id,slug,nameSr,nameEn,descriptionSr,descriptionEn,animal,animalSizeClass,capacity,designClass,structureType,seasons,emergencyOnly,difficulty,tools,buildTimeMinutes,heated,insulation,coverage,validationState,footprint,thermalStatus,usesReusedMaterial,sketch}=entry;
 return {id,slug,nameSr,nameEn,descriptionSr,descriptionEn,animal,animalSizeClass,capacity,designClass,structureType,seasons,emergencyOnly,difficulty,tools,buildTimeMinutes,heated,insulation,coverage,validationState,footprint,thermalStatus,usesReusedMaterial,sketch};
}
export type CatalogDisplayEntry=ReturnType<typeof catalogDisplayEntry>;
