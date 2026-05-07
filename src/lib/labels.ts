import type { ContactMethod, Degree, HelpTopic, VisaStatus } from "@/lib/types";

export const helpTopicLabels: Record<HelpTopic, string> = {
  resume_review: "Resume review",
  job_search: "Job search",
  visa_questions: "Visa questions",
  academia: "Academia",
  career_direction: "Career direction",
  interview_prep: "Interview prep"
};

export const degreeLabels: Record<Degree, string> = {
  undergrad: "Undergraduate",
  masters: "Masters",
  phd: "PhD",
  working: "Working"
};

export const visaStatusLabels: Record<VisaStatus, string> = {
  us_citizen: "US citizen",
  pr: "Permanent resident",
  f1: "F-1",
  opt: "OPT",
  h1b: "H-1B",
  other: "Other"
};

export const contactMethodLabels: Record<ContactMethod, string> = {
  email: "Email",
  phone: "Phone",
  linkedin: "LinkedIn",
  kakao: "KakaoTalk",
  text: "Text",
  other: "Other"
};

export function titleCase(value: string) {
  return value
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
