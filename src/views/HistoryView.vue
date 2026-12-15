<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Calendar,
  CheckCircle2,
  Edit3,
  History as HistoryIcon,
  Plus,
  Trash2,
  Trophy,
} from 'lucide-vue-next'
import AppButton from '@/components/common/AppButton.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import EditResultModal from '@/components/matchmaking/EditResultModal.vue'
import CreateSessionModal from '@/components/sessions/CreateSessionModal.vue'
import { useAuthStore } from '@/stores/auth'
import { useMatchmakingStore } from '@/stores/matchmaking'
import { useSessionsStore } from '@/stores/sessions'
import { useToast } from '@/composables/useToast'
import type { MatchOutcomeInput, MatchRecord, SessionBundle, SessionPlayer } from '@/types'
import { formatRelativeDate, formatWinPercentage } from '@/utils/stats'

const router = useRouter()
const authStore = useAuthStore()
const sessionsStore = useSessionsStore()
const matchmakingStore = useMatchmakingStore()
const toast = useToast()

const selectedSessionId = ref<string | null>(null)
const showCreateSession = ref(false)
const deleteSessionTarget = ref<SessionBundle | null>(null)
const editMatchTarget = ref<MatchRecord | null>(null)
const savingEdit = ref(false)

const inspectedBundle = computed<SessionBundle | null>(() => {
  if (selectedSessionId.value) {
    const found = sessionsStore.sessions.find((b) => b.session.id === selectedSessionId.value)
    if (found) return found
  }
  return sessionsStore.activeBundle ?? sessionsStore.sessions[0] ?? null
})

const playersMap = computed<Record<string, SessionPlayer>>(() => {
  const map: Record<string, SessionPlayer> = {}
  for (const p of inspectedBundle.value?.players ?? []) {
    map[p.id] = p
  }
  return map
})

const completedMatches = computed(() =>
  (inspectedBundle.value?.matches ?? [])
    .filter((m) => m.status === 'completed')
    .sort((a, b) => (b.completedAt ?? b.createdAt).localeCompare(a.completedAt ?? a.createdAt)),
)

const topStandings = computed(() =>
  [...(inspectedBundle.value?.players ?? [])].sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins
    return b.totalGames - a.totalGames
  }),
)

function teamLabel(ids: [string, string]): string {
  return ids.map((id) => playersMap.value[id]?.name || 'Player').join(' & ')
}

function isOrganizerOf(bundle: SessionBundle): boolean {
  return Boolean(authStore.user && bundle.session.organizerId === authStore.user.uid)
}

function handleOpenInBoard(bundle: SessionBundle) {
  sessionsStore.selectSession(bundle.session.id)
  router.push('/matchmaking')
}

async function handleSaveEditedResult(payload: { matchId: string; outcome: MatchOutcomeInput }) {
  if (!inspectedBundle.value) return
  savingEdit.value = true
  try {
    // Ensure the inspected session is active in store before invoking edit
    sessionsStore.selectSession(inspectedBundle.value.session.id)
    await matchmakingStore.updateCompletedMatchResult(payload.matchId, payload.outcome)
    toast.success('Match result updated')
    editMatchTarget.value = null
  } catch (err) {
    toast.error('Edit failed', (err as Error).message)
  } finally {
    savingEdit.value = false
  }
}

async function handleDeleteSession() {
  if (!deleteSessionTarget.value) return
  try {
    const name = deleteSessionTarget.value.session.sessionName
    await sessionsStore.deleteSession(deleteSessionTarget.value.session.id)
    if (selectedSessionId.value === deleteSessionTarget.value.session.id) {
      selectedSessionId.value = null
    }
    toast.info('Session deleted', name)
  } catch (err) {
    toast.error('Delete failed', (err as Error).message)
  } finally {
    deleteSessionTarget.value = null
  }
}

function statusPillClass(status: string) {
  if (status === 'active') return 'bg-lime-300 text-slate-950'
  if (status === 'paused') return 'bg-orange-300 text-slate-950'
  return 'border border-white/15 bg-white/5 text-slate-300'
}
</script>

<template>
  <div class="w-full space-y-6">
    <!-- Header Banner -->
    <section
      class="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#1b2a40] p-6 shadow-[0_24px_80px_#0007] sm:p-8"
    >
      <div class="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-sky-400/10 blur-3xl" />
      <div class="pointer-events-none absolute -bottom-24 -left-20 h-60 w-60 rounded-full bg-lime-300/10 blur-3xl" />

      <div class="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div class="min-w-0">
          <div class="mb-2 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-sky-300">
            <HistoryIcon class="h-3.5 w-3.5" />
            <span>Match archive</span>
          </div>
          <h1 class="text-4xl font-black uppercase leading-[0.92] tracking-tight text-white sm:text-5xl">
            History<span class="text-lime-300">.</span>
          </h1>
          <p class="mt-2.5 max-w-lg text-sm leading-6 text-slate-300">
            Review previous stacking sessions, completed matches, and final standings.
          </p>
        </div>

        <button
          type="button"
          class="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-lime-300 px-5 py-3 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_5px_0_#84a91f] transition hover:translate-y-0.5 hover:bg-lime-200 active:translate-y-[5px] active:shadow-none"
          @click="showCreateSession = true"
        >
          <Plus class="h-4 w-4" />
          <span>New Session</span>
        </button>
      </div>
    </section>

    <!-- Empty State -->
    <section
      v-if="sessionsStore.sessions.length === 0"
      class="rounded-[2rem] border border-dashed border-white/20 bg-[#1b2a40] px-6 py-12 text-center shadow-xl"
    >
      <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-300/15 text-sky-300">
        <HistoryIcon class="h-7 w-7" />
      </div>
      <h2 class="text-xl font-black uppercase tracking-tight text-white">No session history yet</h2>
      <p class="mx-auto mt-2 max-w-sm text-sm text-slate-400">
        Once you create a stacking session and record games, your full match log and past sessions will appear here.
      </p>
      <div class="mt-6 flex justify-center">
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-xl bg-lime-300 px-6 py-3.5 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_5px_0_#84a91f] transition hover:translate-y-0.5 hover:bg-lime-200"
          @click="showCreateSession = true"
        >
          <Plus class="h-4 w-4" />
          <span>Create First Session</span>
        </button>
      </div>
    </section>

    <div v-else class="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
      <!-- Sessions List -->
      <div class="space-y-3">
        <div class="flex items-center justify-between px-1">
          <h2 class="text-[10px] font-black uppercase tracking-[0.25em] text-lime-300">
            Sessions ({{ sessionsStore.sessions.length }})
          </h2>
        </div>

        <div class="space-y-3">
          <div
            v-for="b in sessionsStore.sessions"
            :key="b.session.id"
            class="cursor-pointer rounded-2xl border bg-[#1b2a40] p-4 transition-all"
            :class="
              inspectedBundle?.session.id === b.session.id
                ? 'border-lime-300 shadow-[0_0_0_1px_#bef264]'
                : 'border-white/15 hover:border-white/30'
            "
            @click="selectedSessionId = b.session.id"
          >
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="truncate text-sm font-black uppercase tracking-tight text-white">
                  {{ b.session.sessionName }}
                </p>
                <p class="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-400">
                  <Calendar class="h-3.5 w-3.5 text-sky-300" />
                  <span>{{ formatRelativeDate(b.session.createdAt) }}</span>
                </p>
              </div>
              <span
                class="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider"
                :class="statusPillClass(b.session.status)"
              >
                {{ b.session.status }}
              </span>
            </div>

            <div class="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs font-semibold text-slate-400">
              <span>
                {{ b.players.length }} players ·
                {{ b.matches.filter((m) => m.status === 'completed').length }} games
              </span>

              <div class="flex items-center gap-3">
                <button
                  type="button"
                  class="text-[11px] font-black uppercase tracking-wider text-lime-300 hover:underline"
                  @click.stop="handleOpenInBoard(b)"
                >
                  Open
                </button>
                <button
                  v-if="isOrganizerOf(b)"
                  type="button"
                  title="Delete session"
                  class="text-slate-400 transition hover:text-rose-300"
                  @click.stop="deleteSessionTarget = b"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Selected Session Details -->
      <div v-if="inspectedBundle" class="space-y-5 lg:col-span-2">
        <!-- Session Standings Summary -->
        <div class="overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#1b2a40] shadow-xl">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
            <div>
              <h3 class="text-lg font-black uppercase tracking-tight text-white">
                {{ inspectedBundle.session.sessionName }}
              </h3>
              <p class="mt-0.5 text-xs font-medium text-slate-400">
                {{ inspectedBundle.session.numberOfCourts }} court(s) ·
                {{ completedMatches.length }} completed matches
                <template v-if="inspectedBundle.session.endedAt">
                  · Ended {{ formatRelativeDate(inspectedBundle.session.endedAt) }}
                </template>
              </p>
            </div>
            <AppButton variant="outline" size="sm" @click="handleOpenInBoard(inspectedBundle)">
              Open Matchmaking Board
            </AppButton>
          </div>

          <div class="p-5">
            <h4 class="mb-3 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.22em] text-orange-300">
              <Trophy class="h-3.5 w-3.5" />
              <span>Session Standings</span>
            </h4>

            <div v-if="topStandings.length === 0" class="py-2 text-sm text-slate-400">
              No players recorded in this session.
            </div>

            <div v-else class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div
                v-for="(p, idx) in topStandings"
                :key="p.id"
                class="flex items-center justify-between rounded-xl border border-white/10 bg-[#101a2b]/75 px-3.5 py-2.5 text-sm"
              >
                <div class="flex min-w-0 items-center gap-2.5">
                  <span class="w-5 text-xs font-black text-lime-300">#{{ idx + 1 }}</span>
                  <span class="truncate font-bold text-white">{{ p.name }}</span>
                </div>
                <div class="shrink-0 text-xs font-black">
                  <span class="text-lime-300">{{ p.wins }}W</span>
                  ·
                  <span class="text-rose-400">{{ p.losses }}L</span>
                  <span class="ml-1.5 font-semibold text-slate-400">
                    ({{ formatWinPercentage(p.wins, p.totalGames) }})
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Match History Timeline -->
        <div class="overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#1b2a40] shadow-xl">
          <div class="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <h3 class="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-lime-300">
              <CheckCircle2 class="h-4 w-4" />
              <span>Completed Matches ({{ completedMatches.length }})</span>
            </h3>
          </div>

          <div
            v-if="completedMatches.length === 0"
            class="px-5 py-10 text-center text-sm text-slate-400"
          >
            No completed matches in this session yet.
          </div>

          <div v-else class="divide-y divide-white/10">
            <div
              v-for="m in completedMatches"
              :key="m.id"
              class="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
            >
              <div class="min-w-0 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-xs font-black uppercase tracking-wider text-white">
                    Court {{ m.courtNumber }} · Round {{ m.roundNumber }}
                  </span>
                  <span
                    class="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider"
                    :class="
                      m.winner === 'mixed'
                        ? 'bg-orange-300/20 text-orange-300'
                        : 'bg-lime-300/20 text-lime-300'
                    "
                  >
                    {{
                      m.winner === 'team_a'
                        ? 'Team A Won'
                        : m.winner === 'team_b'
                          ? 'Team B Won'
                          : 'Mixed'
                    }}
                  </span>
                  <span class="text-xs text-slate-400">
                    {{ formatRelativeDate(m.completedAt) }}
                  </span>
                </div>

                <p class="text-sm text-slate-300">
                  <span :class="m.winner === 'team_a' ? 'font-black text-lime-300' : 'font-semibold'">
                    {{ teamLabel(m.teamAPlayerIds) }}
                  </span>
                  <span class="mx-2 text-[10px] font-black uppercase tracking-widest text-slate-500">
                    VS
                  </span>
                  <span :class="m.winner === 'team_b' ? 'font-black text-lime-300' : 'font-semibold'">
                    {{ teamLabel(m.teamBPlayerIds) }}
                  </span>
                </p>
              </div>

              <button
                v-if="isOrganizerOf(inspectedBundle)"
                type="button"
                class="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-black uppercase tracking-wider text-white transition hover:border-lime-300/50 hover:bg-white/10"
                @click="editMatchTarget = m"
              >
                <Edit3 class="h-3.5 w-3.5 text-lime-300" />
                <span>Edit</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modals -->
    <EditResultModal
      v-if="inspectedBundle"
      :open="Boolean(editMatchTarget)"
      :match="editMatchTarget"
      :players-by-id="playersMap"
      :rules="inspectedBundle.session.rules"
      :loading="savingEdit"
      @close="editMatchTarget = null"
      @save="handleSaveEditedResult"
    />

    <CreateSessionModal :open="showCreateSession" @close="showCreateSession = false" />

    <ConfirmDialog
      :open="Boolean(deleteSessionTarget)"
      title="Delete Session?"
      :message="`Permanently delete '${deleteSessionTarget?.session.sessionName}' and all of its match records? This cannot be undone.`"
      confirm-label="Delete Session"
      danger
      @cancel="deleteSessionTarget = null"
      @confirm="handleDeleteSession"
    />
  </div>
</template>