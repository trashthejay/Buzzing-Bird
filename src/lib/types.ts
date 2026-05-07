import type { Timestamp } from "firebase/firestore";

export type FirestoreDate = Timestamp | Date | string | null;

export type UserRole = "pending" | "greenrain" | "mentor" | "admin" | "blocked";

export type ProfileRole = "greenrain" | "mentor";

export type ContactMethod =
  | "email"
  | "phone"
  | "linkedin"
  | "kakao"
  | "text"
  | "other";

export type Degree = "undergrad" | "masters" | "phd" | "working";

export type HelpTopic =
  | "resume_review"
  | "job_search"
  | "visa_questions"
  | "academia"
  | "career_direction"
  | "interview_prep";

export type VisaStatus = "us_citizen" | "pr" | "f1" | "opt" | "h1b" | "other";

export type ConnectionStatus = "requested" | "accepted" | "declined";

export interface UserRecord {
  email: string;
  displayName: string;
  photoURL?: string | null;
  phone?: string;
  role: UserRole;
  preferredContact: ContactMethod[];
  approvedAt?: FirestoreDate;
  approvedBy?: string;
  createdAt?: FirestoreDate;
  updatedAt?: FirestoreDate;
}

export interface GreenrainProfile {
  name: string;
  photo?: string | null;
  university: string;
  major: string;
  degree: Degree;
  yearsExperience?: number;
  careerInterests: string[];
  helpNeeded: HelpTopic[];
  bio: string;
  linkedinUrl?: string;
  resumeUrl?: string;
  portfolioUrl?: string;
  introLetterUrl?: string;
  visaStatus: VisaStatus;
  keywords: string[];
  isPublic: boolean;
  updatedAt?: FirestoreDate;
}

export interface MentorProfile {
  name: string;
  photo?: string | null;
  company: string;
  jobTitle: string;
  industry: string[];
  yearsExperience: number;
  expertise: string[];
  canHelp: HelpTopic[];
  bio: string;
  linkedinUrl?: string;
  isPublic: boolean;
  updatedAt?: FirestoreDate;
}

export interface Connection {
  greenrainId: string;
  mentorId: string;
  status: ConnectionStatus;
  initiatedBy: string;
  introMessage?: string;
  createdAt?: FirestoreDate;
  respondedAt?: FirestoreDate;
}

export type GreenrainProfileWithId = GreenrainProfile & {
  id: string;
  role: "greenrain";
};

export type MentorProfileWithId = MentorProfile & {
  id: string;
  role: "mentor";
};

export type ApprovedProfile = GreenrainProfileWithId | MentorProfileWithId;

export type ConnectionWithId = Connection & {
  id: string;
};
