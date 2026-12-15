<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  RotateCcw,
  Save,
  Settings2,
  ShieldCheck,
  Square,
} from 'lucide-vue-next'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import { useMatchmakingStore } from '@/stores/matchmaking'
import { useSessionsStore } from '@/stores/sessions'
import { useOrganizerGuard } from '@/composables/useOrganizerGuard'
import { useToast } from '@/composables/useToast'
import { DEFAULT_STACKING_RULES, MATCHMAKING_MODES, type StackingRules } from '@/types'
import { validateCourtCount, validateSessionName } from '@/utils/validators'

const sessionsStore = useSessionsStore()
const matchmakingStore = useMatchmakingStore()
const { isOrganizer } = useOrganizerGuard()
const toast = useToast()

const activeSession = computed(() => sessionsStore.activeBundle?.session ?? null)

const sessionNameDraft = ref('')
const courtsDraft = ref(2)
const rulesDraft = ref<StackingRules>({ ...DEFAULT_STACKING_RULES })
const saving = ref(false)
const confirmAction = ref<'reset' | 'end' | null>(null)

watch(
  activeSession,
  (s) => {
    if (s) {
      sessionNameDraft.value = s.sessionName
      courtsDraft.value = s.numberOfCourts
      rulesDraft.value = { ...s.rules }
    }
  },
  { immediate: true },
)

async function handleSaveSessionSettings() {
  if (!activeSession.value) return
  const nameCheck = validateSessionName(sessionNameDraft.value)
  if (!nameCheck.valid) {
    toast.error('Invalid session name', nameCheck.error)
    return
  }
  const courtCheck = validateCourtCount(Number(courtsDraft.value))
  if (!courtCheck.valid) {
    toast.error('Invalid court count', courtCheck.error)
    return
  }

  saving.value = true
  try {
    await sessionsStore.updateSessionSettings({
      sessionName: sessionNameDraft.value,
      numberOfCourts: Number(courtsDraft.value),
      rules: rulesDraft.value,
    })
    toast.success('Session settings saved')
  } catch (err) {
    toast.error('Save failed', (err as Error).message)
  } finally {
    saving.value = false
  }
}

async function handleConfirmDestructive() {
  try {
    if (confirmAction.value === 'reset') {
      await matchmakingStore.resetSession()
      toast.info('Session reset')
    } else if (confirmAction.value === 'end') {
      await sessionsStore.endSession()
      toast.info('Session ended')
    }
  } catch (err) {
    toast.error('Action failed', (err as Error).message)
  } finally {
    confirmAction.value = null
  }
}
</script>

<template>
  <div class="w-full max-w-4xl space-y-6">
    <!-- Page Banner -->
    <section
      class="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#1b2a40] p-6 shadow-[0_24px_80px_#0007] sm:p-8"
    >
      <div class="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-lime-300/10 blur-3xl" />
      <div class="pointer-events-none absolute -bottom-24 -left-20 h-60 w-60 rounded-full bg-sky-400/10 blur-3xl" />

      <div class="relative">
        <div class="mb-2 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-lime-300">
          <Settings2 class="h-3.5 w-3.5" />
          <span>Court rules &amp; defaults</span>
        </div>
        <h1 class="text-4xl font-black uppercase leading-[0.92] tracking-tight text-white sm:text-5xl">
          Settings<span class="text-lime-300">.</span>
        </h1>
        <p class="mt-2.5 max-w-lg text-sm leading-6 text-slate-300">
          Manage active session configuration, stacking rotation rules, and session lifecycle controls.
        </p>
      </div>
    </section>

    <!-- Empty / View-Only Notice -->
    <section
      v-if="!activeSession || !isOrganizer"
      class="rounded-[2rem] border border-dashed border-white/20 bg-[#1b2a40] px-6 py-10 text-center shadow-xl"
    >
      <p class="text-[10px] font-black uppercase tracking-[0.25em] text-sky-300">
        Session Controls
      </p>
      <h2 class="mt-2 text-xl font-black uppercase tracking-tight text-white">
        {{ !activeSession ? 'No active session selected' : 'Organizer access required' }}
      </h2>
      <p class="mx-auto mt-1.5 max-w-md text-sm text-slate-400">
        {{
          !activeSession
            ? 'Start or select an active session from the Dashboard or History to configure courts and stacking rules.'
            : 'Only the session organizer can modify active court count, stacking rules, or session state.'
        }}
      </p>
    </section>

    <!-- Active Session Settings -->
    <section
      v-if="activeSession && isOrganizer"
      class="rounded-[2rem] border border-white/15 bg-[#1b2a40] p-6 shadow-xl sm:p-7"
    >
      <div class="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <p class="text-[10px] font-black uppercase tracking-[0.25em] text-lime-300">
            LIVE CONFIGURATION
          </p>
          <h2 class="mt-1 text-xl font-black uppercase tracking-tight text-white">
            Active Session Configuration
          </h2>
          <p class="mt-0.5 text-xs font-medium text-slate-400">
            Changes apply immediately to your live matchmaking board.
          </p>
        </div>

        <span class="inline-flex items-center gap-1.5 rounded-full border border-sky-300/30 bg-sky-300/10 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-sky-300">
          <ShieldCheck class="h-3.5 w-3.5" />
          <span>Organizer Controls</span>
        </span>
      </div>

      <form class="space-y-5" @submit.prevent="handleSaveSessionSettings">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div class="sm:col-span-2">
            <label class="mb-2 block text-[10px] font-black uppercase tracking-[0.22em] text-slate-300">
              Session Name
            </label>
            <input
              v-model="sessionNameDraft"
              type="text"
              class="w-full rounded-xl border border-white/15 bg-[#101a2b] px-4 py-3 text-sm font-bold text-white outline-none transition placeholder:text-slate-500 focus:border-lime-300 focus:ring-4 focus:ring-lime-300/15"
            />
          </div>

          <div>
            <label class="mb-2 block text-[10px] font-black uppercase tracking-[0.22em] text-slate-300">
              Number of Courts
            </label>
            <input
              v-model.number="courtsDraft"
              type="number"
              min="1"
              max="24"
              class="w-full rounded-xl border border-white/15 bg-[#101a2b] px-4 py-3 text-sm font-black tabular-nums text-white outline-none transition focus:border-lime-300 focus:ring-4 focus:ring-lime-300/15"
            />
          </div>
        </div>

        <div>
          <label class="mb-2 block text-[10px] font-black uppercase tracking-[0.22em] text-slate-300">
            Stacking Strategy
          </label>
          <select
            v-model="rulesDraft.strategy"
            class="w-full rounded-xl border border-white/15 bg-[#101a2b] px-4 py-3 text-sm font-bold text-white outline-none transition focus:border-lime-300 focus:ring-4 focus:ring-lime-300/15"
          >
            <option v-for="mode in MATCHMAKING_MODES" :key="mode.value" :value="mode.value">
              {{ mode.label }}
            </option>
          </select>
        </div>

        <div class="space-y-3 rounded-2xl border border-white/10 bg-[#101a2b]/80 p-4 sm:p-5 text-sm">
          <p class="text-[10px] font-black uppercase tracking-[0.22em] text-orange-300">
            Rotation &amp; Result Rules
          </p>

          <label class="flex cursor-pointer items-center gap-3 rounded-xl p-2 transition hover:bg-white/5">
            <input
              v-model="rulesDraft.keepWinnersTogether"
              type="checkbox"
              class="h-4 w-4 rounded border-white/25 bg-[#1b2a40] text-lime-300 accent-[#bef264]"
            />
            <span class="font-bold text-slate-200">Keep winning partners together (WIN-WIN)</span>
          </label>

          <label class="flex cursor-pointer items-center gap-3 rounded-xl p-2 transition hover:bg-white/5">
            <input
              v-model="rulesDraft.keepLosersTogether"
              type="checkbox"
              class="h-4 w-4 rounded border-white/25 bg-[#1b2a40] text-lime-300 accent-[#bef264]"
            />
            <span class="font-bold text-slate-200">Keep losing partners together (LOSE-LOSE)</span>
          </label>

          <label class="flex cursor-pointer items-center gap-3 rounded-xl p-2 transition hover:bg-white/5">
            <input
              v-model="rulesDraft.allowMixedResults"
              type="checkbox"
              class="h-4 w-4 rounded border-white/25 bg-[#1b2a40] text-lime-300 accent-[#bef264]"
            />
            <span class="font-bold text-slate-200">Allow mixed individual player results</span>
          </label>

          <label class="flex cursor-pointer items-center gap-3 rounded-xl p-2 transition hover:bg-white/5">
            <input
              v-model="rulesDraft.autoFillAfterResult"
              type="checkbox"
              class="h-4 w-4 rounded border-white/25 bg-[#1b2a40] text-lime-300 accent-[#bef264]"
            />
            <span class="font-bold text-slate-200">
              Auto-assign next available match when a court result is saved
            </span>
          </label>
        </div>

        <div class="flex justify-end pt-1">
          <button
            type="submit"
            :disabled="saving"
            class="inline-flex items-center gap-2 rounded-xl bg-lime-300 px-6 py-3.5 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_5px_0_#84a91f] transition hover:translate-y-0.5 hover:bg-lime-200 active:translate-y-[5px] active:shadow-none disabled:opacity-50"
          >
            <Save class="h-4 w-4" />
            <span>{{ saving ? 'Saving...' : 'Save Changes' }}</span>
          </button>
        </div>
      </form>
    </section>

    <!-- Destructive Session Controls -->
    <section
      v-if="activeSession && isOrganizer"
      class="rounded-[2rem] border border-rose-400/30 bg-[#1b2a40] p-6 shadow-xl sm:p-7"
    >
      <p class="text-[10px] font-black uppercase tracking-[0.25em] text-rose-300">
        DANGER ZONE
      </p>
      <h2 class="mt-1 text-xl font-black uppercase tracking-tight text-white">
        Session Danger Zone
      </h2>
      <p class="mt-1 text-xs font-medium text-slate-400">
        Confirm before resetting match stats or ending the current stacking session.
      </p>

      <div class="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-xl bg-orange-300 px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_4px_0_#b4691e] transition hover:translate-y-0.5 hover:bg-orange-200 active:translate-y-[4px] active:shadow-none"
          @click="confirmAction = 'reset'"
        >
          <RotateCcw class="h-4 w-4" />
          <span>Reset Current Session</span>
        </button>

        <button
          v-if="activeSession.status !== 'ended'"
          type="button"
          class="inline-flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-xs font-black uppercase tracking-wider text-rose-200 transition hover:bg-rose-500/25 hover:text-white"
          @click="confirmAction = 'end'"
        >
          <Square class="h-4 w-4" />
          <span>End Session</span>
        </button>
      </div>
    </section>

    <ConfirmDialog
      :open="confirmAction !== null"
      :title="confirmAction === 'reset' ? 'Reset Current Session?' : 'End Current Session?'"
      :message="
        confirmAction === 'reset'
          ? 'This clears all active and completed matches in this session and resets all session win/loss counts to zero.'
          : 'This ends the session and archives it into History.'
      "
      :confirm-label="confirmAction === 'reset' ? 'Reset Session' : 'End Session'"
      danger
      @cancel="confirmAction = null"
      @confirm="handleConfirmDestructive"
    />
  </div>
</template>