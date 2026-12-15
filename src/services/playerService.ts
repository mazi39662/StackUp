import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db, isFirebaseConfigured } from '@/services/firebase'
import { getLocalDevPlayers, saveLocalDevPlayers } from '@/services/localStorageService'
import { DEFAULT_SKILL_RATING, type SavedPlayer } from '@/types'
import { generateId } from '@/utils/stats'

function toIso(val: unknown): string {
  if (!val) return new Date().toISOString()
  if (typeof val === 'string') return val
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString()
  }
  return new Date().toISOString()
}

export async function fetchSavedPlayers(userId: string): Promise<SavedPlayer[]> {
  if (!isFirebaseConfigured || !db) {
    return getLocalDevPlayers(userId).sort((a, b) => a.name.localeCompare(b.name))
  }

  const q = query(
    collection(db, 'players'),
    where('userId', '==', userId),
    orderBy('name', 'asc'),
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => {
    const data = d.data()
    return {
      id: d.id,
      userId: data.userId,
      name: data.name,
      skillRating: Number(data.skillRating ?? DEFAULT_SKILL_RATING),
      wins: Number(data.wins ?? 0),
      losses: Number(data.losses ?? 0),
      totalGames: Number(data.totalGames ?? 0),
      createdAt: toIso(data.createdAt),
    }
  })
}

export async function createSavedPlayer(
  userId: string,
  name: string,
  skillRating = DEFAULT_SKILL_RATING,
): Promise<SavedPlayer> {
  const cleanName = name.trim()
  const cleanRating = Number(Math.min(6.0, Math.max(1.0, skillRating)).toFixed(2))
  const now = new Date().toISOString()

  if (!isFirebaseConfigured || !db) {
    const existing = getLocalDevPlayers(userId)
    if (existing.some((p) => p.name.toLowerCase() === cleanName.toLowerCase())) {
      throw new Error(`"${cleanName}" is already in your saved players list.`)
    }
    const created: SavedPlayer = {
      id: generateId('pl'),
      userId,
      name: cleanName,
      skillRating: cleanRating,
      wins: 0,
      losses: 0,
      totalGames: 0,
      createdAt: now,
    }
    existing.push(created)
    saveLocalDevPlayers(userId, existing)
    return created
  }

  const id = generateId('pl')
  const ref = doc(db, 'players', id)
  await setDoc(ref, {
    userId,
    name: cleanName,
    skillRating: cleanRating,
    wins: 0,
    losses: 0,
    totalGames: 0,
    createdAt: serverTimestamp(),
  })

  return {
    id,
    userId,
    name: cleanName,
    skillRating: cleanRating,
    wins: 0,
    losses: 0,
    totalGames: 0,
    createdAt: now,
  }
}

export async function updateSavedPlayerName(
  userId: string,
  playerId: string,
  newName: string,
  skillRating?: number,
): Promise<void> {
  const cleanName = newName.trim()
  const cleanRating =
    skillRating !== undefined
      ? Number(Math.min(6.0, Math.max(1.0, skillRating)).toFixed(2))
      : undefined
  if (!isFirebaseConfigured || !db) {
    const existing = getLocalDevPlayers(userId)
    const target = existing.find((p) => p.id === playerId)
    if (!target) throw new Error('Saved player not found.')
    target.name = cleanName
    if (cleanRating !== undefined) {
      target.skillRating = cleanRating
    }
    saveLocalDevPlayers(userId, existing)
    return
  }

  const updates: { name: string; skillRating?: number } = { name: cleanName }
  if (cleanRating !== undefined) {
    updates.skillRating = cleanRating
  }
  await updateDoc(doc(db, 'players', playerId), updates)
}

export async function deleteSavedPlayer(userId: string, playerId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    const existing = getLocalDevPlayers(userId).filter((p) => p.id !== playerId)
    saveLocalDevPlayers(userId, existing)
    return
  }

  await deleteDoc(doc(db, 'players', playerId))
}

/**
 * Adjusts lifetime wins/losses/totalGames on a saved player profile.
 * Deltas may be positive (match completed) or negative (match undone/edited).
 */
export async function adjustSavedPlayerLifetimeStats(
  userId: string,
  savedPlayerId: string,
  deltaWins: number,
  deltaLosses: number,
  deltaTotalGames: number,
): Promise<void> {
  if (deltaWins === 0 && deltaLosses === 0 && deltaTotalGames === 0) return

  if (!isFirebaseConfigured || !db) {
    const existing = getLocalDevPlayers(userId)
    const target = existing.find((p) => p.id === savedPlayerId)
    if (!target) return
    target.wins = Math.max(0, target.wins + deltaWins)
    target.losses = Math.max(0, target.losses + deltaLosses)
    target.totalGames = Math.max(0, target.totalGames + deltaTotalGames)
    saveLocalDevPlayers(userId, existing)
    return
  }

  await updateDoc(doc(db, 'players', savedPlayerId), {
    wins: increment(deltaWins),
    losses: increment(deltaLosses),
    totalGames: increment(deltaTotalGames),
  })
}
