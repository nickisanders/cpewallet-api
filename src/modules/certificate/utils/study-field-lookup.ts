/** Normalize for comparing society "Subject Area" to `study_field.name`. */
export function normalizeStudyFieldName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\s*&\s*/g, ' and ')
    .replace(/\s*\/\s*/g, ' and ');
}

export function buildStudyFieldIdByNormalizedName(
  fields: { id: number; name: string }[],
): Map<string, number> {
  const map = new Map<string, number>();
  for (const field of fields) {
    const normalizedFieldName = normalizeStudyFieldName(field.name);
    if (!map.has(normalizedFieldName)) {
      map.set(normalizedFieldName, field.id);
    }
  }
  return map;
}

export function resolveStudyFieldIdFromSubjectArea(
  subjectArea: string | null | undefined,
  studyIdByName: Map<string, number>,
): number | null {
  if (!subjectArea?.trim()) {
    return null;
  }
  return studyIdByName.get(normalizeStudyFieldName(subjectArea)) ?? null;
}
