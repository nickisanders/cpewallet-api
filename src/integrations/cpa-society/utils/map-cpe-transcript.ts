import {
  CpeTranscript,
  CpeTranscriptFormatted,
} from '../interfaces/cpe-transcript.interface';

export function mapCpeTranscriptToFormatted(
  raw: CpeTranscript,
): CpeTranscriptFormatted {
  return {
    deliveryMethod: raw['Delivery Method'] ?? '',
    programType: raw['Program Type'] ?? '',
    title: raw.Title ?? '',
    courseNumber: raw['Course Number'] ?? '',
    description: raw.Description ?? '',
    startDate: raw['Start Date'] ?? '',
    endDate: raw['End Date'] ?? '',
    country: raw.Country ?? '',
    city: raw.City ?? '',
    state: raw.State ?? '',
    provider: raw.Provider ?? '',
    nasbaProviderId: raw['NASBA Provider ID'] ?? '',
    subjectArea: raw['Subject Area'] ?? '',
    cpeCredit: raw['CPE Credit'] ?? 0,
  };
}

export function mapCpeTranscriptsToFormatted(
  rows: CpeTranscript[],
): CpeTranscriptFormatted[] {
  return rows.map(mapCpeTranscriptToFormatted);
}
