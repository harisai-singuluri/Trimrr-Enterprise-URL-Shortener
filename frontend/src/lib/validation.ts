export type ValidationErrors<K extends string> = Partial<Record<K, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  expiresAt?: string;
  initialExpiresAt?: string;
  password?: string;
  maxClicks?: string;
}

export function validateLinkForm(
  values: LinkFormValidationInput
): ValidationErrors<"title" | "destinationUrl" | "expiresAt" | "password" | "maxClicks"> {
  const errors: ValidationErrors<
    "title" | "destinationUrl" | "expiresAt" | "password" | "maxClicks"
  > = {};

  if (!values.title.trim()) {
    errors.title = "Title is required";
  }

  const target = values.destinationUrl.trim();
  if (!target) {
    errors.destinationUrl = "Destination URL is required";
  } else if (!isValidHttpUrl(target)) {
    errors.destinationUrl = "Must be a valid URL starting with http:// or https://";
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
    if (!Number.isInteger(parsed) || parsed < 1) {
      errors.maxClicks = "Click limit must be a whole number of at least 1";
    }
  }

  return errors;
}
