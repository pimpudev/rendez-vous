export type ReservationConfirmation = {
  firstName: string;
  offer: string;
  frenchLevel: string;
  format?: string;
  offerDetails: string;
  registrationType: number;
  minimumPeople?: number;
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

export function buildReservationConfirmationEmail(reservation: ReservationConfirmation) {
  const minimum = reservation.minimumPeople ?? 4;
  const format = reservation.format ?? "Groupe";
  const messages = {
    1: {
      fr: "Nous vous contactons très vite pour confirmer vos disponibilités.",
      en: "We'll contact you very soon to confirm your availability.",
    },
    2: {
      fr: "Nous revenons vers vous très vite avec les prochaines étapes.",
      en: "We'll get back to you very soon with the next steps.",
    },
    3: {
      fr: `Votre groupe ouvre dès ${minimum} inscrits. Dès que ce nombre est atteint, nous revenons vers vous.`,
      en: `Your group opens with ${minimum} students. As soon as we reach that number, we'll get back to you.`,
    },
  } as const;
  const status = messages[reservation.registrationType as keyof typeof messages] ?? messages[1];
  return {
    subject: "Confirmation de votre réservation / Course reservation received",
    text: [
      `Bonjour ${reservation.firstName},`,
      `Nous avons bien reçu votre demande : ${reservation.offer} · ${reservation.frenchLevel} · ${format}.`,
      "",
      status.fr,
      "",
      `Hello ${reservation.firstName},`,
      `We've received your request: ${reservation.offer} · ${reservation.frenchLevel} · ${format}.`,
      "",
      status.en,
      "",
      "À bientôt,",
      "L'équipe Rendez-Vous",
      "",
      "See you soon,",
      "The Rendez-Vous team",
    ].join("\n"),
    html: `<div style="font-family:Arial,sans-serif;color:#16203F;line-height:1.6"><p>Bonjour ${escapeHtml(reservation.firstName)},</p><p>Nous avons bien reçu votre demande : ${escapeHtml(reservation.offer)} · ${escapeHtml(reservation.frenchLevel)} · ${escapeHtml(format)}.</p><p>${escapeHtml(status.fr)}</p><hr><p>Hello ${escapeHtml(reservation.firstName)},</p><p>We've received your request: ${escapeHtml(reservation.offer)} · ${escapeHtml(reservation.frenchLevel)} · ${escapeHtml(format)}.</p><p>${escapeHtml(status.en)}</p><p>À bientôt,<br>L'équipe Rendez-Vous</p><p>See you soon,<br>The Rendez-Vous team</p></div>`,
  };
}
