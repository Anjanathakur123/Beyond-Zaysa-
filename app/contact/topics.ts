export const TOPICS = [
  "लेख में सुधार",
  "नए लेख या कथा का सुझाव",
  "साथ काम करना",
  "कुछ और",
] as const;

export type Topic = (typeof TOPICS)[number];

export type ContactField = "name" | "email" | "topic" | "message";

export type ContactState = {
  status: "idle" | "invalid" | "error" | "sent";
  fieldErrors?: Partial<Record<ContactField, string>>;
  values?: Partial<Record<ContactField, string>>;
  message?: string;
};

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MAX_NAME = 100;
export const MAX_MESSAGE = 5000;
export const EMAIL_ERROR = "पूरा ईमेल पता लिखें, जैसे naam@example.com";
