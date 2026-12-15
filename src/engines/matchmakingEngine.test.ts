import { describe, expect, it } from 'vitest'
import {
  addPlayerToSession,
  assignNextMatchToCourt,
  autoFillOpenCourts,
  calculateTeamStrength,
  cancelActiveMatch,
  editMatchResult,
  getAvailablePlayers,
  getMatchSkillDiff,
  getPlayerSkillRating,
  getPlayersInStack,
  lockPartners,
  movePlayerToStack,
  nudgePlayerInStack,
  recordMatchResult,
  resetSessionMatchmaking,
  rotateMatchPartners,
  selectNextFourPlayers,
  setPlayerInactive,
  switchTwoPlayers,
  undoLastMatchResult,
  unlockPartner,
  type MatchmakingState,
} from './matchmakingEngine'
import { DEFAULT_STACKING_RULES } from '@/types'

function createBaseState(playerCount = 8, numberOfCourts = 2): MatchmakingState {
  let state: MatchmakingState = {
    sessionId: 'session_test',
    numberOfCourts,
    currentRound: 1,
    rules: { ...DEFAULT_STACKING_RULES },
    players: [],
    matches: [],
    matchResults: [],
  }

  for (let i = 1; i <= playerCount; i++) {
    const res = addPlayerToSession(state, { id: `p${i}`, name: `Player ${i}` })
    state = res.state
  }
  return state
}

describe('matchmakingEngine', () => {
  it('refuses to create a match when fewer than 4 available players exist', () => {
    const state = createBaseState(3, 1)
    const res = assignNextMatchToCourt(state, 1)
    expect(res.error).toBeDefined()
    expect(res.data).toBeUndefined()
    expect(res.state.matches).toHaveLength(0)
  })

  it('auto-fills multiple courts without assigning any player twice', () => {
    const state = createBaseState(10, 3)
    const res = autoFillOpenCourts(state)
    expect(res.error).toBeUndefined()
    // 10 players can only fill 2 courts (8 players), leaving 2 waiting
    expect(res.data).toHaveLength(2)

    const assignedIds = res.state.matches.flatMap((m) => [
      ...m.teamAPlayerIds,
      ...m.teamBPlayerIds,
    ])
    expect(new Set(assignedIds).size).toBe(8)
    expect(getAvailablePlayers(res.state.players, res.state.matches)).toHaveLength(2)
  })

  it('applies WIN-WIN and LOSE-LOSE rules and keeps winners paired by default', () => {
    let state = createBaseState(8, 2)
    const fill = autoFillOpenCourts(state)
    state = fill.state

    const court1Match = state.matches.find((m) => m.courtNumber === 1)!
    const [a1, a2] = court1Match.teamAPlayerIds
    const [b1, b2] = court1Match.teamBPlayerIds

    const res = recordMatchResult(state, court1Match.id, { type: 'team_a' })
    expect(res.error).toBeUndefined()
    state = res.state

    const pA1 = state.players.find((p) => p.id === a1)!
    const pA2 = state.players.find((p) => p.id === a2)!
    const pB1 = state.players.find((p) => p.id === b1)!
    const pB2 = state.players.find((p) => p.id === b2)!

    expect(pA1.wins).toBe(1)
    expect(pA1.totalGames).toBe(1)
    expect(pA1.currentStack).toBe('winners')
    expect(pA1.currentStatus).toBe('Winners')
    expect(pA1.partnerGroupId).toBeTruthy()
    expect(pA1.partnerGroupId).toBe(pA2.partnerGroupId)

    expect(pB1.losses).toBe(1)
    expect(pB1.totalGames).toBe(1)
    expect(pB1.currentStack).toBe('losers')
    expect(pB1.currentStatus).toBe('Losers')
    expect(pB2.currentStack).toBe('losers')

    expect(state.matchResults).toHaveLength(4)

    // Prevent duplicate result submission
    const dup = recordMatchResult(state, court1Match.id, { type: 'team_b' })
    expect(dup.error).toMatch(/already been recorded/i)
  })

  it('supports MIXED RESULTS by separating individual winners and losers into respective stacks', () => {
    let state = createBaseState(4, 1)
    state = assignNextMatchToCourt(state, 1).state
    const match = state.matches[0]
    const [a1, a2] = match.teamAPlayerIds
    const [b1, b2] = match.teamBPlayerIds

    const res = recordMatchResult(state, match.id, {
      type: 'mixed',
      outcomes: {
        [a1]: 'win',
        [a2]: 'loss',
        [b1]: 'win',
        [b2]: 'loss',
      },
    })

    expect(res.error).toBeUndefined()
    state = res.state

    expect(state.matches[0].winner).toBe('mixed')
    expect(state.players.find((p) => p.id === a1)!.currentStack).toBe('winners')
    expect(state.players.find((p) => p.id === b1)!.currentStack).toBe('winners')
    expect(state.players.find((p) => p.id === a2)!.currentStack).toBe('losers')
    expect(state.players.find((p) => p.id === b2)!.currentStack).toBe('losers')
    // Mixed winners should not share a team partnerGroupId
    expect(state.players.find((p) => p.id === a1)!.partnerGroupId).toBeNull()
  })

  it('keeps winning partners together when reassigning them to a new match', () => {
    let state = createBaseState(8, 2)
    state = autoFillOpenCourts(state).state

    // Finish both courts: Team A wins on both -> 4 winners (2 pairs) and 4 losers
    const m1 = state.matches[0]
    const m2 = state.matches[1]
    state = recordMatchResult(state, m1.id, { type: 'team_a' }).state
    state = recordMatchResult(state, m2.id, { type: 'team_a' }).state

    // Next match on Court 1 should pit Winners Pair 1 vs Winners Pair 2
    const nextMatchRes = assignNextMatchToCourt(state, 1)
    expect(nextMatchRes.error).toBeUndefined()
    const nextMatch = nextMatchRes.data!

    expect(nextMatch.teamAPlayerIds).toEqual(m1.teamAPlayerIds)
    expect(nextMatch.teamBPlayerIds).toEqual(m2.teamAPlayerIds)
  })

  it('safely undoes the last match result and restores the court & stats', () => {
    let state = createBaseState(4, 1)
    state = assignNextMatchToCourt(state, 1).state
    const matchId = state.matches[0].id

    state = recordMatchResult(state, matchId, { type: 'team_b' }).state
    expect(state.matchResults).toHaveLength(4)

    const undoRes = undoLastMatchResult(state)
    expect(undoRes.error).toBeUndefined()
    expect(undoRes.data?.restoredToCourt).toBe(true)

    state = undoRes.state
    expect(state.matches[0].status).toBe('in_progress')
    expect(state.matchResults).toHaveLength(0)
    expect(state.players.every((p) => p.wins === 0 && p.losses === 0 && p.totalGames === 0)).toBe(true)
    expect(state.players.every((p) => p.currentStatus === 'Playing')).toBe(true)
  })

  it('edits an already-completed match result and updates player stat deltas accurately', () => {
    let state = createBaseState(4, 1)
    state = assignNextMatchToCourt(state, 1).state
    const match = state.matches[0]
    const [a1, a2] = match.teamAPlayerIds
    const [b1, b2] = match.teamBPlayerIds

    state = recordMatchResult(state, match.id, { type: 'team_a' }).state
    expect(state.players.find((p) => p.id === a1)!.wins).toBe(1)
    expect(state.players.find((p) => p.id === b1)!.losses).toBe(1)

    const editRes = editMatchResult(state, match.id, { type: 'team_b' })
    expect(editRes.error).toBeUndefined()
    state = editRes.state

    expect(state.matches[0].winner).toBe('team_b')
    expect(state.players.find((p) => p.id === a1)!.wins).toBe(0)
    expect(state.players.find((p) => p.id === a1)!.losses).toBe(1)
    expect(state.players.find((p) => p.id === a1)!.totalGames).toBe(1)
    expect(state.players.find((p) => p.id === a2)!.currentStack).toBe('losers')

    expect(state.players.find((p) => p.id === b1)!.wins).toBe(1)
    expect(state.players.find((p) => p.id === b1)!.losses).toBe(0)
    expect(state.players.find((p) => p.id === b2)!.currentStack).toBe('winners')
  })

  it('allows manual player switching between court and waiting stack, partner rotation, and queue reordering', () => {
    let state = createBaseState(6, 1)
    state = assignNextMatchToCourt(state, 1).state

    // Switch p1 (on court) with p5 (waiting)
    const sw = switchTwoPlayers(state, 'p1', 'p5')
    expect(sw.error).toBeUndefined()
    state = sw.state

    expect(state.matches[0].teamAPlayerIds).toContain('p5')
    expect(state.players.find((p) => p.id === 'p5')!.currentStatus).toBe('Playing')
    expect(state.players.find((p) => p.id === 'p1')!.currentStatus).toBe('Waiting')

    // Rotate partners on Court 1
    const oldA2 = state.matches[0].teamAPlayerIds[1]
    const oldB1 = state.matches[0].teamBPlayerIds[0]
    state = rotateMatchPartners(state, state.matches[0].id, 0).state
    expect(state.matches[0].teamAPlayerIds[1]).toBe(oldB1)
    expect(state.matches[0].teamBPlayerIds[0]).toBe(oldA2)

    // Move waiting player p6 to winners stack
    state = movePlayerToStack(state, 'p6', 'winners').state
    expect(state.players.find((p) => p.id === 'p6')!.currentStack).toBe('winners')

    // Nudge & deactivate & cancel & reset
    state = movePlayerToStack(state, 'p1', 'winners').state
    const beforeOrder = getPlayersInStack(state.players, state.matches, 'winners').map((p) => p.id)
    state = nudgePlayerInStack(state, beforeOrder[1], 'up').state
    const afterOrder = getPlayersInStack(state.players, state.matches, 'winners').map((p) => p.id)
    expect(afterOrder[0]).toBe(beforeOrder[1])

    state = setPlayerInactive(state, 'p1').state
    expect(state.players.find((p) => p.id === 'p1')!.currentStatus).toBe('Inactive')

    state = cancelActiveMatch(state, state.matches[0].id).state
    expect(state.matches[0].status).toBe('cancelled')

    state = resetSessionMatchmaking(state)
    expect(state.matches).toHaveLength(0)
    expect(state.currentRound).toBe(1)
  })

  it('Random Pairing shuffles eligible players and avoids repeated partners when possible', () => {
    let state = createBaseState(4, 1)
    state.rules = { ...state.rules, strategy: 'random-pairing' }

    // First match with deterministic RNG
    const first = assignNextMatchToCourt(state, 1, '2026-01-01T00:00:00Z', { rng: () => 0.42 })
    expect(first.error).toBeUndefined()
    state = first.state
    const m1 = first.data!
    const m1PairA = new Set(m1.teamAPlayerIds)
    const m1PairB = new Set(m1.teamBPlayerIds)

    // Complete first match
    state = recordMatchResult(state, m1.id, { type: 'team_a' }).state

    // Second match with the exact same 4 players should avoid repeating m1's partners
    const second = assignNextMatchToCourt(state, 1, '2026-01-01T00:10:00Z', { rng: () => 0.42 })
    expect(second.error).toBeUndefined()
    const m2 = second.data!

    const sameAsM1PairA =
      (m1PairA.has(m2.teamAPlayerIds[0]) && m1PairA.has(m2.teamAPlayerIds[1])) ||
      (m1PairA.has(m2.teamBPlayerIds[0]) && m1PairA.has(m2.teamBPlayerIds[1]))
    const sameAsM1PairB =
      (m1PairB.has(m2.teamAPlayerIds[0]) && m1PairB.has(m2.teamAPlayerIds[1])) ||
      (m1PairB.has(m2.teamBPlayerIds[0]) && m1PairB.has(m2.teamBPlayerIds[1]))

    expect(sameAsM1PairA).toBe(false)
    expect(sameAsM1PairB).toBe(false)
  })

  it('Winners Stay / Losers Rotate keeps winning pair together and rotates losing pair out for next 2 challengers', () => {
    let state = createBaseState(6, 1)
    state.rules = { ...state.rules, strategy: 'winners-stay' }

    // Match 1: p1+p2 vs p3+p4 (p5, p6 waiting)
    state = assignNextMatchToCourt(state, 1).state
    const m1 = state.matches[0]
    expect(m1.teamAPlayerIds).toEqual(['p1', 'p2'])
    expect(m1.teamBPlayerIds).toEqual(['p3', 'p4'])

    // Team A wins: p1+p2 stay together, p3+p4 leave to losers stack
    state = recordMatchResult(state, m1.id, { type: 'team_a' }).state
    expect(state.players.find((p) => p.id === 'p1')!.partnerGroupId).toBeTruthy()
    expect(state.players.find((p) => p.id === 'p1')!.partnerGroupId).toBe(
      state.players.find((p) => p.id === 'p2')!.partnerGroupId,
    )
    expect(state.players.find((p) => p.id === 'p3')!.partnerGroupId).toBeNull()
    expect(state.players.find((p) => p.id === 'p3')!.currentStack).toBe('losers')

    // Match 2: p1+p2 stay on court, next 2 eligible waiting players (p5+p6) challenge
    const nextRes = assignNextMatchToCourt(state, 1)
    expect(nextRes.error).toBeUndefined()
    const m2 = nextRes.data!
    expect(m2.teamAPlayerIds).toEqual(['p1', 'p2'])
    expect(m2.teamBPlayerIds).toEqual(['p5', 'p6'])
  })

  it('Skill-Based Matchmaking calculates team strength, picks closest matchup, and updates/undoes ratings', () => {
    let state: MatchmakingState = {
      sessionId: 'session_skill',
      numberOfCourts: 1,
      currentRound: 1,
      rules: { ...DEFAULT_STACKING_RULES, strategy: 'skill-based' },
      players: [],
      matches: [],
      matchResults: [],
    }

    state = addPlayerToSession(state, { id: 'a1', name: 'Pro 1', skillRating: 4.5 }).state
    state = addPlayerToSession(state, { id: 'a2', name: 'Pro 2', skillRating: 4.5 }).state
    state = addPlayerToSession(state, { id: 'b1', name: 'Beg 1', skillRating: 2.5 }).state
    state = addPlayerToSession(state, { id: 'b2', name: 'Beg 2', skillRating: 2.5 }).state

    const available = getAvailablePlayers(state.players, state.matches)
    const pairing = selectNextFourPlayers(available, state.rules)
    expect(pairing).not.toBeNull()

    // Closest matchup pairs one Pro + one Beg on each team (3.50 vs 3.50 -> diff 0)
    const strengthA = calculateTeamStrength(pairing!.teamA[0], pairing!.teamA[1])
    const strengthB = calculateTeamStrength(pairing!.teamB[0], pairing!.teamB[1])
    expect(strengthA).toBe(3.5)
    expect(strengthB).toBe(3.5)
    expect(getMatchSkillDiff(pairing!.teamA, pairing!.teamB)).toBe(0)

    // Assign and record result -> ratings should update and undo cleanly
    state = assignNextMatchToCourt(state, 1).state
    const matchId = state.matches[0].id
    const [tA1] = state.matches[0].teamAPlayerIds
    const [tB1] = state.matches[0].teamBPlayerIds
    const beforeA1 = getPlayerSkillRating(state.players.find((p) => p.id === tA1))
    const beforeB1 = getPlayerSkillRating(state.players.find((p) => p.id === tB1))

    state = recordMatchResult(state, matchId, { type: 'team_a' }).state
    expect(getPlayerSkillRating(state.players.find((p) => p.id === tA1))).toBeGreaterThan(beforeA1)
    expect(getPlayerSkillRating(state.players.find((p) => p.id === tB1))).toBeLessThan(beforeB1)

    state = undoLastMatchResult(state).state
    expect(getPlayerSkillRating(state.players.find((p) => p.id === tA1))).toBe(beforeA1)
    expect(getPlayerSkillRating(state.players.find((p) => p.id === tB1))).toBe(beforeB1)
  })

  it('keeps locked partner pairs together in Random Pairing mode while others pair randomly', () => {
    let state = createBaseState(6, 1)
    state.rules = { ...state.rules, strategy: 'random-pairing' }

    // Lock p1 and p2 as permanent partners
    state = lockPartners(state, 'p1', 'p2').state
    expect(state.players.find((p) => p.id === 'p1')!.lockedPartnerId).toBe('p2')
    expect(state.players.find((p) => p.id === 'p2')!.lockedPartnerId).toBe('p1')

    // Run multiple draws with different RNG seeds; whenever p1/p2 are drawn, they must be on the same team
    for (const seed of [0.0, 0.25, 0.5, 0.75, 0.99]) {
      const res = assignNextMatchToCourt(state, 1, '2026-01-01T00:00:00Z', { rng: () => seed })
      expect(res.error).toBeUndefined()
      const m = res.data!
      const allIds = [...m.teamAPlayerIds, ...m.teamBPlayerIds]
      if (allIds.includes('p1') || allIds.includes('p2')) {
        const onSameTeam =
          (m.teamAPlayerIds.includes('p1') && m.teamAPlayerIds.includes('p2')) ||
          (m.teamBPlayerIds.includes('p1') && m.teamBPlayerIds.includes('p2'))
        expect(onSameTeam).toBe(true)
      }
    }

    // Unlocking clears both players
    state = unlockPartner(state, 'p1').state
    expect(state.players.find((p) => p.id === 'p1')!.lockedPartnerId).toBeNull()
    expect(state.players.find((p) => p.id === 'p2')!.lockedPartnerId).toBeNull()
  })
})
