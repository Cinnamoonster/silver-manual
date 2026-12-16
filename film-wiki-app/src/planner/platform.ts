// Browser preview only. Reloading the page loses access to credentials.
const session = new Map<string, string>()
export const send = (url: string, init: RequestInit) => fetch(url, init)
export const load = async (ref: string) => session.get(ref) ?? null
export const put = async (ref: string, value: string) => {
  session.set(ref, value)
}
export const remove = async (ref: string) => {
  session.delete(ref)
}
