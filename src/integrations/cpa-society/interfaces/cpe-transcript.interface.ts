export interface CpeTranscript {
  'Delivery Method': string;
  'Program Type': string;
  Title: string;
  'Course Number': string;
  Description: string;
  'Start Date': string;
  'End Date': string;
  Country: string;
  City: string;
  State: string;
  Provider: string;
  'NASBA Provider ID': string;
  'Subject Area': string;
  'CPE Credit': number;
}

export interface CpeTranscriptFormatted {
  deliveryMethod: string;
  programType: string;
  title: string;
  courseNumber: string;
  description: string;
  startDate: string;
  endDate: string;
  country: string;
  city: string;
  state: string;
  provider: string;
  nasbaProviderId: string;
  subjectArea: string;
  cpeCredit: number;
}
