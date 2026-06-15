export interface ProfileSharing {
  isPublic: boolean;
  shareToken: string | null;
}

export interface PublicCertificate {
  title: string;
  organization: string | null;
  dateIssued: string;
  fieldOfStudy: string | null;
}

export interface PublicProfile {
  firstName: string | null;
  lastName: string | null;
  introduction: string | null;
  certificates: PublicCertificate[];
}
