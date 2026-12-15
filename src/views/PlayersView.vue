<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart2,
  BookmarkPlus,
  Edit3,
  MoreHorizontal,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-vue-next'
import AppButton from '@/components/common/AppButton.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import PlayerFormModal from '@/components/players/PlayerFormModal.vue'
import AddSavedPlayersModal from '@/components/players/AddSavedPlayersModal.vue'
import PlayerProfileModal from '@/components/players/PlayerProfileModal.vue'
import LeaderboardCard from '@/components/players/LeaderboardCard.vue'
import SwitchPlayersModal from '@/components/matchmaking/SwitchPlayersModal.vue'
import CreateSessionModal from '@/components/sessions/CreateSessionModal.vue'
import { useAuthStore } from '@/stores/auth'
import { useMatchmakingStore } from '@/stores/matchmaking'
import { usePlayersStore } from '@/stores/players'
import { useSessionsStore } from '@/stores/sessions'
import { useOrganizerGuard } from '@/composables/useOrganizerGuard'
import { useToast } from '@/composables/useToast'
import {
  DEFAULT_SKILL_RATING,
  type LeaderboardEntry,
  type SavedPlayer,
  type SessionPlayer,
  type StackType,
} from '@/types'
import { calculateWinPercentage, formatWinPercentage } from '@/utils/stats'

const router = useRouter()
const authStore = useAuthStore()
const playersStore = usePlayersStore()
const sessionsStore = useSessionsStore()
const matchmakingStore = useMatchmakingStore()
const { isOrganizer } = useOrganizerGuard()
const toast = useToast()

const activeTab = ref<'session' | 'saved' | 'leaderboard'>('session')
const searchQuery = ref('')
const statusFilter = ref<'all' | SessionPlayer['currentStatus']>('all')
const openMenuPlayerId = ref<string | null>(null)

const showCreateSession = ref(false)
const showAddSavedToSession = ref(false)
const showSwitchModal = ref(false)
const switchPreselectedId = ref<string | null>(null)

const playerModalState = ref<{
  open: boolean
  mode: 'add-session' | 'edit-session' | 'add-saved' | 'edit-saved'
  targetId?: string
  initialName?: string
  initialSkillRating?: number
}>({ open: false, mode: 'add-session' })
const savingPlayer = ref(false)

const deleteConfirm = ref<{
  open: boolean
  scope: 'session' | 'saved'
  id: string
  name: string
}>({ open: false, scope: 'session', id: '', name: '' })

const profilePlayer = ref<{
  id: string
  name: string
  wins: number
  losses: number
  totalGames: number
} | null>(null)

function closeMenus() {
  openMenuPlayerId.value = null
}

onMounted(() => {
  document.addEventListener('click', closeMenus)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', closeMenus)
})

const activeBundle = computed(() => sessionsStore.activeBundle)
const sessionPlayers = computed(() => activeBundle.value?.players ?? [])

const statusFilterOptions: Array<{
  key: 'all' | SessionPlayer['currentStatus']
  label: string
  dot?: string
}> = [
  { key: 'all', label: 'All' },
  { key: 'Playing', label: 'On Court', dot: 'bg-sky-400' },
  { key: 'Winners', label: 'Winners', dot: 'bg-lime-300' },
  { key: 'Waiting', label: 'Waiting', dot: 'bg-orange-300' },
  { key: 'Losers', label: 'Losers', dot: 'bg-rose-400' },
  { key: 'Inactive', label: 'Sitting Out', dot: 'bg-slate-400' },
]

const filteredSessionPlayers = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return sessionPlayers.value.filter((p) => {
    const matchesQuery = !q || p.name.toLowerCase().includes(q)
    const matchesStatus = statusFilter.value === 'all' || p.currentStatus === statusFilter.value
    return matchesQuery && matchesStatus
  })
})

const filteredSavedPlayers = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return playersStore.sortedSavedPlayers.filter((p) => !q || p.name.toLowerCase().includes(q))
})

const sessionLeaderboard = computed<LeaderboardEntry[]>(() =>
  sessionPlayers.value.map((p) => ({
    id: p.id,
    name: p.name,
    wins: p.wins,
    losses: p.losses,
    totalGames: p.totalGames,
    winPercentage: calculateWinPercentage(p.wins, p.totalGames),
  })),
)

const lifetimeLeaderboard = computed<LeaderboardEntry[]>(() =>
  playersStore.savedPlayers.map((p) => ({
    id: p.id,
    name: p.name,
    wins: p.wins,
    losses: p.losses,
    totalGames: p.totalGames,
    winPercentage: calculateWinPercentage(p.wins, p.totalGames),
  })),
)

const savedAvatarColors = [
  'bg-lime-300 text-slate-950',
  'bg-sky-300 text-slate-950',
  'bg-orange-300 text-slate-950',
  'bg-fuchsia-300 text-slate-950',
  'bg-amber-300 text-slate-950',
  'bg-emerald-300 text-slate-950',
]

function avatarColorForName(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % savedAvatarColors.length
  }
  return savedAvatarColors[Math.abs(hash) % savedAvatarColors.length]
}

function playerInitials(name: string) {
  const trimmed = name.trim()
  if (!trimmed) return '?'
  const parts = trimmed.split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase()
}

function statusTheme(status: SessionPlayer['currentStatus']) {
  switch (status) {
    case 'Playing':
      return {
        avatar: 'bg-sky-300 text-slate-950',
        strip: 'bg-sky-300',
        pill: 'bg-sky-300/15 text-sky-300 border-sky-300/30',
        dot: 'bg-sky-300',
        label: 'On Court',
      }
    case 'Winners':
      return {
        avatar: 'bg-lime-300 text-slate-950',
        strip: 'bg-lime-300',
        pill: 'bg-lime-300/15 text-lime-300 border-lime-300/30',
        dot: 'bg-lime-300',
        label: 'Winners',
      }
    case 'Losers':
      return {
        avatar: 'bg-rose-400 text-slate-950',
        strip: 'bg-rose-400',
        pill: 'bg-rose-400/15 text-rose-300 border-rose-400/30',
        dot: 'bg-rose-400',
        label: 'Losers',
      }
    case 'Waiting':
      return {
        avatar: 'bg-orange-300 text-slate-950',
        strip: 'bg-orange-300',
        pill: 'bg-orange-300/15 text-orange-300 border-orange-300/30',
        dot: 'bg-orange-300',
        label: 'Waiting',
      }
    default:
      return {
        avatar: 'bg-white/15 text-slate-300',
        strip: 'bg-slate-500',
        pill: 'bg-white/5 text-slate-400 border-white/10',
        dot: 'bg-slate-400',
        label: 'Sitting Out',
      }
  }
}

function otherStacksFor(currentStack: StackType): Array<{ key: StackType; label: string }> {
  const all: Array<{ key: StackType; label: string }> = [
    { key: 'winners', label: 'Winners' },
    { key: 'waiting', label: 'Waiting' },
    { key: 'losers', label: 'Losers' },
  ]
  return all.filter((s) => s.key !== currentStack)
}

function togglePlayerMenu(playerId: string) {
  openMenuPlayerId.value = openMenuPlayerId.value === playerId ? null : playerId
}

function openAddSessionPlayer() {
  playerModalState.value = {
    open: true,
    mode: 'add-session',
    initialName: '',
    initialSkillRating: DEFAULT_SKILL_RATING,
  }
}

function openEditSessionPlayer(player: SessionPlayer) {
  playerModalState.value = {
    open: true,
    mode: 'edit-session',
    targetId: player.id,
    initialName: player.name,
    initialSkillRating: player.skillRating ?? DEFAULT_SKILL_RATING,
  }
}

function openAddSavedPlayer() {
  playerModalState.value = {
    open: true,
    mode: 'add-saved',
    initialName: '',
    initialSkillRating: DEFAULT_SKILL_RATING,
  }
}

function openEditSavedPlayer(player: SavedPlayer) {
  playerModalState.value = {
    open: true,
    mode: 'edit-saved',
    targetId: player.id,
    initialName: player.name,
    initialSkillRating: player.skillRating ?? DEFAULT_SKILL_RATING,
  }
}

async function handlePlayerFormSubmit(payload: {
  name: string
  skillRating: number
  alsoSaveToRoster: boolean
}) {
  savingPlayer.value = true
  try {
    const mode = playerModalState.value.mode
    if (mode === 'add-session') {
      let savedPlayerId: string | null = null
      if (payload.alsoSaveToRoster && authStore.isRegistered) {
        const existing = playersStore.savedPlayers.find(
          (p) => p.name.toLowerCase() === payload.name.toLowerCase(),
        )
        if (existing) {
          savedPlayerId = existing.id
        } else {
          const created = await playersStore.addSavedPlayer(payload.name, payload.skillRating)
          savedPlayerId = created.id
        }
      }
      await matchmakingStore.addPlayer({
        name: payload.name,
        skillRating: payload.skillRating,
        savedPlayerId,
        isGuestPlayer: !savedPlayerId,
      })
      toast.success('Player added to session', payload.name)
    } else if (mode === 'edit-session' && playerModalState.value.targetId) {
      await sessionsStore.renameSessionPlayer(
        playerModalState.value.targetId,
        payload.name,
        payload.skillRating,
      )
      toast.success('Player updated', payload.name)
    } else if (mode === 'add-saved') {
      await playersStore.addSavedPlayer(payload.name, payload.skillRating)
      toast.success('Saved player created', payload.name)
    } else if (mode === 'edit-saved' && playerModalState.value.targetId) {
      await playersStore.renameSavedPlayer(
        playerModalState.value.targetId,
        payload.name,
        payload.skillRating,
      )
      toast.success('Saved player updated', payload.name)
    }
    playerModalState.value.open = false
  } catch (err) {
    toast.error('Action failed', (err as Error).message)
  } finally {
    savingPlayer.value = false
  }
}

async function handleAddSavedPlayersToSession(chosen: SavedPlayer[]) {
  let added = 0
  for (const sp of chosen) {
    try {
      await matchmakingStore.addPlayer({
        name: sp.name,
        skillRating: sp.skillRating,
        savedPlayerId: sp.id,
        isGuestPlayer: false,
      })
      added++
    } catch {
      // skip duplicates gracefully
    }
  }
  showAddSavedToSession.value = false
  if (added > 0) {
    toast.success(`Added ${added} player${added === 1 ? '' : 's'} to session`)
  }
}

async function handleMoveStack(playerId: string, stack: StackType) {
  try {
    await matchmakingStore.moveToStack(playerId, stack)
    toast.success('Player moved', `Moved to ${stack} rack.`)
  } catch (err) {
    toast.error('Cannot move player', (err as Error).message)
  }
}

async function handleToggleActive(player: SessionPlayer) {
  try {
    if (player.currentStatus === 'Inactive') {
      await matchmakingStore.activatePlayer(player.id)
      toast.success('Player rejoined', `${player.name} returned to Waiting rack.`)
    } else {
      await matchmakingStore.deactivatePlayer(player.id)
      toast.info('Sitting out', `${player.name} paused from active rotation.`)
    }
  } catch (err) {
    toast.error('Update failed', (err as Error).message)
  }
}

async function handleConfirmDelete() {
  try {
    if (deleteConfirm.value.scope === 'session') {
      await matchmakingStore.removePlayer(deleteConfirm.value.id)
      toast.info('Player removed from session', deleteConfirm.value.name)
    } else {
      await playersStore.removeSavedPlayer(deleteConfirm.value.id)
      toast.info('Saved player deleted', deleteConfirm.value.name)
    }
  } catch (err) {
    toast.error('Cannot remove player', (err as Error).message)
  } finally {
    deleteConfirm.value.open = false
  }
}

async function handleSwitchPlayers(payload: { playerAId: string; playerBId: string }) {
  try {
    await matchmakingStore.switchPlayers(payload.playerAId, payload.playerBId)
    toast.success('Players switched!')
    showSwitchModal.value = false
  } catch (err) {
    toast.error('Switch failed', (err as Error).message)
  }
}
</script>

<template>
  <div
    class="min-h-screen bg-[#101a2b] text-white selection:bg-lime-300 selection:text-slate-950"
    style="background-image: radial-gradient(#ffffff14 1px, transparent 1px); background-size: 22px 22px;"
  >
    <div class="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <!-- Page heading banner -->
      <section class="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#1b2a40] p-6 shadow-[0_24px_80px_#0007] sm:p-8">
        <div class="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-lime-300/10 blur-3xl" />
        <div class="pointer-events-none absolute -bottom-24 -left-20 h-60 w-60 rounded-full bg-sky-400/10 blur-3xl" />

        <div class="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div class="min-w-0">
            <div class="mb-2 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-lime-300">
              <Users class="h-3.5 w-3.5" />
              <span>The lineup</span>
            </div>
            <h1 class="text-4xl font-black uppercase leading-[0.92] tracking-tight sm:text-6xl">
              Players<span class="text-lime-300">.</span>
            </h1>
            <p class="mt-2.5 max-w-lg text-sm leading-6 text-slate-300 sm:text-base">
              Manage tonight's crew, keep your regulars close, and see who's on a winning run.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <button
              v-if="activeTab === 'session' && activeBundle && isOrganizer && authStore.isRegistered && playersStore.savedPlayers.length > 0"
              type="button"
              class="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-xs font-black uppercase tracking-wider text-white transition hover:border-sky-300/50 hover:bg-white/15"
              @click="showAddSavedToSession = true"
            >
              <BookmarkPlus class="h-4 w-4 text-sky-300" />
              <span>From Roster</span>
            </button>

            <button
              v-if="activeTab === 'session' && activeBundle && isOrganizer"
              type="button"
              class="inline-flex items-center gap-2 rounded-xl bg-lime-300 px-5 py-3 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_5px_0_#84a91f] transition hover:translate-y-0.5 hover:bg-lime-200 active:translate-y-[5px] active:shadow-none"
              @click="openAddSessionPlayer"
            >
              <UserPlus class="h-4 w-4" />
              <span>Add Player</span>
            </button>

            <button
              v-if="activeTab === 'saved' && authStore.isRegistered"
              type="button"
              class="inline-flex items-center gap-2 rounded-xl bg-lime-300 px-5 py-3 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_5px_0_#84a91f] transition hover:translate-y-0.5 hover:bg-lime-200 active:translate-y-[5px] active:shadow-none"
              @click="openAddSavedPlayer"
            >
              <Plus class="h-4 w-4" />
              <span>Add Regular</span>
            </button>
          </div>
        </div>

        <div class="relative mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
          <div>
            <p class="text-[10px] font-black uppercase tracking-[0.22em] text-slate-400">Session</p>
            <p class="mt-1 text-2xl font-black tabular-nums text-white">
              {{ sessionPlayers.length }}
              <span class="ml-1 text-xs font-bold uppercase tracking-wider text-slate-400">players</span>
            </p>
          </div>
          <div class="border-l border-white/10 pl-4">
            <p class="text-[10px] font-black uppercase tracking-[0.22em] text-slate-400">Regulars</p>
            <p class="mt-1 text-2xl font-black tabular-nums text-sky-300">
              {{ playersStore.savedPlayers.length }}
              <span class="ml-1 text-xs font-bold uppercase tracking-wider text-slate-400">saved</span>
            </p>
          </div>
          <div class="border-l border-white/10 pl-4">
            <p class="text-[10px] font-black uppercase tracking-[0.22em] text-slate-400">View</p>
            <p class="mt-1 text-2xl font-black uppercase text-lime-300">
              {{ activeTab === 'session' ? 'Live' : activeTab === 'saved' ? 'Roster' : 'Ranks' }}
            </p>
          </div>
        </div>
      </section>

      <!-- Navigation Tabs -->
      <div class="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-[#1b2a40] p-1.5 sm:inline-flex">
        <button
          type="button"
          class="flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black uppercase tracking-wider transition sm:min-w-[140px]"
          :class="activeTab === 'session' ? 'bg-lime-300 text-slate-950 shadow-sm' : 'text-slate-300 hover:bg-white/5 hover:text-white'"
          @click="activeTab = 'session'"
        >
          <Users class="h-4 w-4" />
          <span>Session</span>
          <span
            class="rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums"
            :class="activeTab === 'session' ? 'bg-slate-950 text-lime-300' : 'bg-white/10 text-slate-300'"
          >
            {{ sessionPlayers.length }}
          </span>
        </button>

        <button
          type="button"
          class="flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black uppercase tracking-wider transition sm:min-w-[140px]"
          :class="activeTab === 'saved' ? 'bg-sky-300 text-slate-950 shadow-sm' : 'text-slate-300 hover:bg-white/5 hover:text-white'"
          @click="activeTab = 'saved'"
        >
          <BookmarkPlus class="h-4 w-4" />
          <span>Roster</span>
          <span
            class="rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums"
            :class="activeTab === 'saved' ? 'bg-slate-950 text-sky-300' : 'bg-white/10 text-slate-300'"
          >
            {{ playersStore.savedPlayers.length }}
          </span>
        </button>

        <button
          type="button"
          class="flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black uppercase tracking-wider transition sm:min-w-[140px]"
          :class="activeTab === 'leaderboard' ? 'bg-orange-300 text-slate-950 shadow-sm' : 'text-slate-300 hover:bg-white/5 hover:text-white'"
          @click="activeTab = 'leaderboard'"
        >
          <Trophy class="h-4 w-4" />
          <span>Ranks</span>
        </button>
      </div>

      <!-- Search and Status Filters -->
      <section v-if="activeTab !== 'leaderboard'" class="space-y-3">
        <div class="relative">
          <Search class="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search players by name..."
            class="w-full rounded-2xl border border-white/15 bg-[#1b2a40] py-3.5 pl-11 pr-4 text-sm font-bold text-white outline-none transition placeholder:font-medium placeholder:text-slate-400 focus:border-lime-300 focus:ring-4 focus:ring-lime-300/15"
          />
        </div>

        <div
          v-if="activeTab === 'session' && activeBundle && sessionPlayers.length > 0"
          class="flex gap-2 overflow-x-auto pb-1"
        >
          <button
            v-for="opt in statusFilterOptions"
            :key="opt.key"
            type="button"
            class="inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-[11px] font-black uppercase tracking-wider transition"
            :class="
              statusFilter === opt.key
                ? 'border-lime-300 bg-lime-300 text-slate-950'
                : 'border-white/10 bg-[#1b2a40] text-slate-300 hover:border-white/25 hover:text-white'
            "
            @click="statusFilter = opt.key"
          >
            <span v-if="opt.dot" class="h-2 w-2 rounded-full" :class="statusFilter === opt.key ? 'bg-slate-950' : opt.dot" />
            <span>{{ opt.label }}</span>
          </button>
        </div>
      </section>

      <!-- Active Session Lineup -->
      <template v-if="activeTab === 'session'">
        <section
          v-if="!activeBundle"
          class="rounded-[2rem] border border-white/15 bg-[#1b2a40] p-6 shadow-[0_24px_80px_#0007] sm:p-10"
        >
          <div class="rounded-[1.5rem] border border-dashed border-white/20 bg-[#101a2b]/60 px-6 py-12 text-center">
            <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-lime-300 text-slate-950 shadow-[4px_4px_0_#ffffff25]">
              <Users class="h-7 w-7" />
            </div>
            <p class="text-[10px] font-black uppercase tracking-[0.25em] text-lime-300">Ready when you are</p>
            <h2 class="mt-2 text-2xl font-black uppercase tracking-tight text-white">No active session yet</h2>
            <p class="mx-auto mt-2 max-w-sm text-sm text-slate-300">
              Create an open-play session first, then bring your players onto the court.
            </p>
            <div class="mt-6 flex justify-center">
              <button
                type="button"
                class="inline-flex items-center gap-2 rounded-xl bg-lime-300 px-6 py-3.5 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_6px_0_#84a91f] transition hover:translate-y-0.5 hover:bg-lime-200 active:translate-y-[6px] active:shadow-none"
                @click="showCreateSession = true"
              >
                <Plus class="h-4 w-4" />
                <span>Create Session</span>
              </button>
            </div>
          </div>
        </section>

        <section
          v-else-if="filteredSessionPlayers.length === 0"
          class="rounded-[2rem] border border-dashed border-white/20 bg-[#1b2a40] px-6 py-12 text-center"
        >
          <div class="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-lime-300/15 text-lime-300">
            <Sparkles class="h-7 w-7" />
          </div>
          <h3 class="text-xl font-black uppercase tracking-tight text-white">
            {{ sessionPlayers.length === 0 ? 'Build your lineup.' : 'No players found.' }}
          </h3>
          <p class="mx-auto mt-1 max-w-sm text-sm text-slate-400">
            {{
              sessionPlayers.length === 0
                ? 'Add at least four players to fill your first court.'
                : 'Try a different name or status filter.'
            }}
          </p>
          <div v-if="sessionPlayers.length === 0 && isOrganizer" class="mt-6 flex justify-center">
            <button
              type="button"
              class="inline-flex items-center gap-2 rounded-xl bg-lime-300 px-5 py-3 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_5px_0_#84a91f] transition hover:translate-y-0.5 hover:bg-lime-200"
              @click="openAddSessionPlayer"
            >
              <UserPlus class="h-4 w-4" />
              <span>Add First Player</span>
            </button>
          </div>
        </section>

        <section v-else class="space-y-4">
          <div class="flex items-center justify-between px-1">
            <div>
              <p class="text-[10px] font-black uppercase tracking-[0.25em] text-lime-300">TONIGHT'S LINEUP</p>
              <h2 class="text-xl font-black uppercase tracking-tight text-white sm:text-2xl">
                On the roster <span class="text-slate-400">({{ filteredSessionPlayers.length }})</span>
              </h2>
            </div>
            <span class="rounded-full border border-lime-300/30 bg-lime-300/10 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-lime-300">
              Live session
            </span>
          </div>

          <div class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            <article
              v-for="player in filteredSessionPlayers"
              :key="player.id"
              class="group relative flex min-w-0 items-center gap-3.5 overflow-visible rounded-2xl border border-white/15 bg-[#1b2a40] p-4 shadow-lg transition hover:-translate-y-0.5 hover:border-white/30"
            >
              <span
                class="absolute bottom-3.5 left-0 top-3.5 w-1 rounded-r-full"
                :class="statusTheme(player.currentStatus).strip"
              />

              <button
                type="button"
                class="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                @click="profilePlayer = player"
              >
                <span
                  class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xs font-black shadow-md"
                  :class="statusTheme(player.currentStatus).avatar"
                >
                  {{ playerInitials(player.name) }}
                </span>

                <span class="min-w-0 flex-1">
                  <span class="flex items-center gap-2">
                    <span class="truncate text-sm font-black uppercase tracking-tight text-white">
                      {{ player.name }}
                    </span>
                    <span
                      v-if="player.isGuestPlayer"
                      class="shrink-0 rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-300"
                    >
                      Guest
                    </span>
                  </span>

                  <span class="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-wider leading-none"
                      :class="statusTheme(player.currentStatus).pill"
                    >
                      <span class="h-1.5 w-1.5 rounded-full" :class="statusTheme(player.currentStatus).dot" />
                      {{ statusTheme(player.currentStatus).label }}
                    </span>
                    <span class="rounded-full border border-fuchsia-300/25 bg-fuchsia-300/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider leading-none text-fuchsia-300">
                      Skill {{ (player.skillRating ?? DEFAULT_SKILL_RATING).toFixed(2) }}
                    </span>
                  </span>

                  <span class="mt-2 block text-[11px] font-bold text-slate-400">
                    <template v-if="player.totalGames > 0">
                      <span class="text-lime-300">{{ player.wins }}W</span>
                      ·
                      <span class="text-rose-400">{{ player.losses }}L</span>
                      · {{ formatWinPercentage(player.wins, player.totalGames) }} win rate
                    </template>
                    <template v-else>New to the lineup</template>
                  </span>
                </span>
              </button>

              <div v-if="isOrganizer" class="relative shrink-0">
                <button
                  type="button"
                  title="Player options"
                  class="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:border-white/25 hover:bg-white/10 hover:text-white"
                  :class="openMenuPlayerId === player.id ? 'border-lime-300/50 bg-white/10 text-lime-300' : ''"
                  @click.stop="togglePlayerMenu(player.id)"
                >
                  <MoreHorizontal class="h-5 w-5" />
                </button>

                <div
                  v-if="openMenuPlayerId === player.id"
                  class="absolute right-0 z-30 mt-2 w-52 overflow-hidden rounded-2xl border border-white/15 bg-[#101a2b] py-1.5 shadow-2xl"
                  @click.stop
                >
                  <button
                    type="button"
                    class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-bold text-slate-200 transition hover:bg-white/10"
                    @click="() => { closeMenus(); profilePlayer = player }"
                  >
                    <BarChart2 class="h-4 w-4 text-sky-300" />
                    <span>View Stats</span>
                  </button>

                  <template v-if="player.currentStatus !== 'Playing' && player.currentStatus !== 'Inactive'">
                    <div class="my-1 border-t border-white/10" />
                    <button
                      v-for="dest in otherStacksFor(player.currentStack)"
                      :key="dest.key"
                      type="button"
                      class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-bold text-slate-200 transition hover:bg-white/10"
                      @click="() => { closeMenus(); handleMoveStack(player.id, dest.key) }"
                    >
                      <ArrowRight class="h-4 w-4 text-lime-300" />
                      <span>Move to {{ dest.label }}</span>
                    </button>
                  </template>

                  <div class="my-1 border-t border-white/10" />

                  <button
                    v-if="player.currentStatus !== 'Inactive'"
                    type="button"
                    class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-bold text-slate-200 transition hover:bg-white/10"
                    @click="() => { closeMenus(); switchPreselectedId = player.id; showSwitchModal = true }"
                  >
                    <ArrowLeftRight class="h-4 w-4 text-sky-300" />
                    <span>Swap Player</span>
                  </button>

                  <button
                    type="button"
                    class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-bold text-slate-200 transition hover:bg-white/10"
                    @click="() => { closeMenus(); openEditSessionPlayer(player) }"
                  >
                    <Edit3 class="h-4 w-4 text-orange-300" />
                    <span>Rename</span>
                  </button>

                  <button
                    type="button"
                    class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-bold text-slate-200 transition hover:bg-white/10"
                    @click="() => { closeMenus(); handleToggleActive(player) }"
                  >
                    <UserCheck v-if="player.currentStatus === 'Inactive'" class="h-4 w-4 text-lime-300" />
                    <UserMinus v-else class="h-4 w-4 text-orange-300" />
                    <span>{{ player.currentStatus === 'Inactive' ? 'Rejoin Queue' : 'Sit Out' }}</span>
                  </button>

                  <div class="my-1 border-t border-white/10" />

                  <button
                    type="button"
                    class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-bold text-rose-300 transition hover:bg-rose-400/10"
                    @click="() => { closeMenus(); deleteConfirm = { open: true, scope: 'session', id: player.id, name: player.name } }"
                  >
                    <Trash2 class="h-4 w-4" />
                    <span>Remove Player</span>
                  </button>
                </div>
              </div>
            </article>
          </div>
        </section>
      </template>

      <!-- Saved Roster -->
      <template v-else-if="activeTab === 'saved'">
        <section
          v-if="!authStore.isRegistered"
          class="rounded-[2rem] border border-white/15 bg-[#1b2a40] px-6 py-12 text-center shadow-xl"
        >
          <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-300 text-slate-950 shadow-[4px_4px_0_#ffffff25]">
            <BookmarkPlus class="h-7 w-7" />
          </div>
          <p class="text-[10px] font-black uppercase tracking-[0.25em] text-sky-300">Your regular crew</p>
          <h3 class="mt-2 text-2xl font-black uppercase tracking-tight text-white">Keep your crew close.</h3>
          <p class="mx-auto mt-2 max-w-sm text-sm text-slate-300">
            Create a free account to save regulars, add them to future sessions in one tap, and track lifetime wins.
          </p>
          <div class="mt-6 flex justify-center">
            <AppButton variant="winner" size="md" @click="router.push('/register')">
              <Plus class="h-4 w-4" />
              <span>Create Free Account</span>
            </AppButton>
          </div>
        </section>

        <section
          v-else-if="filteredSavedPlayers.length === 0"
          class="rounded-[2rem] border border-dashed border-white/20 bg-[#1b2a40] px-6 py-12 text-center"
        >
          <div class="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-300/15 text-sky-300">
            <BookmarkPlus class="h-7 w-7" />
          </div>
          <h3 class="text-xl font-black uppercase tracking-tight text-white">
            {{ playersStore.savedPlayers.length === 0 ? 'No regulars saved yet.' : 'No players found.' }}
          </h3>
          <p class="mx-auto mt-1 max-w-sm text-sm text-slate-400">
            Save your regular pickleball crew and bring them into your next session in seconds.
          </p>
          <div v-if="playersStore.savedPlayers.length === 0" class="mt-6 flex justify-center">
            <button
              type="button"
              class="inline-flex items-center gap-2 rounded-xl bg-lime-300 px-5 py-3 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_5px_0_#84a91f] transition hover:translate-y-0.5 hover:bg-lime-200"
              @click="openAddSavedPlayer"
            >
              <Plus class="h-4 w-4" />
              <span>Add First Regular</span>
            </button>
          </div>
        </section>

        <section v-else class="space-y-4">
          <div class="px-1">
            <p class="text-[10px] font-black uppercase tracking-[0.25em] text-sky-300">SAVED PLAYERS</p>
            <h2 class="text-xl font-black uppercase tracking-tight text-white sm:text-2xl">
              Your regular crew <span class="text-slate-400">({{ filteredSavedPlayers.length }})</span>
            </h2>
          </div>

          <div class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            <article
              v-for="sp in filteredSavedPlayers"
              :key="sp.id"
              class="flex min-w-0 items-center gap-3.5 rounded-2xl border border-white/15 bg-[#1b2a40] p-4 shadow-lg transition hover:-translate-y-0.5 hover:border-white/30"
            >
              <button
                type="button"
                class="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                @click="profilePlayer = sp"
              >
                <span
                  class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xs font-black shadow-md"
                  :class="avatarColorForName(sp.name)"
                >
                  {{ playerInitials(sp.name) }}
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm font-black uppercase tracking-tight text-white">
                    {{ sp.name }}
                  </span>
                  <span class="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span class="rounded-full border border-sky-300/25 bg-sky-300/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-sky-300">
                      Skill {{ (sp.skillRating ?? DEFAULT_SKILL_RATING).toFixed(2) }}
                    </span>
                    <span v-if="sp.totalGames > 0" class="text-[11px] font-bold text-slate-400">
                      <span class="text-lime-300">{{ sp.wins }}W</span>
                      ·
                      <span class="text-rose-400">{{ sp.losses }}L</span>
                      · {{ formatWinPercentage(sp.wins, sp.totalGames) }}
                    </span>
                    <span v-else class="text-[11px] font-bold text-slate-500">No games yet</span>
                  </span>
                </span>
              </button>

              <div class="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  title="Rename player"
                  class="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:border-white/25 hover:bg-white/10 hover:text-white"
                  @click="openEditSavedPlayer(sp)"
                >
                  <Edit3 class="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Delete saved player"
                  class="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:border-rose-400/40 hover:bg-rose-400/10 hover:text-rose-300"
                  @click="deleteConfirm = { open: true, scope: 'saved', id: sp.id, name: sp.name }"
                >
                  <Trash2 class="h-4 w-4" />
                </button>
              </div>
            </article>
          </div>
        </section>
      </template>

      <!-- Leaderboards -->
      <template v-else>
        <div class="px-1">
          <p class="text-[10px] font-black uppercase tracking-[0.25em] text-orange-300">THE SCOREBOARD</p>
          <h2 class="text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
            Who's on top<span class="text-lime-300">?</span>
          </h2>
        </div>

        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <LeaderboardCard
            title="Session Top Players"
            :entries="sessionLeaderboard"
            class="rounded-[1.75rem] border border-white/15 bg-[#1b2a40] p-5 shadow-xl"
            @select="(entry) => { const found = sessionPlayers.find((p) => p.id === entry.id); if (found) profilePlayer = found }"
          />
          <LeaderboardCard
            v-if="authStore.isRegistered"
            title="All-Time Top Players"
            :entries="lifetimeLeaderboard"
            class="rounded-[1.75rem] border border-white/15 bg-[#1b2a40] p-5 shadow-xl"
            @select="(entry) => { profilePlayer = entry }"
          />
        </div>
      </template>

      <!-- Existing workflows and dialogs -->
      <PlayerFormModal
        :open="playerModalState.open"
        :mode="playerModalState.mode"
        :initial-name="playerModalState.initialName"
        :initial-skill-rating="playerModalState.initialSkillRating"
        :loading="savingPlayer"
        @close="playerModalState.open = false"
        @submit="handlePlayerFormSubmit"
      />
      <AddSavedPlayersModal
        :open="showAddSavedToSession"
        :saved-players="playersStore.sortedSavedPlayers"
        :existing-session-player-names="sessionPlayers.map((p) => p.name)"
        @close="showAddSavedToSession = false"
        @confirm="handleAddSavedPlayersToSession"
      />
      <SwitchPlayersModal
        :open="showSwitchModal"
        :players="sessionPlayers"
        :preselected-player-id="switchPreselectedId"
        @close="showSwitchModal = false"
        @confirm="handleSwitchPlayers"
      />
      <PlayerProfileModal
        :open="Boolean(profilePlayer)"
        :player="profilePlayer"
        :match-results="activeBundle?.matchResults ?? []"
        :matches="activeBundle?.matches ?? []"
        :players-by-id="matchmakingStore.playersById"
        @close="profilePlayer = null"
      />
      <CreateSessionModal :open="showCreateSession" @close="showCreateSession = false" />
      <ConfirmDialog
        :open="deleteConfirm.open"
        title="Remove Player"
        :message="`Are you sure you want to remove ${deleteConfirm.name}? This action cannot be undone.`"
        confirm-label="Remove"
        danger
        @cancel="deleteConfirm.open = false"
        @confirm="handleConfirmDelete"
      />
    </div>
  </div>
</template>