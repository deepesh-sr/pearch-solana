type Listener = (cardId: string) => void

let pending: string | null = null
const listeners = new Set<Listener>()

/** Called from the notification response. Stores the card until a screen can show it. */
export function openPendingCard(cardId: string) {
  pending = cardId
  listeners.forEach((listener) => listener(cardId))
}

export function subscribePendingCard(listener: Listener): () => void {
  listeners.add(listener)
  if (pending) {
    listener(pending)
    pending = null
  }
  return () => {
    listeners.delete(listener)
  }
}
