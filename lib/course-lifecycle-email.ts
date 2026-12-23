export type CourseLifecycleEvent = "payment_requested" | "group_payment_open" | "payment_received" | "group_started";

export type CourseLifecycleEmailDetails = {
  firstName: string;
  offer: string;
  frenchLevel?: string;
  format?: string;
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
  const level = details.frenchLevel?.trim() || "";
  const format = details.format?.trim() || "Groupe";
  const messages: Record<CourseLifecycleEvent, { subject: string; fr: string; en: string }> = {
    payment_requested: {
      subject: "Votre demande est acceptée / Your request has been accepted",
      fr: `Bonne nouvelle : votre demande pour ${details.offer}${level ? ` (${level}, ${format})` : ""} est acceptée ! Pour finaliser votre inscription, il ne reste que le paiement. Vous recevrez très vite les modalités de paiement.`,
      en: `Good news: your request for ${details.offer}${level ? ` (${level}, ${format})` : ""} has been accepted! To complete your enrolment, all that's left is the payment. You'll receive the payment details very soon.`,
    },
    group_payment_open: {
      subject: "Le groupe est validé / The group is confirmed",
      fr: `Bonne nouvelle : votre groupe ${details.offer}${level ? ` ${level}` : ""} est validé ! Vous pouvez maintenant régler votre inscription. Vous recevrez très vite les modalités de paiement.`,
      en: `Good news: your ${details.offer}${level ? ` ${level}` : ""} group is confirmed! You can now pay for your enrolment. You'll receive the payment details very soon.`,
    },
    payment_received: {
      subject: "Paiement confirmé / Payment received",
      fr: `Nous avons bien reçu votre paiement, merci ! Votre place dans le groupe ${details.offer}${level ? ` ${level}` : ""} est réservée.`,
      en: `We've received your payment, thank you! Your place in the ${details.offer}${level ? ` ${level}` : ""} group is reserved.`,
    },
    group_started: {
      subject: "Le groupe est confirmé / The group is confirmed to start",
      fr: `C'est confirmé : votre groupe ${details.offer}${level ? ` ${level}` : ""} va commencer ! Votre professeur vous enverra très vite tous les détails pratiques.`,
      en: `It's confirmed: your ${details.offer}${level ? ` ${level}` : ""} group is about to start! Your teacher will send you all the practical details very soon.`,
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
      "",
      `Hello ${details.firstName},`,
      message.en,
      "",
      "À bientôt,",
      "L'équipe Rendez-Vous",
      "",
      "See you soon,",
      "The Rendez-Vous team",
    ].join("\n"),
    html: `<div style="font-family:Arial,sans-serif;color:#16203F;line-height:1.6"><p>Bonjour ${escapeHtml(details.firstName)},</p><p>${escapeHtml(message.fr)}</p><hr><p>Hello ${escapeHtml(details.firstName)},</p><p>${escapeHtml(message.en)}</p><p>À bientôt,<br>L'équipe Rendez-Vous</p><p>See you soon,<br>The Rendez-Vous team</p></div>`,
  };
}
