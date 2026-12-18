export type ReservationConfirmation = {
  firstName: string;
  offer: string;
  frenchLevel: string;
  offerDetails: string;
  registrationType: number;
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
  const messages = {
    1: {
      fr: "Votre demande de réservation individuelle a bien été prise en compte. Notre équipe vous contactera pour confirmer les disponibilités.",
      en: "Your individual course request has been received. Our team will contact you to confirm availability.",
    },
    2: {
      fr: "Votre demande pour rejoindre un groupe a bien été prise en compte. Notre équipe vous confirmera les prochaines étapes.",
      en: "Your request to join a group has been received. Our team will confirm the next steps with you.",
    },
    3: {
      fr: "Votre demande de création de groupe a bien été prise en compte. Nous vous recontacterons lorsque le minimum d’inscriptions pour votre niveau sera atteint.",
      en: "Your request to create a group has been received. We will contact you when the minimum number of sign-ups for your level is reached.",
    },
  } as const;
  const status = messages[reservation.registrationType as keyof typeof messages] ?? messages[1];
  const details = [
    `Cours : ${reservation.offer}`,
    `Niveau : ${reservation.frenchLevel}`,
    `Détails : ${reservation.offerDetails}`,
  ];
  const escapedDetails = details.map(escapeHtml);

  return {
    subject: "Confirmation de votre réservation / Course reservation received",
    text: [
      `Bonjour ${reservation.firstName},`,
      "",
      status.fr,
      ...details,
      "",
      "Hello,",
      status.en,
      `Course: ${reservation.offer}`,
      `Level: ${reservation.frenchLevel}`,
      `Details: ${reservation.offerDetails}`,
      "",
      "Rendez-Vous",
    ].join("\n"),
    html: `<div style="font-family:Arial,sans-serif;color:#16203F;line-height:1.6"><p>Bonjour ${escapeHtml(reservation.firstName)},</p><p>${escapeHtml(status.fr)}</p><ul><li>${escapedDetails[0]}</li><li>${escapedDetails[1]}</li><li>${escapedDetails[2]}</li></ul><hr><p>Hello,</p><p>${escapeHtml(status.en)}</p><ul><li>Course: ${escapeHtml(reservation.offer)}</li><li>Level: ${escapeHtml(reservation.frenchLevel)}</li><li>Details: ${escapeHtml(reservation.offerDetails)}</li></ul><p>Rendez-Vous</p></div>`,
  };
}
