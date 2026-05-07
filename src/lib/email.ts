import emailjs from "@emailjs/browser";

const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY ?? "";
const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID ?? "";

export const emailTemplateIds = {
  approval: process.env.NEXT_PUBLIC_EMAILJS_APPROVAL_TEMPLATE_ID ?? "",
  rejection: process.env.NEXT_PUBLIC_EMAILJS_REJECTION_TEMPLATE_ID ?? "",
  connection: process.env.NEXT_PUBLIC_EMAILJS_CONNECTION_TEMPLATE_ID ?? "",
  signup: process.env.NEXT_PUBLIC_EMAILJS_SIGNUP_TEMPLATE_ID ?? ""
};

export const adminNotificationEmail = process.env.NEXT_PUBLIC_ADMIN_NOTIFICATION_EMAIL ?? "";

export function isEmailConfigured() {
  return Boolean(publicKey && serviceId && !publicKey.includes("replace-me"));
}

function isRealTemplate(templateId: string) {
  return Boolean(templateId && !templateId.includes("replace-me"));
}

export async function sendBuzzingBirdEmail(
  templateId: string,
  templateParams: Record<string, string>
) {
  if (!isEmailConfigured() || !isRealTemplate(templateId)) {
    // This keeps local development from failing before EmailJS is set up.
    console.info("EmailJS is not configured yet. Skipping email send.", templateParams);
    return;
  }

  return emailjs.send(serviceId, templateId, templateParams, { publicKey });
}
