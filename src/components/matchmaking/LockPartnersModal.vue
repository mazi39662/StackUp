<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Lock, Unlock } from 'lucide-vue-next'
import AppModal from '@/components/common/AppModal.vue'
import AppButton from '@/components/common/AppButton.vue'
import type { SessionPlayer } from '@/types'

interface Props {
  open: boolean
  players: SessionPlayer[]
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
})

const emit = defineEmits<{
  close: []
  lock: [payload: { playerAId: string; playerBId: string }]
  unlock: [playerId: string]
}>()

const playerAId = ref('')
const playerBId = ref('')

const sortedPlayers = computed(() =>
  [...props.players].sort((a, b) => a.name.localeCompare(b.name)),
)

const lockedPairs = computed(() => {
  const seen = new Set<string>()
  const pairs: Array<{ a: SessionPlayer; b: SessionPlayer }> = []
  const byId = new Map(props.players.map((p) => [p.id, p]))

  for (const p of props.players) {
    if (!p.lockedPartnerId || seen.has(p.id)) continue
    const partner = byId.get(p.lockedPartnerId)
    if (partner) {
      seen.add(p.id)
      seen.add(partner.id)
      pairs.push({ a: p, b: partner })
    }
  }
  return pairs
})

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      playerAId.value = ''
      playerBId.value = ''
    }
  },
)

function handleLock() {
  if (!playerAId.value || !playerBId.value || playerAId.value === playerBId.value) return
  emit('lock', { playerAId: playerAId.value, playerBId: playerBId.value })
  playerAId.value = ''
  playerBId.value = ''
}
</script>

<template>
  <AppModal
    :open="open"
    title="Locked Partner Pairs"
    subtitle="Keep two players always paired together even in Random Pairing mode, while other players get random partners."
    max-width="md"
    @close="emit('close')"
  >
    <div class="space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Player 1
          </label>
          <select
            v-model="playerAId"
            class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#14213D]/20 focus:border-[#14213D]"
          >
            <option value="" disabled>Select player...</option>
            <option
              v-for="p in sortedPlayers"
              :key="p.id"
              :value="p.id"
              :disabled="p.id === playerBId"
            >
              {{ p.name }}
            </option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Player 2
          </label>
          <select
            v-model="playerBId"
            class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#14213D]/20 focus:border-[#14213D]"
          >
            <option value="" disabled>Select partner...</option>
            <option
              v-for="p in sortedPlayers"
              :key="p.id"
              :value="p.id"
              :disabled="p.id === playerAId"
            >
              {{ p.name }}
            </option>
          </select>
        </div>
      </div>

      <AppButton
        variant="primary"
        full-width
        :disabled="!playerAId || !playerBId || playerAId === playerBId"
        :loading="loading"
        @click="handleLock"
      >
        <Lock class="w-4 h-4" />
        <span>Always Pair These 2 Players</span>
      </AppButton>

      <div v-if="lockedPairs.length > 0" class="pt-2 border-t border-slate-200 space-y-2">
        <p class="text-xs font-bold uppercase tracking-wider text-slate-500">
          Active Locked Pairs ({{ lockedPairs.length }})
        </p>
        <div
          v-for="pair in lockedPairs"
          :key="`${pair.a.id}-${pair.b.id}`"
          class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-indigo-50/80 border border-indigo-200/80"
        >
          <div class="flex items-center gap-2 min-w-0 text-sm font-semibold text-indigo-950">
            <Lock class="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span class="truncate">{{ pair.a.name }} + {{ pair.b.name }}</span>
          </div>
          <button
            type="button"
            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
            @click="emit('unlock', pair.a.id)"
          >
            <Unlock class="w-3.5 h-3.5" />
            <span>Unpair</span>
          </button>
        </div>
      </div>

      <p v-else class="text-xs text-slate-500 text-center py-2">
        No locked pairs yet. All players will be paired according to the active matchmaking mode.
      </p>
    </div>

    <template #footer>
      <AppButton variant="outline" @click="emit('close')">Done</AppButton>
    </template>
  </AppModal>
</template>
