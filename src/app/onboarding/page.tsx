"use client";

import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/firebase";
import { adminNotificationEmail, emailTemplateIds, sendBuzzingBirdEmail } from "@/lib/email";
import { createGreenrainProfile, createMentorProfile } from "@/lib/firestore";
import { helpTopicLabels } from "@/lib/labels";
import type { ContactMethod, Degree, HelpTopic, ProfileRole, VisaStatus } from "@/lib/types";

const helpTopics = Object.keys(helpTopicLabels) as HelpTopic[];

const contactOptions: ContactMethod[] = ["email", "phone", "linkedin", "kakao"];

function csvToList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function OnboardingPage() {
  const router = useRouter();
  const { firebaseUser, userRecord, loading, signInWithGoogle } = useAuth();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [requestedRole, setRequestedRole] = useState<ProfileRole>("greenrain");
  const [phone, setPhone] = useState(userRecord?.phone ?? "");
  const [preferredContact, setPreferredContact] = useState<ContactMethod[]>(["email"]);
  const [name, setName] = useState(userRecord?.displayName ?? "");
  const [bio, setBio] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [keywords, setKeywords] = useState("");
  const [selectedTopics, setSelectedTopics] = useState<HelpTopic[]>(["career_direction"]);

  const [university, setUniversity] = useState("");
  const [major, setMajor] = useState("");
  const [degree, setDegree] = useState<Degree>("undergrad");
  const [visaStatus, setVisaStatus] = useState<VisaStatus>("f1");
  const [careerInterests, setCareerInterests] = useState("");

  const [company, setCompany] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [industry, setIndustry] = useState("");
  const [expertise, setExpertise] = useState("");
  const [yearsExperience, setYearsExperience] = useState(5);

  const canContinue = useMemo(() => {
    if (step === 1) {
      return Boolean(requestedRole && name.trim());
    }

    if (step === 2 && requestedRole === "greenrain") {
      return Boolean(university.trim() && major.trim() && bio.trim());
    }

    if (step === 2 && requestedRole === "mentor") {
      return Boolean(company.trim() && jobTitle.trim() && bio.trim());
    }

    return true;
  }, [bio, company, jobTitle, major, name, requestedRole, step, university]);

  function toggleTopic(topic: HelpTopic) {
    setSelectedTopics((currentTopics) =>
      currentTopics.includes(topic)
        ? currentTopics.filter((currentTopic) => currentTopic !== topic)
        : [...currentTopics, topic]
    );
  }

  function toggleContact(method: ContactMethod) {
    setPreferredContact((currentMethods) =>
      currentMethods.includes(method)
        ? currentMethods.filter((currentMethod) => currentMethod !== method)
        : [...currentMethods, method]
    );
  }

  async function handleSubmit() {
    if (!firebaseUser) {
      setError("Please sign in before submitting onboarding.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await updateDoc(doc(db, "users", firebaseUser.uid), {
        displayName: name,
        phone,
        preferredContact,
        updatedAt: serverTimestamp()
      });

      if (requestedRole === "greenrain") {
        await createGreenrainProfile(firebaseUser.uid, {
          name,
          photo: userRecord?.photoURL ?? null,
          university,
          major,
          degree,
          yearsExperience: degree === "working" ? yearsExperience : undefined,
          careerInterests: csvToList(careerInterests),
          helpNeeded: selectedTopics,
          bio,
          linkedinUrl,
          visaStatus,
          keywords: csvToList(keywords),
          isPublic: false
        });
      } else {
        await createMentorProfile(firebaseUser.uid, {
          name,
          photo: userRecord?.photoURL ?? null,
          company,
          jobTitle,
          industry: csvToList(industry),
          yearsExperience,
          expertise: csvToList(expertise),
          canHelp: selectedTopics,
          bio,
          linkedinUrl,
          isPublic: false
        });
      }

      if (adminNotificationEmail && !adminNotificationEmail.includes("replace-me")) {
        await sendBuzzingBirdEmail(emailTemplateIds.signup, {
          to_email: adminNotificationEmail,
          user_name: name,
          user_email: firebaseUser.email ?? "",
          requested_role: requestedRole,
          dashboard_url: `${window.location.origin}/admin`
        });
      }

      router.push("/pending-approval");
    } catch (caughtError) {
      console.error(caughtError);
      setError("Your onboarding could not be saved yet. Check Firebase setup and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="page-shell text-stone-600">Checking your account...</div>;
  }

  if (!firebaseUser) {
    return (
      <div className="page-shell">
        <section className="max-w-xl rounded-lg border border-warm-line bg-white p-6 shadow-soft">
          <h1 className="section-title">Start onboarding</h1>
          <p className="mt-3 text-sm leading-6 text-stone-600">
            Sign in first, then Buzzing Bird will create a pending account for admin approval.
          </p>
          <button className="btn-primary mt-5" type="button" onClick={signInWithGoogle}>
            Sign in with Google
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="mb-6">
        <p className="category-tag mb-4 w-fit">Step {step} of 3</p>
        <h1 className="section-title">Create your Buzzing Bird profile</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
          Your profile stays private until a church admin approves it.
        </p>
      </div>

      <section className="rounded-lg border border-warm-line bg-white p-5 shadow-soft">
        <div className="mb-6 grid gap-2 sm:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              className={`rounded-md border px-3 py-2 text-sm font-semibold ${
                step === item ? "border-forest bg-forest-light text-forest" : "border-warm-line"
              }`}
              key={item}
            >
              {item === 1 ? "Basics" : item === 2 ? "Profile" : "Review"}
            </div>
          ))}
        </div>

        {step === 1 ? (
          <div className="grid gap-5 lg:grid-cols-2">
            <label>
              <span className="field-label">I am signing up as</span>
              <select
                className="field-input"
                value={requestedRole}
                onChange={(event) => setRequestedRole(event.target.value as ProfileRole)}
              >
                <option value="greenrain">Greenrain member seeking mentorship</option>
                <option value="mentor">Mentor offering career help</option>
              </select>
            </label>
            <label>
              <span className="field-label">Display name</span>
              <input className="field-input" value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label>
              <span className="field-label">Phone</span>
              <input className="field-input" value={phone} onChange={(event) => setPhone(event.target.value)} />
            </label>
            <label>
              <span className="field-label">LinkedIn URL</span>
              <input
                className="field-input"
                value={linkedinUrl}
                onChange={(event) => setLinkedinUrl(event.target.value)}
                placeholder="https://linkedin.com/in/..."
              />
            </label>
            <div className="lg:col-span-2">
              <span className="field-label">Preferred contact methods after connection</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {contactOptions.map((method) => (
                  <button
                    className={`chip ${preferredContact.includes(method) ? "border-forest bg-forest-light text-forest" : ""}`}
                    key={method}
                    type="button"
                    onClick={() => toggleContact(method)}
                  >
                    {method === "kakao" ? "KakaoTalk" : method}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {step === 2 && requestedRole === "greenrain" ? (
          <div className="grid gap-5 lg:grid-cols-2">
            <label>
              <span className="field-label">University</span>
              <input className="field-input" value={university} onChange={(event) => setUniversity(event.target.value)} />
            </label>
            <label>
              <span className="field-label">Major or field</span>
              <input className="field-input" value={major} onChange={(event) => setMajor(event.target.value)} />
            </label>
            <label>
              <span className="field-label">Degree / stage</span>
              <select className="field-input" value={degree} onChange={(event) => setDegree(event.target.value as Degree)}>
                <option value="undergrad">Undergraduate</option>
                <option value="masters">Masters</option>
                <option value="phd">PhD</option>
                <option value="working">Working</option>
              </select>
            </label>
            <label>
              <span className="field-label">Visa status</span>
              <select
                className="field-input"
                value={visaStatus}
                onChange={(event) => setVisaStatus(event.target.value as VisaStatus)}
              >
                <option value="us_citizen">US citizen</option>
                <option value="pr">Permanent resident</option>
                <option value="f1">F-1</option>
                <option value="opt">OPT</option>
                <option value="h1b">H-1B</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="lg:col-span-2">
              <span className="field-label">Career interests, separated by commas</span>
              <input
                className="field-input"
                value={careerInterests}
                onChange={(event) => setCareerInterests(event.target.value)}
                placeholder="Software engineering, healthcare, design"
              />
            </label>
          </div>
        ) : null}

        {step === 2 && requestedRole === "mentor" ? (
          <div className="grid gap-5 lg:grid-cols-2">
            <label>
              <span className="field-label">Company</span>
              <input className="field-input" value={company} onChange={(event) => setCompany(event.target.value)} />
            </label>
            <label>
              <span className="field-label">Job title</span>
              <input className="field-input" value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} />
            </label>
            <label>
              <span className="field-label">Years of experience</span>
              <input
                className="field-input"
                min={0}
                type="number"
                value={yearsExperience}
                onChange={(event) => setYearsExperience(Number(event.target.value))}
              />
            </label>
            <label>
              <span className="field-label">Industries, separated by commas</span>
              <input className="field-input" value={industry} onChange={(event) => setIndustry(event.target.value)} />
            </label>
            <label className="lg:col-span-2">
              <span className="field-label">Expertise, separated by commas</span>
              <input
                className="field-input"
                value={expertise}
                onChange={(event) => setExpertise(event.target.value)}
                placeholder="Product, finance, research, immigration-friendly hiring"
              />
            </label>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="mt-5 space-y-5">
            <div>
              <span className="field-label">
                {requestedRole === "mentor" ? "I can help with" : "I need help with"}
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {helpTopics.map((topic) => (
                  <button
                    className={`chip ${selectedTopics.includes(topic) ? "border-forest bg-forest-light text-forest" : ""}`}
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
              <textarea
                className="field-input min-h-32"
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                placeholder="Share the kind of help you are looking for or the kind of guidance you can offer."
              />
            </label>
            <label className="block">
              <span className="field-label">Search keywords, separated by commas</span>
              <input
                className="field-input"
                value={keywords}
                onChange={(event) => setKeywords(event.target.value)}
                placeholder="visa, first job, data science"
              />
            </label>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="rounded-lg border border-warm-line bg-stone-50 p-5">
            <h2 className="text-xl font-bold text-warm-ink">Review before submitting</h2>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-semibold text-stone-500">Role requested</dt>
                <dd className="text-warm-ink">{requestedRole === "mentor" ? "Mentor" : "Greenrain member"}</dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-500">Name</dt>
                <dd className="text-warm-ink">{name}</dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-500">Main title</dt>
                <dd className="text-warm-ink">
                  {requestedRole === "mentor" ? `${jobTitle} at ${company}` : `${major} at ${university}`}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-500">Topics</dt>
                <dd className="text-warm-ink">{selectedTopics.map((topic) => helpTopicLabels[topic]).join(", ")}</dd>
              </div>
            </dl>
            <p className="mt-4 text-sm leading-6 text-stone-600">
              After you submit, a church admin will review this and choose the approved role.
            </p>
          </div>
        ) : null}

        {error ? <div className="mt-5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}

        <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-warm-line pt-5">
          <button
            className="btn-secondary"
            type="button"
            disabled={step === 1 || submitting}
            onClick={() => setStep((currentStep) => Math.max(1, currentStep - 1))}
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          {step < 3 ? (
            <button
              className="btn-primary"
              type="button"
              disabled={!canContinue}
              onClick={() => setStep((currentStep) => currentStep + 1)}
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button className="btn-primary" type="button" disabled={submitting} onClick={handleSubmit}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Submit for approval
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
