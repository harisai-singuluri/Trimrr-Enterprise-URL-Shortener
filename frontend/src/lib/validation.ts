export type ValidationErrors<K extends string> = Partial<Record<K, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CUSTOM_ALIAS_PATTERN = /^[a-zA-Z0-9_-]{3,50}$/;

export const MAX_CLICKS_LIMIT = 1_000_000;

export const RESERVED_ALIASES = new Set([
  "auth",
  "dashboard",
  "qr-studio",
  "features",
  "unlock",
  "link",
  "api",
  "r",
  "health",
  "uploads",
  "swagger-ui",
  "h2-console",
  "v3",
]);

export function isValidHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateLoginForm(values: {
  email: string;
  password: string;
}): ValidationErrors<"email" | "password"> {
  const errors: ValidationErrors<"email" | "password"> = {};
  const email = values.email.trim();
  if (!email) {
    errors.email = "Email is required";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Please provide a valid email address";
  }

  if (!values.password) {
    errors.password = "Password is required";
  } else if (values.password.length < 6) {
    errors.password = "Password must be at least 6 characters";
  }

  return errors;
}

export function validateSignupForm(values: {
  name: string;
  email: string;
  password: string;
}): ValidationErrors<"name" | "email" | "password"> {
  const errors: ValidationErrors<"name" | "email" | "password"> = {
    ...validateLoginForm(values),
  };

  if (values.name.trim().length < 2) {
    errors.name =
      values.name.trim().length === 0
        ? "Full name is required"
        : "Name must be at least 2 characters";
  }

  return errors;
}

export interface LinkFormValidationInput {
  title: string;
  destinationUrl: string;
  customUrl?: string;
  expiresAt?: string;
  initialExpiresAt?: string;
  password?: string;
  maxClicks?: string;
}

export type LinkValidationField =
  | "title"
  | "destinationUrl"
  | "customUrl"
  | "expiresAt"
  | "password"
  | "maxClicks";

export function validateLinkForm(
  values: LinkFormValidationInput
): ValidationErrors<LinkValidationField> {
  const errors: ValidationErrors<LinkValidationField> = {};

  if (!values.title.trim()) {
    errors.title = "Title is required";
  }

  const target = values.destinationUrl.trim();
  if (!target) {
    errors.destinationUrl = "Destination URL is required";
  } else if (!isValidHttpUrl(target)) {
    errors.destinationUrl =
      "Must be a valid URL starting with http:// or https://";
  }

  const alias = values.customUrl?.trim();
  if (alias) {
    if (!CUSTOM_ALIAS_PATTERN.test(alias)) {
      errors.customUrl =
        "Alias must be 3-50 characters using letters, numbers, hyphens, or underscores";
    } else if (RESERVED_ALIASES.has(alias.toLowerCase())) {
      errors.customUrl = "This alias is reserved by the platform";
    }
  }

  if (values.expiresAt && values.expiresAt !== values.initialExpiresAt) {
    const timestamp = new Date(values.expiresAt).getTime();
    if (Number.isNaN(timestamp) || timestamp <= Date.now()) {
      errors.expiresAt = "Expiration date must be in the future";
    }
  }

  if (values.password && values.password.length > 0 && values.password.length < 4) {
    errors.password = "Passcode must be at least 4 characters";
  }

  if (values.maxClicks !== undefined && values.maxClicks.trim() !== "") {
    const parsed = Number(values.maxClicks);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_CLICKS_LIMIT) {
      errors.maxClicks = `Click limit must be a whole number between 1 and ${MAX_CLICKS_LIMIT.toLocaleString()}`;
    }
  }

  return errors;
}
