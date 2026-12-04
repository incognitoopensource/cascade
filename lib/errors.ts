export class AppError extends Error {
  readonly code: string;
  readonly field?: string;

  constructor(code: string, message: string, field?: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.field = field;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, field?: string) {
    super("invalid_input", message, field);
  }
}

export class AuthError extends AppError {
  constructor(message = "Invalid email or password.") {
    super("invalid_credentials", message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have access to this workspace action.") {
    super("forbidden", message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Not found.") {
    super("not_found", message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, field?: string) {
    super("conflict", message, field);
  }
}
