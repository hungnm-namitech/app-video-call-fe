const BASE_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface JoinInfo {
  roomName: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  meeting: Record<string, any>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  attendee: Record<string, any>
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? `Request failed: ${res.status}`)
  }
  return res.json() as Promise<T>
}

export const createRoom = (roomName: string, userId: string): Promise<JoinInfo> =>
  post<JoinInfo>('/rooms/create', { roomName, userId })

export const joinRoom = (roomName: string, userId: string): Promise<JoinInfo> =>
  post<JoinInfo>('/rooms/join', { roomName, userId })
