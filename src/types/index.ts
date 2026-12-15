export type StackType = 'winners' | 'losers' | 'waiting'

export type PlayerStatus = 'Waiting' | 'Playing' | 'Winners' | 'Losers' | 'Inactive'

export type SessionStatus = 'draft' | 'active' | 'paused' | 'ended'

export type MatchStatus = 'in_progress' | 'completed' | 'cancelled'

export type MatchWinner = 'team_a' | 'team_b' | 'mixed' | null

export type PlayerMatchOutcome = 'win' | 'loss'

export type MatchmakingStrategy =
  | 'standard-stack'
  | 'random-pairing'
  | 'winners-stay'
  | 'skill-based'
  | 'winners-priority'
  | 'fifo'

export interface MatchmakingModeInfo {
  value: MatchmakingStrategy
  label: string
  shortLabel: string
  description: string
}

export const MATCHMAKING_MODES: MatchmakingModeInfo[] = [
  {
    value: 'standard-stack',
    label: 'Winners & Losers Queue',
    shortLabel: 'Winners & Losers',
    description: 'Winners play winners and losers play losers in balanced stacks.',
  },
  {
    value: 'random-pairing',
    label: 'Random Pairing',
    shortLabel: 'Random Pairing',
    description: 'Randomly shuffles eligible players and avoids repeat partners.',
  },
  {
    value: 'winners-stay',
    label: 'Winners Stay / Losers Rotate',
    shortLabel: 'Winners Stay',
    description: 'Winning pair stays together; losing pair rotates out for the next 2 challengers.',
  },
  {
    value: 'skill-based',
    label: 'Skill-Based Matchmaking',
    shortLabel: 'Skill-Based',
    description: 'Tracks player skill ratings and finds the closest team strength matchup.',
  },
  {
    value: 'winners-priority',
    label: 'Winners Priority',
    shortLabel: 'Winners Priority',
    description: 'Winners stack gets the next open court first.',
  },
  {
    value: 'fifo',
    label: 'Strict First-In, First-Out (FIFO)',
    shortLabel: 'Strict FIFO',
    description: 'Earliest waiting players are always selected next.',
  },
]

export function getMatchmakingModeInfo(strategy: MatchmakingStrategy): MatchmakingModeInfo {
  return (
    MATCHMAKING_MODES.find((m) => m.value === strategy) ??
    MATCHMAKING_MODES[0]
  )
}

export const DEFAULT_SKILL_RATING = 3.0

export interface StackingRules {
  keepWinnersTogether: boolean
  keepLosersTogether: boolean
  allowMixedResults: boolean
  strategy: MatchmakingStrategy
  autoFillAfterResult: boolean
}

export const DEFAULT_STACKING_RULES: StackingRules = {
  keepWinnersTogether: true,
  keepLosersTogether: false,
  allowMixedResults: true,
  strategy: 'standard-stack',
  autoFillAfterResult: false,
}

export interface UserProfile {
  uid: string
  username: string
  email: string
  isGuest: boolean
  createdAt: string
}

/**
 * Saved player profile belonging to a registered user (players/{playerId})
 */
export interface SavedPlayer {
  id: string
  userId: string
  name: string
  skillRating?: number
  wins: number
  losses: number
  totalGames: number
  createdAt: string
}

/**
 * Player participating in a specific stacking session (sessions/{sessionId}/players/{playerId})
 */
export interface SessionPlayer {
  id: string
  savedPlayerId?: string | null
  name: string
  skillRating?: number
  isGuestPlayer: boolean
  wins: number
  losses: number
  totalGames: number
  currentStack: StackType
  currentStatus: PlayerStatus
  queuePosition: number
  partnerGroupId?: string | null
  lockedPartnerId?: string | null
  createdAt: string
}

export interface PlayerStateSnapshot {
  playerId: string
  wins: number
  losses: number
  totalGames: number
  skillRating?: number
  currentStack: StackType
  currentStatus: PlayerStatus
  queuePosition: number
  partnerGroupId?: string | null
}

/**
 * Match record (sessions/{sessionId}/matches/{matchId})
 */
export interface MatchRecord {
  id: string
  sessionId: string
  courtNumber: number
  roundNumber: number
  teamAPlayerIds: [string, string]
  teamBPlayerIds: [string, string]
  winner: MatchWinner
  playerOutcomes?: Record<string, PlayerMatchOutcome>
  status: MatchStatus
  createdAt: string
  completedAt: string | null
  /** Saved prior state of the 4 players so undo is safe and exact */
  previousPlayerStates?: PlayerStateSnapshot[]
}

/**
 * Individual match result record (sessions/{sessionId}/matchResults/{resultId})
 */
export interface MatchResultRecord {
  id: string
  matchId: string
  sessionId: string
  playerId: string
  playerName?: string
  result: PlayerMatchOutcome
  createdAt: string
}

/**
 * Stacking session (sessions/{sessionId})
 */
export interface StackingSession {
  id: string
  organizerId: string
  sessionName: string
  numberOfCourts: number
  status: SessionStatus
  currentRound: number
  rules: StackingRules
  isGuestSession?: boolean
  createdAt: string
  endedAt: string | null
}

/**
 * Full hydrated session state used by stores and persistence
 */
export interface SessionBundle {
  session: StackingSession
  players: SessionPlayer[]
  matches: MatchRecord[]
  matchResults: MatchResultRecord[]
}

export type MatchOutcomeInput =
  | { type: 'team_a' }
  | { type: 'team_b' }
  | { type: 'mixed'; outcomes: Record<string, PlayerMatchOutcome> }

export interface LeaderboardEntry {
  id: string
  name: string
  wins: number
  losses: number
  totalGames: number
  winPercentage: number
}

export interface DragPayload {
  playerId: string
  sourceType: 'stack' | 'court'
  sourceStack?: StackType
  sourceMatchId?: string
  sourceTeam?: 'A' | 'B'
  sourceSlot?: 0 | 1
}
