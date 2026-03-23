export default function decodeToken(token: string) {
  try {
    return JSON.parse(atob(token.split(".")[1]));
  } catch {
    return JSON.parse(atob(token));
  }
}
