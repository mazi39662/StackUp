<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  ArrowLeftRight,
  Edit3,
  Lock,
  MoreHorizontal,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  Square,
  Undo2,
  UserPlus,
  Zap,
} from 'lucide-vue-next'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import CourtMatchCard from '@/components/matchmaking/CourtMatchCard.vue'
import StackColumn from '@/components/matchmaking/StackColumn.vue'
import RecordResultModal from '@/components/matchmaking/RecordResultModal.vue'
import EditResultModal from '@/components/matchmaking/EditResultModal.vue'
import SwitchPlayersModal from '@/components/matchmaking/SwitchPlayersModal.vue'
import ManualMatchModal from '@/components/matchmaking/ManualMatchModal.vue'
import StackingRulesModal from '@/components/matchmaking/StackingRulesModal.vue'
import LockPartnersModal from '@/components/matchmaking/LockPartnersModal.vue'
import PlayerFormModal from '@/components/players/PlayerFormModal.vue'
import CreateSessionModal from '@/components/sessions/CreateSessionModal.vue'
import { useAuthStore } from '@/stores/auth'
import { useMatchmakingStore } from '@/stores/matchmaking'
import { usePlayersStore } from '@/stores/players'
import { useSessionsStore } from '@/stores/sessions'
import { useOrganizerGuard } from '@/composables/useOrganizerGuard'
import { useToast } from '@/composables/useToast'
import {
  getMatchmakingModeInfo,
  MATCHMAKING_MODES,
  type MatchmakingModeInfo,
  type MatchmakingStrategy,
  type MatchOutcomeInput,
  type MatchRecord,
  type MatchWinner,
  type SessionPlayer,
  type StackingRules,
  type StackType,
} from '@/types'
import { formatShortTime } from '@/utils/stats'

const authStore = useAuthStore()
const sessionsStore = useSessionsStore()
const playersStore = usePlayersStore()
const matchmakingStore = useMatchmakingStore()
const { isOrganizer } = useOrganizerGuard()
const toast = useToast()

const showCreateSession = ref(false)
const showAddPlayer = ref(false)
const showSwitchModal = ref(false)
const switchPreselectedId = ref<string | null>(null)
const showRulesModal = ref(false)
const showLockPartnersModal = ref(false)
const manualCourtNumber = ref<number | null>(null)
const showSessionMenu = ref(false)
const sessionMenuRef = ref<HTMLElement | null>(null)

function handleDocumentClick(event: MouseEvent) {
  if (
    showSessionMenu.value &&
    sessionMenuRef.value &&
    !sessionMenuRef.value.contains(event.target as Node)
  ) {
    showSessionMenu.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick)
})

const resultModal = ref<{
  open: boolean
  match: MatchRecord | null
  preset: 'team_a' | 'team_b' | 'mixed'
}>({ open: false, match: null, preset: 'team_a' })

const editModal = ref<{
  open: boolean
  match: MatchRecord | null
}>({ open: false, match: null })

const confirmAction = ref<'reset' | 'end' | null>(null)
const actionLoading = ref(false)

const activeBundle = computed(() => sessionsStore.activeBundle ?? matchmakingStore.bundle)
const session = computed(() => activeBundle.value?.session ?? null)
const isPausedOrEnded = computed(
  () => session.value?.status === 'paused' || session.value?.status === 'ended',
)

const activeModeInfo = computed(() =>
  getMatchmakingModeInfo(session.value?.rules.strategy ?? 'standard-stack'),
)

function modeStrategy(mode: MatchmakingModeInfo): MatchmakingStrategy {
  const raw = mode as unknown as {
    strategy?: MatchmakingStrategy
    id?: MatchmakingStrategy
    key?: MatchmakingStrategy
    value?: MatchmakingStrategy
  }
  return raw.strategy ?? raw.id ?? raw.key ?? raw.value ?? 'standard-stack'
}

const lockedPairsCount = computed(() => {
  const players = activeBundle.value?.players ?? []
  return Math.floor(players.filter((p) => Boolean(p.lockedPartnerId)).length / 2)
})

const courtNumbers = computed(() => {
  const count = session.value?.numberOfCourts ?? 0
  return Array.from({ length: count }, (_, idx) => idx + 1)
})

const courtsGridClass = computed(() => {
  const count = courtNumbers.value.length
  if (count <= 1) return 'grid-cols-1 max-w-md mx-auto'
  if (count === 2) return 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto'
  return 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
})

function resolvePlayersFromBundle(stackType: StackType): SessionPlayer[] {
  const bundle = activeBundle.value as unknown as {
    players?: SessionPlayer[]
    stacks?: Partial<Record<StackType, string[]>>
  } | null
  if (!bundle) return []

  const byId = matchmakingStore.playersById
  const stackIds = bundle.stacks?.[stackType]
  if (Array.isArray(stackIds)) {
    return stackIds
      .map((id) => byId[id])
      .filter((p): p is SessionPlayer => Boolean(p))
  }

  return bundle.players ?? []
}

const inactivePlayers = computed<SessionPlayer[]>(() => {
  const bundle = activeBundle.value as unknown as {
    players?: SessionPlayer[]
    inactivePlayerIds?: string[]
  } | null
  if (!bundle) return []

  const byId = matchmakingStore.playersById
  if (Array.isArray(bundle.inactivePlayerIds)) {
    return bundle.inactivePlayerIds
      .map((id) => byId[id])
      .filter((p): p is SessionPlayer => Boolean(p))
  }

  const inactiveSet = new Set(inactivePlayersListFallback(bundle))
  return (bundle.players ?? []).filter((p) => inactiveSet.has(p.id))
})

function inactivePlayersListFallback(bundle: {
  players?: SessionPlayer[]
  stacks?: Record<string, string[]>
}): string[] {
  const rawInactive = bundle.stacks?.inactive
  return Array.isArray(rawInactive) ? rawInactive : []
}

const availablePlayers = computed<SessionPlayer[]>(() => {
  const inactiveIds = new Set(inactivePlayers.value.map((p) => p.id))
  return (activeBundle.value?.players ?? []).filter((p) => !inactiveIds.has(p.id))
})

function matchForCourt(courtNum: number): MatchRecord | null {
  return matchmakingStore.activeMatches.find((m) => m.courtNumber === courtNum) ?? null
}

const recentCompleted = computed(() => matchmakingStore.completedMatches.slice(0, 6))

function playerNames(ids: [string, string]): string {
  return ids.map((id) => matchmakingStore.playersById[id]?.name || 'Player').join(' + ')
}

function outcomeLabel(match: MatchRecord): string {
  const winner: MatchWinner | undefined = match.winner
  if (winner === 'team_a') return 'A Won'
  if (winner === 'team_b') return 'B Won'
  if (winner === 'mixed') return 'Mixed'
  return 'Completed'
}

async function handleFillAllCourts() {
  try {
    const created = await matchmakingStore.fillAllOpenCourts()
    toast.success(
      `Assigned ${created.length} court${created.length === 1 ? '' : 's'}!`,
      'Players moved onto active courts.',
    )
  } catch (err) {
    toast.warning('Cannot fill courts', (err as Error).message)
  }
}

async function handleAssignSingleCourt(courtNumber: number) {
  try {
    await matchmakingStore.assignCourt(courtNumber)
    toast.success(`Court ${courtNumber} assigned`)
  } catch (err) {
    toast.warning('Cannot assign court', (err as Error).message)
  }
}

async function handleManualMatchCreate(payload: {
  courtNumber: number
  teamA: [string, string]
  teamB: [string, string]
}) {
  actionLoading.value = true
  try {
    await matchmakingStore.createManualCourtMatch(
      payload.courtNumber,
      payload.teamA,
      payload.teamB,
    )
    toast.success(`Court ${payload.courtNumber} match started`)
    manualCourtNumber.value = null
  } catch (err) {
    toast.error('Cannot start match', (err as Error).message)
  } finally {
    actionLoading.value = false
  }
}

async function handleConfirmResult(payload: { matchId: string; outcome: MatchOutcomeInput }) {
  actionLoading.value = true
  try {
    const res = await matchmakingStore.submitMatchResult(payload.matchId, payload.outcome)
    toast.success(
      `Court ${res.match.courtNumber} result saved!`,
      res.autoAssignedNext
        ? 'Stacks updated and next match auto-assigned.'
        : 'Player wins, losses, and stacks updated.',
    )
    resultModal.value.open = false
    resultModal.value.match = null
  } catch (err) {
    toast.error('Result not saved', (err as Error).message)
  } finally {
    actionLoading.value = false
  }
}

async function handleSaveEditedResult(payload: { matchId: string; outcome: MatchOutcomeInput }) {
  actionLoading.value = true
  try {
    await matchmakingStore.updateCompletedMatchResult(payload.matchId, payload.outcome)
    toast.success('Match result updated', 'Player stats and stacks have been recalculated.')
    editModal.value.open = false
    editModal.value.match = null
  } catch (err) {
    toast.error('Could not edit result', (err as Error).message)
  } finally {
    actionLoading.value = false
  }
}

async function handleUndoLastResult() {
  try {
    const res = await matchmakingStore.undoLastResult()
    toast.info(
      'Last match result undone',
      res.restoredToCourt
        ? `Court ${res.courtNumber} match restored to live play.`
        : 'Player stats reverted cleanly.',
    )
  } catch (err) {
    toast.error('Undo failed', (err as Error).message)
  }
}

async function handleRotatePartners(matchId: string) {
  try {
    await matchmakingStore.rotatePartners(matchId, 0)
    toast.info('Partners rotated')
  } catch (err) {
    toast.error('Could not rotate partners', (err as Error).message)
  }
}

async function handleCancelMatch(matchId: string) {
  try {
    await matchmakingStore.cancelMatch(matchId)
    toast.info('Match cancelled', 'Players returned to their stacks.')
  } catch (err) {
    toast.error('Could not cancel match', (err as Error).message)
  }
}

async function handleDropOnCourtSlot(payload: {
  draggedPlayerId: string
  targetMatchId: string
  targetTeam: 'A' | 'B'
  targetSlot: 0 | 1
}) {
  try {
    await matchmakingStore.moveToCourtSlot(
      payload.draggedPlayerId,
      payload.targetMatchId,
      payload.targetTeam,
      payload.targetSlot,
    )
    toast.success('Court lineup updated')
  } catch (err) {
    toast.error('Move failed', (err as Error).message)
  }
}

async function handleMoveToStack(payload: { playerId: string; targetStack: StackType }) {
  try {
    await matchmakingStore.moveToStack(payload.playerId, payload.targetStack)
    toast.success('Moved player', `Moved to ${payload.targetStack} stack.`)
  } catch (err) {
    toast.warning('Cannot move player', (err as Error).message)
  }
}

async function handleNudge(payload: { playerId: string; direction: 'up' | 'down' }) {
  try {
    await matchmakingStore.nudgePlayer(payload.playerId, payload.direction)
  } catch (err) {
    toast.error('Reorder failed', (err as Error).message)
  }
}

async function handleSwitchConfirm(payload: { playerAId: string; playerBId: string }) {
  actionLoading.value = true
  try {
    await matchmakingStore.switchPlayers(payload.playerAId, payload.playerBId)
    toast.success('Players switched')
    showSwitchModal.value = false
  } catch (err) {
    toast.error('Switch failed', (err as Error).message)
  } finally {
    actionLoading.value = false
  }
}

async function handleDeactivate(playerId: string) {
  try {
    await matchmakingStore.deactivatePlayer(playerId)
    toast.info('Player set to Inactive')
  } catch (err) {
    toast.error('Cannot deactivate', (err as Error).message)
  }
}

async function handleReactivate(playerId: string) {
  try {
    await matchmakingStore.activatePlayer(playerId)
    toast.success('Player returned to Waiting Queue')
  } catch (err) {
    toast.error('Cannot reactivate', (err as Error).message)
  }
}

async function handleAddMidSessionPlayer(payload: {
  name: string
  skillRating: number
  alsoSaveToRoster: boolean
}) {
  actionLoading.value = true
  try {
    let savedPlayerId: string | null = null
    if (payload.alsoSaveToRoster && authStore.isRegistered) {
      const existing = playersStore.savedPlayers.find(
        (p) => p.name.toLowerCase() === payload.name.toLowerCase(),
      )
      if (existing) savedPlayerId = existing.id
      else savedPlayerId = (await playersStore.addSavedPlayer(payload.name, payload.skillRating)).id
    }
    await matchmakingStore.addPlayer({
      name: payload.name,
      skillRating: payload.skillRating,
      savedPlayerId,
      isGuestPlayer: !savedPlayerId,
    })
    toast.success('Player joined queue', payload.name)
    showAddPlayer.value = false
  } catch (err) {
    toast.error('Could not add player', (err as Error).message)
  } finally {
    actionLoading.value = false
  }
}

async function handleQuickModeChange(strategy: MatchmakingStrategy) {
  if (!session.value || session.value.rules.strategy === strategy) return
  try {
    const nextRules: StackingRules = {
      ...session.value.rules,
      strategy,
      ...(strategy === 'winners-stay' ? { keepWinnersTogether: true, keepLosersTogether: false } : {}),
    }
    await sessionsStore.updateSessionSettings({ rules: nextRules })
    toast.success('Matchmaking mode updated', getMatchmakingModeInfo(strategy).label)
  } catch (err) {
    toast.error('Could not change mode', (err as Error).message)
  }
}

async function handleLockPartners(payload: { playerAId: string; playerBId: string }) {
  actionLoading.value = true
  try {
    await matchmakingStore.lockPartnerPair(payload.playerAId, payload.playerBId)
    toast.success('Partners locked', 'These two players will always be paired together.')
  } catch (err) {
    toast.error('Could not lock partners', (err as Error).message)
  } finally {
    actionLoading.value = false
  }
}

async function handleUnlockPartner(playerId: string) {
  actionLoading.value = true
  try {
    await matchmakingStore.unlockPartnerPair(playerId)
    toast.info('Partners unlocked', 'Players will now be paired normally.')
  } catch (err) {
    toast.error('Could not unlock partners', (err as Error).message)
  } finally {
    actionLoading.value = false
  }
}

async function handleSaveRules(rules: StackingRules) {
  actionLoading.value = true
  try {
    await sessionsStore.updateSessionSettings({ rules })
    toast.success('Stacking rules updated')
    showRulesModal.value = false
  } catch (err) {
    toast.error('Save failed', (err as Error).message)
  } finally {
    actionLoading.value = false
  }
}

async function handleTogglePause() {
  if (!session.value) return
  try {
    if (session.value.status === 'active') {
      await sessionsStore.pauseSession()
      toast.info('Matchmaking paused')
    } else {
      await sessionsStore.resumeSession()
      toast.success('Matchmaking resumed')
    }
  } catch (err) {
    toast.error('Action failed', (err as Error).message)
  }
}

async function handleConfirmDestructive() {
  actionLoading.value = true
  try {
    if (confirmAction.value === 'reset') {
      await matchmakingStore.resetSession()
      toast.info('Session reset', 'All matches cleared and players returned to Waiting Queue.')
    } else if (confirmAction.value === 'end') {
      await sessionsStore.endSession()
      toast.info('Session ended', 'You can review this session anytime in History.')
    }
  } catch (err) {
    toast.error('Action failed', (err as Error).message)
  } finally {
    actionLoading.value = false
    confirmAction.value = null
  }
}
</script>

<template>
  <div
    class="min-h-screen bg-[#101a2b] text-white selection:bg-lime-300 selection:text-slate-950"
    style="background-image: radial-gradient(#ffffff14 1px, transparent 1px); background-size: 22px 22px;"
  >
    <div class="mx-auto max-w-7xl space-y-5 px-3.5 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
      <!-- Empty State: No Active Session -->
      <div
        v-if="!session || !activeBundle"
        class="relative overflow-hidden rounded-3xl border border-white/15 bg-[#1b2a40] p-5 shadow-[0_30px_100px_#0008] sm:rounded-[2rem] sm:p-10"
      >
        <div class="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lime-300/10 blur-3xl" />
        <div class="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl" />

        <div class="relative grid items-center gap-7 lg:grid-cols-[1.1fr_0.9fr] lg:gap-8">
          <div>
            <p class="text-[10px] font-black uppercase tracking-[0.3em] text-lime-300">
              STACKUP. LIVE DECK
            </p>
            <h1 class="mt-3 text-3xl font-black uppercase leading-[0.95] tracking-tight sm:text-5xl">
              No active session <span class="text-lime-300">on court.</span>
            </h1>
            <p class="mt-4 max-w-lg text-sm leading-6 text-slate-300 sm:text-base">
              Spin up a session with your courts, pick a stacking rotation, and start racking paddles in seconds.
            </p>

            <div class="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                class="inline-flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-xl bg-lime-300 px-6 py-3.5 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_6px_0_#84a91f] transition hover:translate-y-0.5 hover:bg-lime-200 active:translate-y-[6px] active:shadow-none sm:w-auto"
                @click="showCreateSession = true"
              >
                <Zap class="h-4 w-4" />
                Start new session
              </button>
              <RouterLink
                to="/history"
                class="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/20 px-5 py-3.5 text-xs font-black uppercase tracking-wider text-white transition hover:border-white/40 hover:bg-white/5 sm:w-auto"
              >
                View past sessions
              </RouterLink>
            </div>
          </div>

          <!-- Stylized Court Preview -->
          <div class="relative rounded-2xl border-[4px] border-white/90 bg-[#168b70] p-3.5 shadow-xl sm:p-4">
            <div class="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 sm:gap-3">
              <div class="rounded-xl border-2 border-white/70 bg-[#b9ed63] p-3 text-slate-950">
                <p class="text-[9px] font-black uppercase tracking-[0.2em]">Court 01 · Ready</p>
                <p class="mt-1 text-xs font-black">Team A vs Team B</p>
              </div>
              <div class="rounded-xl border-2 border-white/70 bg-[#f7a65b] p-3 text-slate-950">
                <p class="text-[9px] font-black uppercase tracking-[0.2em]">Rotation</p>
                <p class="mt-1 truncate text-xs font-black">{{ activeModeInfo.label }}</p>
              </div>
            </div>
            <div class="my-3 flex items-center justify-center">
              <div class="h-0.5 w-full bg-white/80" />
              <span class="mx-2 shrink-0 rounded-full border-2 border-white bg-lime-300 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-slate-950">
                Kitchen · NVZ
              </span>
              <div class="h-0.5 w-full bg-white/80" />
            </div>
            <p class="text-center text-[10px] font-black uppercase tracking-[0.22em] text-white/85">
              Open play · Paddle racks standing by
            </p>
          </div>
        </div>
      </div>

      <!-- Active Session Workspace -->
      <template v-else>
        <!-- Session Command Header -->
        <section class="rounded-3xl border border-white/15 bg-[#1b2a40] p-4 shadow-[0_24px_80px_#0007] sm:rounded-[2rem] sm:p-6">
          <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
              
                <span class="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-sky-300">
                  {{ activeModeInfo.label }}
                </span>
                <span
                  v-if="lockedPairsCount > 0"
                  class="inline-flex items-center gap-1 rounded-full border border-fuchsia-300/30 bg-fuchsia-300/10 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-fuchsia-300"
                >
                  <Lock class="h-3 w-3" />
                  {{ lockedPairsCount }} Locked {{ lockedPairsCount === 1 ? 'Pair' : 'Pairs' }}
                </span>
              </div>

              <h1 class="mt-2 flex flex-wrap items-baseline gap-2 text-2xl font-black uppercase tracking-tight sm:text-4xl">
                <span>{{ session.sessionName }}</span>
                <span class="text-xs font-bold uppercase tracking-widest text-slate-400">
                  {{ session.numberOfCourts }} {{ session.numberOfCourts === 1 ? 'Court' : 'Courts' }}
                </span>
              </h1>
            </div>

            <!-- Primary Organizer Controls (Mobile-first grid, flex on sm+) -->
            <div v-if="isOrganizer" class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <button
                type="button"
                class="col-span-2 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-lime-300 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_4px_0_#84a91f] transition hover:translate-y-0.5 hover:bg-lime-200 active:translate-y-[4px] active:shadow-none disabled:opacity-40 sm:col-span-1"
                :disabled="isPausedOrEnded"
                @click="handleFillAllCourts"
              >
                <Zap class="h-4 w-4 shrink-0" />
                <span>Fill open courts</span>
              </button>

              <button
                type="button"
                class="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs font-black uppercase tracking-wider text-white transition hover:border-lime-300/50 hover:bg-white/15"
                @click="showAddPlayer = true"
              >
                <UserPlus class="h-4 w-4 shrink-0 text-lime-300" />
                <span>Add player</span>
              </button>

              <button
                type="button"
                class="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs font-black uppercase tracking-wider text-white transition hover:border-sky-300/50 hover:bg-white/15 disabled:opacity-40"
                :disabled="activeBundle.players.length < 2"
                @click="
                  switchPreselectedId = null;
                  showSwitchModal = true
                "
              >
                <ArrowLeftRight class="h-4 w-4 shrink-0 text-sky-300" />
                <span>Switch</span>
              </button>

              <button
                type="button"
                class="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs font-black uppercase tracking-wider text-white transition hover:border-fuchsia-300/50 hover:bg-white/15"
                @click="showLockPartnersModal = true"
              >
                <Lock class="h-4 w-4 shrink-0 text-fuchsia-300" />
                <span>Pairs</span>
              </button>

              <div class="col-span-2 flex items-center gap-2 sm:col-span-1">
                <button
                  type="button"
                  class="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs font-black uppercase tracking-wider text-white transition hover:border-orange-300/50 hover:bg-white/15 sm:flex-initial"
                  @click="showRulesModal = true"
                >
                  <Settings2 class="h-4 w-4 shrink-0 text-orange-300" />
                  <span>Rules</span>
                </button>

                <!-- Overflow Session Menu -->
                <div ref="sessionMenuRef" class="relative shrink-0">
                  <button
                    type="button"
                    class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
                    aria-label="More session actions"
                    @click.stop="showSessionMenu = !showSessionMenu"
                  >
                    <MoreHorizontal class="h-4 w-4" />
                  </button>

                  <div
                    v-if="showSessionMenu"
                    class="absolute right-0 z-30 mt-2 w-56 rounded-2xl border border-white/15 bg-[#101a2b] p-1.5 shadow-2xl"
                  >
                    <button
                      type="button"
                      class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-slate-200 transition hover:bg-white/10"
                      @click="
                        showSessionMenu = false;
                        handleTogglePause()
                      "
                    >
                      <component :is="session.status === 'active' ? Pause : Play" class="h-4 w-4 text-lime-300" />
                      {{ session.status === 'active' ? 'Pause session' : 'Resume session' }}
                    </button>

                    <button
                      type="button"
                      class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-slate-200 transition hover:bg-white/10 disabled:opacity-40"
                      :disabled="matchmakingStore.completedMatches.length === 0"
                      @click="
                        showSessionMenu = false;
                        handleUndoLastResult()
                      "
                    >
                      <Undo2 class="h-4 w-4 text-sky-300" />
                      Undo last result
                    </button>

                    <div class="my-1 border-t border-white/10" />

                    <button
                      type="button"
                      class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-orange-300 transition hover:bg-orange-400/10"
                      @click="
                        showSessionMenu = false;
                        confirmAction = 'reset'
                      "
                    >
                      <RotateCcw class="h-4 w-4" />
                      Reset session racks
                    </button>

                    <button
                      type="button"
                      class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-rose-300 transition hover:bg-rose-400/10"
                      @click="
                        showSessionMenu = false;
                        confirmAction = 'end'
                      "
                    >
                      <Square class="h-4 w-4" />
                      End session
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Responsive Stacking Style Strip (Horizontal scroll rail on mobile, wrap on sm+) -->
          <div v-if="isOrganizer" class="mt-4 border-t border-white/10 pt-4 sm:mt-5">
            <div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <span class="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400 sm:mr-1">
                Stacking style:
              </span>

              <div class="-mx-1 flex flex-nowrap items-center gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                <button
                  v-for="mode in MATCHMAKING_MODES"
                  :key="modeStrategy(mode)"
                  type="button"
                  :class="[
                    'min-h-[36px] shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wider transition',
                    session.rules.strategy === modeStrategy(mode)
                      ? 'bg-lime-300 text-slate-950 shadow-[0_2px_0_#84a91f]'
                      : 'border border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white',
                  ]"
                  @click="handleQuickModeChange(modeStrategy(mode))"
                >
                  {{ mode.label }}
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- Active Courts Grid -->
        <section class="space-y-3.5 sm:space-y-4">
          <div class="flex items-center justify-between gap-2">
            <div>
              <p class="text-[10px] font-black uppercase tracking-[0.25em] text-lime-300">
                ON COURT NOW
              </p>
              <h2 class="text-xl font-black uppercase tracking-tight sm:text-2xl">
                Active courts
              </h2>
            </div>
            <span class="shrink-0 rounded-full border border-white/10 bg-[#1b2a40] px-3 py-1 text-xs font-bold text-slate-300">
              {{ matchmakingStore.activeMatches.length }} / {{ session.numberOfCourts }} live
            </span>
          </div>

          <div :class="['grid gap-4 sm:gap-5', courtsGridClass]">
            <CourtMatchCard
              v-for="courtNum in courtNumbers"
              :key="courtNum"
              :court-number="courtNum"
              :match="matchForCourt(courtNum)"
              :players-by-id="matchmakingStore.playersById"
              :available-count="availablePlayers.length"
              :can-manage="isOrganizer"
              :is-paused-or-ended="isPausedOrEnded"
              class="rounded-3xl border border-white/15 bg-[#1b2a40] p-3.5 shadow-xl sm:rounded-[1.75rem] sm:p-4"
              @assign="handleAssignSingleCourt(courtNum)"
              @manual="manualCourtNumber = courtNum"
              @record-result="
                (match: MatchRecord, preset: 'team_a' | 'team_b' | 'mixed') =>
                  (resultModal = { open: true, match, preset })
              "
              @rotate-partners="handleRotatePartners"
              @cancel-match="handleCancelMatch"
              @drop-player-on-slot="handleDropOnCourtSlot"
            />
          </div>
        </section>

        <!-- Paddle Racks / Stacks -->
        <section class="space-y-3.5 sm:space-y-4">
          <div class="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
            <div>
              <p class="text-[10px] font-black uppercase tracking-[0.25em] text-orange-300">
                PADDLE RACKS
              </p>
              <h2 class="text-xl font-black uppercase tracking-tight sm:text-2xl">
                Stacks &amp; waiting queue
              </h2>
            </div>
            <p class="text-xs font-medium text-slate-400">
              Tap actions or nudge players between stacks and courts.
            </p>
          </div>

          <div class="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StackColumn
              stack="waiting"
              title="Waiting Queue"
              :players="resolvePlayersFromBundle('waiting')"
              :can-manage="isOrganizer"
              class="min-w-0 rounded-2xl border border-lime-300/20 bg-[#1b2a40] p-3.5 sm:p-4"
              @move-to-stack="handleMoveToStack"
              @nudge="handleNudge"
              @deactivate="handleDeactivate"
              @reactivate="handleReactivate"
              @switch-player="
                (id: string) => {
                  switchPreselectedId = id;
                  showSwitchModal = true;
                }
              "
            />

            <StackColumn
              stack="winners"
              title="Winners Stack"
              :players="resolvePlayersFromBundle('winners')"
              :can-manage="isOrganizer"
              class="min-w-0 rounded-2xl border border-white/15 bg-[#1b2a40] p-3.5 sm:p-4"
              @move-to-stack="handleMoveToStack"
              @nudge="handleNudge"
              @deactivate="handleDeactivate"
              @reactivate="handleReactivate"
              @switch-player="
                (id: string) => {
                  switchPreselectedId = id;
                  showSwitchModal = true;
                }
              "
            />

            <StackColumn
              stack="losers"
              title="Losers Stack"
              :players="resolvePlayersFromBundle('losers')"
              :can-manage="isOrganizer"
              class="min-w-0 rounded-2xl border border-orange-300/20 bg-[#1b2a40] p-3.5 sm:p-4"
              @move-to-stack="handleMoveToStack"
              @nudge="handleNudge"
              @deactivate="handleDeactivate"
              @reactivate="handleReactivate"
              @switch-player="
                (id: string) => {
                  switchPreselectedId = id;
                  showSwitchModal = true;
                }
              "
            />

            <!-- Inactive / Bench Column -->
            <div class="min-w-0 rounded-2xl border border-sky-300/20 bg-[#1b2a40] p-3.5 sm:p-4">
              <div class="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
                <h3 class="text-xs font-black uppercase tracking-wider text-sky-300">
                  Inactive / Bench
                </h3>
                <span class="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-black text-slate-200">
                  {{ inactivePlayers.length }}
                </span>
              </div>

              <p v-if="inactivePlayers.length === 0" class="py-6 text-center text-xs text-slate-400">
                No benched players.
              </p>

              <ul v-else class="space-y-2">
                <li
                  v-for="player in inactivePlayers"
                  :key="player.id"
                  class="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs"
                >
                  <span class="truncate font-bold text-slate-200">{{ player.name }}</span>
                  <button
                    v-if="isOrganizer"
                    type="button"
                    class="min-h-[32px] shrink-0 rounded-lg bg-lime-300/15 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-lime-300 transition hover:bg-lime-300 hover:text-slate-950"
                    @click="handleReactivate(player.id)"
                  >
                    Activate
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <!-- Recent Completed Matches -->
        <section v-if="recentCompleted.length > 0" class="space-y-3.5 sm:space-y-4">
          <div class="flex items-center justify-between gap-2">
            <div>
              <p class="text-[10px] font-black uppercase tracking-[0.25em] text-sky-300">
                SCOREBOARD LOG
              </p>
              <h2 class="text-xl font-black uppercase tracking-tight sm:text-2xl">
                Recent results
              </h2>
            </div>
            <RouterLink
              to="/history"
              class="text-xs font-black uppercase tracking-wider text-lime-300 hover:underline"
            >
              Full log
            </RouterLink>
          </div>

          <div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="item in recentCompleted"
              :key="item.id"
              class="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#1b2a40] p-3.5 sm:p-4"
            >
              <div class="min-w-0">
                <div class="flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  <span class="text-lime-300">Court {{ item.courtNumber }}</span>
                  <span v-if="item.completedAt">· {{ formatShortTime(item.completedAt) }}</span>
                </div>
                <p class="mt-1 truncate text-xs font-black text-white">
                  {{ playerNames(item.teamAPlayerIds) }}
                  <span class="mx-1 text-slate-500">vs</span>
                  {{ playerNames(item.teamBPlayerIds) }}
                </p>
              </div>

              <div class="flex shrink-0 items-center gap-2">
                <span class="rounded-lg bg-lime-300/15 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-lime-300">
                  {{ outcomeLabel(item) }}
                </span>
                <button
                  v-if="isOrganizer"
                  type="button"
                  class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition hover:border-white/30 hover:text-white"
                  aria-label="Edit match result"
                  @click="editModal = { open: true, match: item }"
                >
                  <Edit3 class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </template>

      <!-- Modals -->
      <CreateSessionModal
        :open="showCreateSession"
        :loading="actionLoading"
        @close="showCreateSession = false"
      />

      <PlayerFormModal
        :open="showAddPlayer"
        mode="add-session"
        :loading="actionLoading"
        @close="showAddPlayer = false"
        @submit="handleAddMidSessionPlayer"
      />

      <SwitchPlayersModal
        :open="showSwitchModal"
        :players="activeBundle?.players ?? []"
        :preselected-id="switchPreselectedId"
        :loading="actionLoading"
        @close="showSwitchModal = false"
        @confirm="handleSwitchConfirm"
      />

      <ManualMatchModal
        v-if="session && manualCourtNumber !== null"
        :open="manualCourtNumber !== null"
        :court-number="manualCourtNumber"
        :available-players="availablePlayers"
        :loading="actionLoading"
        @close="manualCourtNumber = null"
        @confirm="handleManualMatchCreate"
      />

      <RecordResultModal
        v-if="session"
        :open="resultModal.open"
        :match="resultModal.match"
        :preset="resultModal.preset"
        :players-by-id="matchmakingStore.playersById"
        :rules="session.rules"
        :loading="actionLoading"
        @close="resultModal.open = false"
        @confirm="handleConfirmResult"
      />

      <EditResultModal
        v-if="session"
        :open="editModal.open"
        :match="editModal.match"
        :players-by-id="matchmakingStore.playersById"
        :rules="session.rules"
        :loading="actionLoading"
        @close="editModal.open = false"
        @save="handleSaveEditedResult"
      />

      <LockPartnersModal
        :open="showLockPartnersModal"
        :players="activeBundle?.players ?? []"
        :loading="actionLoading"
        @close="showLockPartnersModal = false"
        @lock="handleLockPartners"
        @unlock="handleUnlockPartner"
      />

      <StackingRulesModal
        v-if="session"
        :open="showRulesModal"
        :rules="session.rules"
        :loading="actionLoading"
        @close="showRulesModal = false"
        @save="handleSaveRules"
      />

      <ConfirmDialog
        :open="confirmAction !== null"
        :title="confirmAction === 'reset' ? 'Reset session racks?' : 'End active session?'"
        :message="
          confirmAction === 'reset'
            ? 'This clears active and completed matches in this session and moves all players back to the Waiting Queue.'
            : 'This closes the live session. You can still view results and stats in Session History.'
        "
        :confirm-label="confirmAction === 'reset' ? 'Reset racks' : 'End session'"
        :loading="actionLoading"
        @cancel="confirmAction = null"
        @confirm="handleConfirmDestructive"
      />
    </div>
  </div>
</template>