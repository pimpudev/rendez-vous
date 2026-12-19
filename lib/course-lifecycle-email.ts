export type CourseLifecycleEvent = "payment_requested" | "group_payment_open" | "payment_received" | "group_started";

export type CourseLifecycleEmailDetails = {
  firstName: string;
  offer: string;
  groupName?: string;
  schedule?: string;
  startsOn?: string;
  endsOn?: string;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  })[character]!);
}

export function buildCourseLifecycleEmail(event: CourseLifecycleEvent, details: CourseLifecycleEmailDetails) {
  const messages: Record<CourseLifecycleEvent, { subject: string; fr: string; en: string }> = {
    payment_requested: {
      subject: "Votre demande est acceptée / Your request has been accepted",
      fr: "Votre demande est acceptée. Le règlement est maintenant attendu. L’enseignante vous communiquera les modalités de paiement.",
      en: "Your request has been accepted. Payment is now pending. Your teacher will send you the payment instructions.",
    },
    group_payment_open: {
      subject: "Le groupe est validé / The group is confirmed",
      fr: "Le groupe est validé et la période de règlement est ouverte. L’enseignante vous communiquera les modalités de paiement.",
      en: "The group is confirmed and the payment period is open. Your teacher will send you the payment instructions.",
    },
    payment_received: {
      subject: "Paiement confirmé / Payment received",
      fr: "Votre paiement a été confirmé. Merci, votre place dans le groupe est réservée.",
      en: "Your payment has been confirmed. Thank you; your place in the group is reserved.",
    },
    group_started: {
      subject: "Le groupe est confirmé / The group is confirmed to start",
      fr: "Le groupe est finalisé et va démarrer. Vous recevrez toute précision complémentaire de votre enseignante.",
      en: "The group is finalized and will start. Your teacher will send any additional information.",
    },
  };
  const message = messages[event];
  const groupDetails = [
    details.groupName ? `Groupe : ${details.groupName}` : "",
    details.schedule ? `Horaire : ${details.schedule}` : "",
    details.startsOn && details.endsOn ? `Période : ${details.startsOn} – ${details.endsOn}` : "",
  ].filter(Boolean);
  const lines = [`Cours : ${details.offer}`, ...groupDetails];
  const escapedLines = lines.map(escapeHtml);

  return {
    subject: message.subject,
    text: [
      `Bonjour ${details.firstName},`,
      "",
      message.fr,
      ...lines,
      "",
      "Hello,",
      message.en,
      `Course: ${details.offer}`,
      ...groupDetails,
      "",
      "Rendez-Vous",
    ].join("\n"),
    html: `<div style="font-family:Arial,sans-serif;color:#16203F;line-height:1.6"><p>Bonjour ${escapeHtml(details.firstName)},</p><p>${escapeHtml(message.fr)}</p><ul>${escapedLines.map((line) => `<li>${line}</li>`).join("")}</ul><hr><p>Hello,</p><p>${escapeHtml(message.en)}</p><ul><li>Course: ${escapeHtml(details.offer)}</li>${escapedLines.slice(1).map((line) => `<li>${line}</li>`).join("")}</ul><p>Rendez-Vous</p></div>`,
  };
}
