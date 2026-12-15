<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowRight,
  Clock,
  LayoutGrid,
  Plus,
  Swords,
  Trophy,
  UserPlus,
  Users,
  Zap,
} from 'lucide-vue-next'
import DashboardPlayerTable from '@/components/dashboard/DashboardPlayerTable.vue'
import LeaderboardCard from '@/components/players/LeaderboardCard.vue'
import PlayerFormModal from '@/components/players/PlayerFormModal.vue'
import PlayerProfileModal from '@/components/players/PlayerProfileModal.vue'
import CreateSessionModal from '@/components/sessions/CreateSessionModal.vue'
import { useAuthStore } from '@/stores/auth'
import { useMatchmakingStore } from '@/stores/matchmaking'
import { usePlayersStore } from '@/stores/players'
import { useSessionsStore } from '@/stores/sessions'
import { useOrganizerGuard } from '@/composables/useOrganizerGuard'
import { useToast } from '@/composables/useToast'
import type { LeaderboardEntry, SessionPlayer } from '@/types'
import { calculateWinPercentage } from '@/utils/stats'

const router = useRouter()
const authStore = useAuthStore()
const sessionsStore = useSessionsStore()
const playersStore = usePlayersStore()
const matchmakingStore = useMatchmakingStore()
const { isOrganizer } = useOrganizerGuard()
const toast = useToast()

const showCreateSession = ref(false)
const showAddPlayer = ref(false)
const addingPlayer = ref(false)
const selectedProfilePlayer = ref<SessionPlayer | null>(null)
const mobileTab = ref<'players' | 'leaderboard'>('players')

const activeBundle = computed(() => sessionsStore.activeBundle)
const activeSession = computed(() => activeBundle.value?.session ?? null)
const sessionPlayers = computed(() => activeBundle.value?.players ?? [])

const totalPlayers = computed(() => sessionPlayers.value.length)
const liveCourtsCount = computed(() => matchmakingStore.activeMatches.length)
const availableCourtsCount = computed(() => matchmakingStore.openCourtNumbers.length)
const totalCourtsCount = computed(() => activeSession.value?.numberOfCourts ?? 0)
const gamesPlayedCount = computed(() => matchmakingStore.completedMatches.length)
const playersWaitingCount = computed(() => matchmakingStore.availablePlayers.length)

const canQuickStart = computed(
  () =>
    Boolean(activeSession.value) &&
    isOrganizer.value &&
    activeSession.value?.status !== 'ended' &&
    availableCourtsCount.value > 0 &&
    playersWaitingCount.value >= 4,
)

const leaderboardEntries = computed<LeaderboardEntry[]>(() =>
  sessionPlayers.value.map((p) => ({
    id: p.id,
    name: p.name,
    wins: p.wins,
    losses: p.losses,
    totalGames: p.totalGames,
    winPercentage: calculateWinPercentage(p.wins, p.totalGames),
  })),
)

async function handleQuickAddPlayer(payload: { name: string; alsoSaveToRoster: boolean }) {
  addingPlayer.value = true
  try {
    let savedPlayerId: string | null = null
    if (payload.alsoSaveToRoster && authStore.isRegistered) {
      const existing = playersStore.savedPlayers.find(
        (p) => p.name.toLowerCase() === payload.name.toLowerCase(),
      )
      if (existing) {
        savedPlayerId = existing.id
      } else {
        const saved = await playersStore.addSavedPlayer(payload.name)
        savedPlayerId = saved.id
      }
    }
    await matchmakingStore.addPlayer({
      name: payload.name,
      savedPlayerId,
      isGuestPlayer: !savedPlayerId,
    })
    toast.success('Player added', `${payload.name} joined the Waiting rack.`)
    showAddPlayer.value = false
  } catch (err) {
    toast.error('Could not add player', (err as Error).message)
  } finally {
    addingPlayer.value = false
  }
}

async function handleStartStacking() {
  if (!activeSession.value) {
    showCreateSession.value = true
    return
  }

  try {
    if (activeSession.value.status === 'paused') {
      await sessionsStore.resumeSession()
    }
    if (
      matchmakingStore.openCourtNumbers.length > 0 &&
      matchmakingStore.availablePlayers.length >= 4 &&
      activeSession.value.status !== 'ended'
    ) {
      const created = await matchmakingStore.fillAllOpenCourts()
      toast.success(
        'Courts filled!',
        `Assigned ${created.length} court${created.length === 1 ? '' : 's'}.`,
      )
    }
    router.push('/matchmaking')
  } catch (err) {
    toast.warning('Courts opened', (err as Error).message)
    router.push('/matchmaking')
  }
}

function handleSelectLeaderboardEntry(entry: LeaderboardEntry) {
  const found = sessionPlayers.value.find((p) => p.id === entry.id)
  if (found) selectedProfilePlayer.value = found
}
</script>

<template>
  <div
    class="min-h-screen bg-[#101a2b] text-white selection:bg-lime-300 selection:text-slate-950"
    style="background-image: radial-gradient(#ffffff14 1px, transparent 1px); background-size: 22px 22px;"
  >
    <div class="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <!-- Header -->
      <header class="flex flex-col justify-between gap-4 rounded-[2rem] border border-white/15 bg-[#1b2a40] p-5 shadow-[0_24px_80px_#0007] sm:flex-row sm:items-center sm:p-6">
        <div class="flex min-w-0 items-center gap-3.5">
          <div class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lime-300 text-xl font-black text-slate-950 shadow-[4px_4px_0_#ffffff25]">
            S
          </div>
          <div class="min-w-0">
            <p class="text-[10px] font-black uppercase tracking-[0.28em] text-lime-300">
              STACKUP. · COURTSIDE
            </p>
            <h1 class="mt-1 truncate text-2xl font-black uppercase tracking-tight sm:text-3xl">
              {{ activeSession ? activeSession.sessionName : 'Ready to play?' }}
            </h1>
            <p class="mt-0.5 text-xs font-medium text-slate-400">
              {{ activeSession ? 'Your session at a glance.' : 'Set up a session and get the games moving.' }}
            </p>
          </div>
        </div>

        <div class="flex flex-col gap-2.5 min-[420px]:flex-row min-[420px]:items-center">
          <select
            v-if="activeSession && sessionsStore.sessions.length > 1"
            :value="activeSession.id"
            aria-label="Switch session"
            class="min-w-0 rounded-xl border border-white/15 bg-[#101a2b] px-3.5 py-3 text-xs font-bold text-white outline-none transition focus:border-lime-300"
            @change="sessionsStore.selectSession(($event.target as HTMLSelectElement).value)"
          >
            <option v-for="b in sessionsStore.sessions" :key="b.session.id" :value="b.session.id">
              {{ b.session.sessionName }}
            </option>
          </select>

          <button
            type="button"
            class="inline-flex items-center justify-center gap-2 rounded-xl bg-lime-300 px-5 py-3 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_5px_0_#84a91f] transition hover:translate-y-0.5 hover:bg-lime-200 active:translate-y-[5px] active:shadow-none"
            @click="showCreateSession = true"
          >
            <Plus class="h-4 w-4" />
            <span>New session</span>
          </button>
        </div>
      </header>

      <!-- Loading -->
      <div v-if="sessionsStore.loading" class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div v-for="i in 4" :key="i" class="h-28 animate-pulse rounded-2xl border border-white/10 bg-[#1b2a40]" />
      </div>

      <!-- Empty state -->
      <section
        v-else-if="!activeSession"
        class="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#1b2a40] p-6 shadow-[0_30px_100px_#0008] sm:p-10"
      >
        <div class="pointer-events-none absolute -right-14 -top-20 h-64 w-64 rounded-full border-[32px] border-lime-300/10" />
        <div class="pointer-events-none absolute -bottom-24 -left-14 h-64 w-64 rounded-full bg-sky-400/10 blur-3xl" />

        <div class="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p class="inline-flex items-center gap-2 rounded-full border border-lime-300/25 bg-lime-300/10 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-[0.22em] text-lime-300">
              <span class="h-2 w-2 rounded-full bg-lime-300" />
              <span>Your court is waiting</span>
            </p>
            <h2 class="mt-5 max-w-2xl text-4xl font-black uppercase leading-[0.92] tracking-tight sm:text-6xl">
              No session.<br /><span class="text-lime-300">No problem.</span>
            </h2>
            <p class="mt-5 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
              Create your open-play session, add your players, and choose how you want to stack the next games. You're only a few taps away.
            </p>
            <button
              type="button"
              class="mt-7 inline-flex items-center gap-3 rounded-xl bg-lime-300 px-6 py-4 text-sm font-black uppercase tracking-wider text-slate-950 shadow-[0_6px_0_#84a91f] transition hover:translate-y-1 hover:bg-lime-200 hover:shadow-[0_2px_0_#84a91f] active:translate-y-[6px] active:shadow-none"
              @click="showCreateSession = true"
            >
              <Plus class="h-4 w-4" />
              <span>Create your first session</span>
              <ArrowRight class="h-4 w-4" />
            </button>
          </div>

          <div class="hidden w-60 rotate-2 rounded-2xl border border-white/15 bg-[#101a2b] p-4 shadow-2xl sm:block">
            <p class="text-[10px] font-black uppercase tracking-[0.22em] text-slate-400">The game plan</p>
            <div class="mt-4 space-y-2.5">
              <div class="rounded-xl bg-lime-300 px-3.5 py-2.5 text-xs font-black uppercase tracking-wider text-slate-950">
                01 · Add players
              </div>
              <div class="rounded-xl bg-orange-300 px-3.5 py-2.5 text-xs font-black uppercase tracking-wider text-slate-950">
                02 · Stack teams
              </div>
              <div class="rounded-xl bg-sky-300 px-3.5 py-2.5 text-xs font-black uppercase tracking-wider text-slate-950">
                03 · Play &amp; repeat
              </div>
            </div>
            <Trophy class="ml-auto mt-5 h-9 w-9 text-lime-300" />
          </div>
        </div>
      </section>

      <!-- Active session -->
      <template v-else>
        <!-- Quick actions -->
        <section class="grid gap-3 sm:grid-cols-[1fr_auto]">
          <button
            type="button"
            class="group flex min-h-[76px] items-center justify-between gap-4 rounded-2xl bg-lime-300 px-5 py-4 text-left text-slate-950 shadow-[0_6px_0_#84a91f] transition hover:translate-y-0.5 hover:bg-lime-200 hover:shadow-[0_3px_0_#84a91f] active:translate-y-[6px] active:shadow-none"
            @click="canQuickStart ? handleStartStacking() : router.push('/matchmaking')"
          >
            <span class="flex items-center gap-3.5">
              <span class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-950 text-lime-300">
                <Zap class="h-5 w-5" />
              </span>
              <span>
                <span class="block text-sm font-black uppercase tracking-wider">
                  {{ canQuickStart ? 'Fill courts & play' : 'Open live courts' }}
                </span>
                <span class="mt-0.5 block text-xs font-semibold text-slate-800">
                  {{ canQuickStart ? 'Ready players are waiting. Let’s go.' : 'View courts, matches, and player racks.' }}
                </span>
              </span>
            </span>
            <ArrowRight class="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
          </button>

          <div v-if="isOrganizer && activeSession.status !== 'ended'" class="grid grid-cols-2 gap-2.5 sm:flex">
            <button
              type="button"
              class="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1b2a40] px-4 py-3 text-xs font-black uppercase tracking-wider text-white transition hover:border-lime-300/50 hover:bg-white/10"
              @click="showAddPlayer = true"
            >
              <UserPlus class="h-4 w-4 text-lime-300" />
              <span>Add player</span>
            </button>
            <button
              v-if="canQuickStart"
              type="button"
              class="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1b2a40] px-4 py-3 text-xs font-black uppercase tracking-wider text-white transition hover:border-sky-300/50 hover:bg-white/10"
              @click="router.push('/matchmaking')"
            >
              <Swords class="h-4 w-4 text-sky-300" />
              <span>Courts</span>
            </button>
          </div>
        </section>

        <!-- Session stats -->
        <section class="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <article class="rounded-2xl border border-white/15 bg-[#1b2a40] p-4 shadow-lg sm:p-5">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Courts live</span>
              <LayoutGrid class="h-5 w-5 text-lime-300" />
            </div>
            <p class="mt-4 text-3xl font-black tabular-nums text-white">
              {{ liveCourtsCount }}<span class="text-lg text-slate-500">/{{ totalCourtsCount }}</span>
            </p>
            <p class="mt-1 text-xs font-semibold text-slate-400">
              {{ availableCourtsCount === 0 ? 'All courts full!' : `${availableCourtsCount} open` }}
            </p>
          </article>

          <article class="rounded-2xl border border-white/15 bg-[#1b2a40] p-4 shadow-lg sm:p-5">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Ready to play</span>
              <Clock class="h-5 w-5 text-orange-300" />
            </div>
            <p class="mt-4 text-3xl font-black tabular-nums text-white">{{ playersWaitingCount }}</p>
            <p class="mt-1 text-xs font-semibold text-slate-400">
              {{ playersWaitingCount >= 4 ? 'Ready for a match' : `Need ${4 - playersWaitingCount} more` }}
            </p>
          </article>

          <article class="rounded-2xl border border-white/15 bg-[#1b2a40] p-4 shadow-lg sm:p-5">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Players</span>
              <Users class="h-5 w-5 text-sky-300" />
            </div>
            <p class="mt-4 text-3xl font-black tabular-nums text-white">{{ totalPlayers }}</p>
            <p class="mt-1 text-xs font-semibold text-slate-400">{{ liveCourtsCount * 4 }} on court now</p>
          </article>

          <article class="rounded-2xl border border-white/15 bg-[#1b2a40] p-4 shadow-lg sm:p-5">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Games played</span>
              <Trophy class="h-5 w-5 text-fuchsia-300" />
            </div>
            <p class="mt-4 text-3xl font-black tabular-nums text-white">{{ gamesPlayedCount }}</p>
            <p class="mt-1 text-xs font-semibold text-slate-400">Round {{ activeSession.currentRound }}</p>
          </article>
        </section>

        <!-- Mobile tabs -->
        <div class="grid grid-cols-2 rounded-xl border border-white/15 bg-[#1b2a40] p-1 lg:hidden">
          <button
            type="button"
            class="flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-xs font-black uppercase tracking-wider transition"
            :class="mobileTab === 'players' ? 'bg-lime-300 text-slate-950' : 'text-slate-400'"
            @click="mobileTab = 'players'"
          >
            <Users class="h-4 w-4" />
            <span>Players ({{ totalPlayers }})</span>
          </button>
          <button
            type="button"
            class="flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-xs font-black uppercase tracking-wider transition"
            :class="mobileTab === 'leaderboard' ? 'bg-lime-300 text-slate-950' : 'text-slate-400'"
            @click="mobileTab = 'leaderboard'"
          >
            <Trophy class="h-4 w-4" />
            <span>Top players</span>
          </button>
        </div>

        <!-- Player list and leaderboard -->
        <section class="grid grid-cols-1 items-start gap-5 lg:grid-cols-5">
          <div class="min-w-0 lg:col-span-3" :class="mobileTab === 'players' ? 'block' : 'hidden lg:block'">
            <div class="mb-3 flex items-center justify-between">
              <div>
                <p class="text-[10px] font-black uppercase tracking-[0.22em] text-lime-300">Who's in?</p>
                <h2 class="mt-1 text-xl font-black uppercase tracking-tight">Player lineup</h2>
              </div>
              <span class="rounded-full border border-white/15 bg-[#1b2a40] px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-300">
                {{ totalPlayers }} players
              </span>
            </div>
            <div class="overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#1b2a40] shadow-xl">
              <DashboardPlayerTable
                :players="sessionPlayers"
                @select-player="selectedProfilePlayer = $event"
              />
            </div>
          </div>

          <div class="min-w-0 lg:col-span-2" :class="mobileTab === 'leaderboard' ? 'block' : 'hidden lg:block'">
            <div class="mb-3">
              <p class="text-[10px] font-black uppercase tracking-[0.22em] text-orange-300">Friendly rivalry</p>
              <h2 class="mt-1 text-xl font-black uppercase tracking-tight">Leaderboard</h2>
            </div>
            <div class="overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#1b2a40] shadow-xl">
              <LeaderboardCard
                title="Top Players"
                :entries="leaderboardEntries"
                @select="handleSelectLeaderboardEntry"
              />
            </div>
          </div>
        </section>
      </template>

      <!-- Modals -->
      <CreateSessionModal :open="showCreateSession" @close="showCreateSession = false" />

      <PlayerFormModal
        :open="showAddPlayer"
        mode="add-session"
        :loading="addingPlayer"
        @close="showAddPlayer = false"
        @submit="handleQuickAddPlayer"
      />

      <PlayerProfileModal
        :open="Boolean(selectedProfilePlayer)"
        :player="selectedProfilePlayer"
        :match-results="activeBundle?.matchResults ?? []"
        :matches="activeBundle?.matches ?? []"
        :players-by-id="matchmakingStore.playersById"
        @close="selectedProfilePlayer = null"
      />
    </div>
  </div>
</template>