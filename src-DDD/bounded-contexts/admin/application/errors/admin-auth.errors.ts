export class ApplicationError extends Error {
  constructor(message: string, public readonly statusCode: number) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class AdminNotFoundError extends ApplicationError {
  constructor() {
    super("Admin not found", 404);
  }
}

export class InvalidCredentialsError extends ApplicationError {
  constructor() {
    super("Password is incorrect", 401);
  }
}

export class AdminPhoneAlreadyExistsError extends ApplicationError {
  constructor() {
    super("Phone number already exists", 409);
  }
}
