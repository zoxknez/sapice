/**
 * Moderated public build records. Add only after consent, review of the evidence and
 * verification that the fingerprint matches the submitted plan. Never infer a validation
 * state from a photo or publish private addresses, contact details or animal colony locations.
 */
export type BuildRecord = {
  id: string;
  modelSlug: string;
  planFingerprint: string;
  builtOn: string;
  publicEvidenceUrl: string;
  summarySr: string;
  summaryEn: string;
};
export const verifiedBuildRecords: readonly BuildRecord[] = [];
