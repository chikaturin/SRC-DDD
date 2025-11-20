export class LoginAdminInput {
  constructor(
    public readonly phoneNumber: string,
    public readonly password: string
  ) {}

  static fromRequest(request: { phoneNumber: string; password: string }) {
    return new LoginAdminInput(request.phoneNumber, request.password);
  }
}

export class LoginAdminResult {
  constructor(public readonly accessToken: string) {}
}
