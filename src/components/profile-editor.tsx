"use client";

import { Save, UploadCloud } from "lucide-react";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { useEffect, useMemo, useState } from "react";
import { storage } from "@/lib/firebase";
import { updateGreenrainProfile, updateMentorProfile } from "@/lib/firestore";
import { degreeLabels, helpTopicLabels, visaStatusLabels } from "@/lib/labels";
import type { Degree, GreenrainProfile, HelpTopic, MentorProfile, ProfileRole, VisaStatus } from "@/lib/types";

const helpTopics = Object.keys(helpTopicLabels) as HelpTopic[];
const degreeOptions = Object.keys(degreeLabels) as Degree[];
const visaOptions = Object.keys(visaStatusLabels) as VisaStatus[];

function csvToList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function listToCsv(values: string[]) {
  return values.join(", ");
}

function safeStorageName(name: string) {
  return name.replace(/[^a-z0-9._-]/gi, "-").toLowerCase();
}

interface ProfileEditorProps {
  uid: string;
  role: ProfileRole;
  profile: GreenrainProfile | MentorProfile;
  onSaved: () => Promise<void> | void;
}

export function ProfileEditor({ uid, role, profile, onSaved }: ProfileEditorProps) {
  const greenrainProfile = role === "greenrain" ? (profile as GreenrainProfile) : null;
  const mentorProfile = role === "mentor" ? (profile as MentorProfile) : null;

  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedinUrl ?? "");
  const [selectedTopics, setSelectedTopics] = useState<HelpTopic[]>(
    greenrainProfile?.helpNeeded ?? mentorProfile?.canHelp ?? []
  );

  const [university, setUniversity] = useState(greenrainProfile?.university ?? "");
  const [major, setMajor] = useState(greenrainProfile?.major ?? "");
  const [degree, setDegree] = useState<Degree>(greenrainProfile?.degree ?? "undergrad");
  const [visaStatus, setVisaStatus] = useState<VisaStatus>(greenrainProfile?.visaStatus ?? "f1");
  const [careerInterests, setCareerInterests] = useState(listToCsv(greenrainProfile?.careerInterests ?? []));
  const [keywords, setKeywords] = useState(listToCsv(greenrainProfile?.keywords ?? []));
  const [resumeUrl, setResumeUrl] = useState(greenrainProfile?.resumeUrl ?? "");
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  const [company, setCompany] = useState(mentorProfile?.company ?? "");
  const [jobTitle, setJobTitle] = useState(mentorProfile?.jobTitle ?? "");
  const [industry, setIndustry] = useState(listToCsv(mentorProfile?.industry ?? []));
  const [expertise, setExpertise] = useState(listToCsv(mentorProfile?.expertise ?? []));
  const [yearsExperience, setYearsExperience] = useState(mentorProfile?.yearsExperience ?? 0);

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const nextGreenrainProfile = role === "greenrain" ? (profile as GreenrainProfile) : null;
    const nextMentorProfile = role === "mentor" ? (profile as MentorProfile) : null;

    setName(profile.name);
    setBio(profile.bio);
    setLinkedinUrl(profile.linkedinUrl ?? "");
    setSelectedTopics(nextGreenrainProfile?.helpNeeded ?? nextMentorProfile?.canHelp ?? []);
    setUniversity(nextGreenrainProfile?.university ?? "");
    setMajor(nextGreenrainProfile?.major ?? "");
    setDegree(nextGreenrainProfile?.degree ?? "undergrad");
    setVisaStatus(nextGreenrainProfile?.visaStatus ?? "f1");
    setCareerInterests(listToCsv(nextGreenrainProfile?.careerInterests ?? []));
    setKeywords(listToCsv(nextGreenrainProfile?.keywords ?? []));
    setResumeUrl(nextGreenrainProfile?.resumeUrl ?? "");
    setResumeFile(null);
    setCompany(nextMentorProfile?.company ?? "");
    setJobTitle(nextMentorProfile?.jobTitle ?? "");
    setIndustry(listToCsv(nextMentorProfile?.industry ?? []));
    setExpertise(listToCsv(nextMentorProfile?.expertise ?? []));
    setYearsExperience(nextMentorProfile?.yearsExperience ?? 0);
  }, [profile, role]);

  const canSave = useMemo(() => {
    if (!name.trim() || !bio.trim()) {
      return false;
    }

    if (role === "greenrain") {
      return Boolean(university.trim() && major.trim());
    }

    return Boolean(company.trim() && jobTitle.trim());
  }, [bio, company, jobTitle, major, name, role, university]);

  function toggleTopic(topic: HelpTopic) {
    setSelectedTopics((currentTopics) =>
      currentTopics.includes(topic)
        ? currentTopics.filter((currentTopic) => currentTopic !== topic)
        : [...currentTopics, topic]
    );
  }

  async function uploadResumeIfNeeded() {
    if (!resumeFile) {
      return resumeUrl;
    }

    if (resumeFile.size > 10 * 1024 * 1024) {
      throw new Error("Resume must be smaller than 10 MB.");
    }

    const uploadRef = ref(storage, "users/" + uid + "/resume/" + Date.now() + "-" + safeStorageName(resumeFile.name));
    const snapshot = await uploadBytes(uploadRef, resumeFile, { contentType: resumeFile.type || "application/pdf" });
    return getDownloadURL(snapshot.ref);
  }

  async function saveProfile() {
    setSaving(true);
    setMessage("");
    setError("");

    try {
      if (role === "greenrain") {
        const nextResumeUrl = await uploadResumeIfNeeded();
        await updateGreenrainProfile(uid, {
          name: name.trim(),
          university: university.trim(),
          major: major.trim(),
          degree,
          careerInterests: csvToList(careerInterests),
          helpNeeded: selectedTopics,
          bio: bio.trim(),
          linkedinUrl: linkedinUrl.trim(),
          visaStatus,
          keywords: csvToList(keywords),
          resumeUrl: nextResumeUrl
        });
        setResumeUrl(nextResumeUrl ?? "");
        setResumeFile(null);
      } else {
        await updateMentorProfile(uid, {
          name: name.trim(),
          company: company.trim(),
          jobTitle: jobTitle.trim(),
          industry: csvToList(industry),
          yearsExperience,
          expertise: csvToList(expertise),
          canHelp: selectedTopics,
          bio: bio.trim(),
          linkedinUrl: linkedinUrl.trim()
        });
      }

      await onSaved();
      setMessage("Profile saved.");
    } catch (caughtError) {
      console.error(caughtError);
      setError(caughtError instanceof Error ? caughtError.message : "Profile could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-lg border border-warm-line bg-white p-5 shadow-soft">
      <h2 className="text-lg font-bold text-warm-ink">Edit profile</h2>
      <div className="mt-4 space-y-4">
        <label className="block">
          <span className="field-label">Name</span>
          <input className="field-input" value={name} onChange={(event) => setName(event.target.value)} />
        </label>

        {role === "greenrain" ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <label className="block">
                <span className="field-label">University</span>
                <input className="field-input" value={university} onChange={(event) => setUniversity(event.target.value)} />
              </label>
              <label className="block">
                <span className="field-label">Major or field</span>
                <input className="field-input" value={major} onChange={(event) => setMajor(event.target.value)} />
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <label className="block">
                <span className="field-label">Degree / stage</span>
                <select className="field-input" value={degree} onChange={(event) => setDegree(event.target.value as Degree)}>
                  {degreeOptions.map((option) => (
                    <option key={option} value={option}>{degreeLabels[option]}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="field-label">Visa status</span>
                <select className="field-input" value={visaStatus} onChange={(event) => setVisaStatus(event.target.value as VisaStatus)}>
                  {visaOptions.map((option) => (
                    <option key={option} value={option}>{visaStatusLabels[option]}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block">
              <span className="field-label">Career interests, separated by commas</span>
              <input className="field-input" value={careerInterests} onChange={(event) => setCareerInterests(event.target.value)} />
            </label>
            <label className="block">
              <span className="field-label">Search keywords, separated by commas</span>
              <input className="field-input" value={keywords} onChange={(event) => setKeywords(event.target.value)} />
            </label>
            <label className="block">
              <span className="field-label">Resume</span>
              <input
                className="field-input"
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(event) => setResumeFile(event.target.files?.[0] ?? null)}
              />
              {resumeUrl ? (
                <a className="mt-2 inline-flex text-sm font-semibold text-forest hover:text-forest-dark" href={resumeUrl} target="_blank" rel="noreferrer">
                  View current resume
                </a>
              ) : null}
            </label>
          </>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <label className="block">
                <span className="field-label">Company</span>
                <input className="field-input" value={company} onChange={(event) => setCompany(event.target.value)} />
              </label>
              <label className="block">
                <span className="field-label">Job title</span>
                <input className="field-input" value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} />
              </label>
            </div>
            <label className="block">
              <span className="field-label">Years of experience</span>
              <input
                className="field-input"
                min={0}
                type="number"
                value={yearsExperience}
                onChange={(event) => setYearsExperience(Number(event.target.value))}
              />
            </label>
            <label className="block">
              <span className="field-label">Industries, separated by commas</span>
              <input className="field-input" value={industry} onChange={(event) => setIndustry(event.target.value)} />
            </label>
            <label className="block">
              <span className="field-label">Expertise, separated by commas</span>
              <input className="field-input" value={expertise} onChange={(event) => setExpertise(event.target.value)} />
            </label>
          </>
        )}

        <div>
          <span className="field-label">{role === "mentor" ? "I can help with" : "I need help with"}</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {helpTopics.map((topic) => (
              <button
                className={"chip " + (selectedTopics.includes(topic) ? "border-forest bg-forest-light text-forest" : "")}
                key={topic}
                type="button"
                onClick={() => toggleTopic(topic)}
              >
                {helpTopicLabels[topic]}
              </button>
            ))}
          </div>
        </div>

        <label className="block">
          <span className="field-label">Short bio</span>
          <textarea className="field-input min-h-28" value={bio} onChange={(event) => setBio(event.target.value)} />
        </label>
        <label className="block">
          <span className="field-label">LinkedIn URL</span>
          <input className="field-input" value={linkedinUrl} onChange={(event) => setLinkedinUrl(event.target.value)} />
        </label>

        {message ? <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">{message}</div> : null}
        {error ? <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}

        <button className="btn-primary w-full justify-center" type="button" disabled={!canSave || saving} onClick={saveProfile}>
          {saving ? <UploadCloud className="h-4 w-4 animate-pulse" /> : <Save className="h-4 w-4" />}
          Save profile
        </button>
      </div>
    </section>
  );
}
