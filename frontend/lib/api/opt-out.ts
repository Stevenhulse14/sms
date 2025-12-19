import { api } from "../api-client"

export const optOutApi = {
  optOut: (phone: string) =>
    api.post<{ message: string; phone: string; optedOutCount: number }>(
      "/opt-out",
      { phone }
    ),
  optIn: (phone: string) =>
    api.post<{ message: string; phone: string; optedInCount: number }>(
      "/opt-out/in",
      { phone }
    ),
}

