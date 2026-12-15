<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  LayoutDashboard,
  Users,
  Swords,
  History,
  Settings,
  LogOut,
  HardDrive,
} from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { usePlayersStore } from '@/stores/players'
import { useSessionsStore } from '@/stores/sessions'
import GuestMigrationBanner from '@/components/sessions/GuestMigrationBanner.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const playersStore = usePlayersStore()
const sessionsStore = useSessionsStore()

const navItems = [
  { name: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { name: 'Players', to: '/players', icon: Users },
  { name: 'Matchmaking', to: '/matchmaking', icon: Swords },
  { name: 'History', to: '/history', icon: History },
  { name: 'Settings', to: '/settings', icon: Settings },
]

const activeSessionName = computed(() => sessionsStore.activeBundle?.session.sessionName ?? null)

async function hydrateAppData() {
  await Promise.all([sessionsStore.loadSessions(), playersStore.loadSavedPlayers()])
}

onMounted(() => {
  hydrateAppData()
})

watch(
  () => authStore.user?.uid,
  (uid) => {
    if (uid) {
      hydrateAppData()
    }
  },
)

async function handleLogout() {
  await authStore.logout()
  sessionsStore.clear()
  playersStore.clear()
  router.push('/')
}
</script>

<template>
  <div
    class="min-h-screen bg-[#101a2b] text-white flex flex-col lg:flex-row selection:bg-lime-300 selection:text-slate-950"
    style="background-image: radial-gradient(#ffffff14 1px, transparent 1px); background-size: 22px 22px;"
  >
    <!-- Desktop Sidebar -->
    <aside
      class="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 border-r border-white/10 bg-[#1b2a40]/95 backdrop-blur-md text-white z-30"
    >
      <!-- Brand Header -->
      <div class="px-5 py-5 border-b border-white/10">
        <RouterLink to="/dashboard" class="group flex items-center gap-3">
         <div class="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-lime-300 shadow-[4px_4px_0_#ffffff30] transition-transform group-hover:-rotate-6">
            <img
              src="/src/assets/logo1.jpeg"
              alt="STACKUP Logo"
              class="h-full w-full object-contain"
            >
          </div>
          <div class="min-w-0 leading-none">
            <span class="block text-lg font-black tracking-tight">
              STACKUP<span class="text-lime-300">.</span>
            </span>
            <span class="mt-1 block text-[9px] font-bold uppercase tracking-[0.24em] text-slate-400">
              Pickleball, in motion
            </span>
          </div>
        </RouterLink>

        <!-- Active Session Pill -->
        <div class="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-[#101a2b] px-3 py-2">
          <span
            class="h-2 w-2 shrink-0 rounded-full"
            :class="activeSessionName ? 'bg-lime-300' : 'bg-slate-500'"
          />
          <p class="truncate text-[11px] font-bold text-slate-300">
            {{ activeSessionName || 'No active session' }}
          </p>
        </div>
      </div>

      <!-- Primary Navigation -->
      <nav class="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto">
        <p class="px-3 pb-1 text-[9px] font-black uppercase tracking-[0.28em] text-slate-400">
          Navigation
        </p>
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="group flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all"
          :class="
            route.path === item.to
              ? 'bg-lime-300 text-slate-950 shadow-[0_4px_0_#84a91f]'
              : 'text-slate-300 hover:bg-white/10 hover:text-white'
          "
        >
          <component
            :is="item.icon"
            class="w-4 h-4 shrink-0 transition-transform group-hover:scale-105"
            :class="route.path === item.to ? 'text-slate-950' : 'text-slate-400 group-hover:text-lime-300'"
          />
          <span>{{ item.name }}</span>
        </RouterLink>
      </nav>

      <!-- Mode & User Footer -->
      <div class="p-4 border-t border-white/10 bg-[#101a2b]/60 space-y-3">
        <div
          v-if="!authStore.firebaseEnabled"
          class="flex items-center gap-2 px-3 py-2 rounded-xl bg-orange-300/10 border border-orange-300/30 text-[10px] font-black uppercase tracking-wider text-orange-300"
        >
          <HardDrive class="w-3.5 h-3.5 shrink-0" />
          <span>Stored Locally</span>
        </div>

        <div class="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1b2a40] p-2.5">
          <div class="min-w-0">
            <p class="text-xs font-black uppercase tracking-tight text-white truncate">
              {{ authStore.user?.username || 'Organizer' }}
            </p>
            <p class="text-[11px] font-medium text-slate-400 truncate">
              {{ authStore.isGuest ? 'Guest Mode · Temporary' : authStore.user?.email }}
            </p>
          </div>
          <button
            type="button"
            title="Sign out"
            class="p-2 rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:border-rose-400/40 hover:bg-rose-400/10 hover:text-rose-300 transition-colors"
            @click="handleLogout"
          >
            <LogOut class="w-4 h-4" />
          </button>
        </div>

        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
          Developed by: Franz Ocubillo
        </p>
      </div>
    </aside>

    <!-- Mobile Top Header -->
    <header
      class="lg:hidden sticky top-0 z-30 border-b border-white/10 bg-[#1b2a40]/95 backdrop-blur-md text-white px-4 py-3 flex items-center justify-between"
    >
      <RouterLink to="/dashboard" class="flex items-center gap-2.5 min-w-0">
        <div
          class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime-300 text-slate-950 shadow-[3px_3px_0_#ffffff25]"
        >
          <span class="text-lg font-black">S</span>
        </div>
        <div class="min-w-0 leading-none">
          <p class="text-base font-black tracking-tight truncate">
            STACKUP<span class="text-lime-300">.</span>
          </p>
          <p class="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
            {{ activeSessionName || (authStore.isGuest ? 'Guest Mode' : authStore.user?.username) }}
          </p>
        </div>
      </RouterLink>

      <div class="flex items-center gap-2">
        <span
          v-if="activeSessionName"
          class="inline-flex items-center gap-1.5 rounded-full border border-lime-300/30 bg-lime-300/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-lime-300"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-lime-300" />
          Live
        </span>
        <button
          type="button"
          aria-label="Sign out"
          class="p-2 rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white transition"
          @click="handleLogout"
        >
          <LogOut class="w-4 h-4" />
        </button>
      </div>
    </header>

    <!-- Centered Main Content Area -->
    <div class="flex-1 lg:pl-64 flex flex-col items-center min-w-0">
      <main class="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 lg:pb-10">
        <!-- Pending Guest Data Migration Banner -->
        <GuestMigrationBanner v-if="authStore.hasPendingGuestMigration" class="mb-5" />

        <RouterView />
      </main>
    </div>

    <!-- Mobile Bottom Navigation -->
    <nav
      class="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-white/10 bg-[#1b2a40]/95 backdrop-blur-md shadow-2xl safe-bottom"
    >
      <div class="grid grid-cols-5 px-1 py-1.5">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="flex flex-col items-center justify-center py-1.5 px-1 text-[10px] font-black uppercase tracking-wider transition-colors"
          :class="route.path === item.to ? 'text-lime-300' : 'text-slate-400 hover:text-white'"
        >
          <div
            class="p-1.5 rounded-xl mb-0.5 transition-all"
            :class="route.path === item.to ? 'bg-lime-300 text-slate-950 shadow-[0_3px_0_#84a91f]' : ''"
          >
            <component :is="item.icon" class="w-4 h-4" />
          </div>
          <span class="truncate">{{ item.name }}</span>
        </RouterLink>
      </div>
    </nav>
  </div>
</template>