<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ArrowRight, Check, Play, Trophy, Users } from 'lucide-vue-next'
import AppButton from '@/components/common/AppButton.vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'

const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

function handleTryGuest() {
  authStore.continueAsGuest()
  toast.info('Guest Mode active', 'Sessions are saved temporarily in this browser.')
  router.push('/dashboard')
}

const highlights = [
  {
    title: 'Visual court board',
    description:
      'See every active court at a glance. Drag or tap players to swap sides before the serve.',
    tag: 'Live Courts',
  },
  {
    title: 'Winners & Losers racks',
    description:
      'Tap the winning team and paddles sort into Winners, Losers, and Waiting racks automatically.',
    tag: 'Auto-Stack',
  },
  {
    title: 'Instant session stats',
    description:
      'Wins, losses, and games played update after every match so everyone gets fair court time.',
    tag: 'Fair Play',
  },
  {
    title: 'Guest Mode or Cloud Sync',
    description:
      'Run open play immediately in your browser, or sign in to save your club roster across devices.',
    tag: 'Zero Friction',
  },
]
</script>

<template>
  <div class="min-h-screen bg-[#F4F7F5] text-slate-900 flex flex-col">
    <!-- Top Navbar -->
    <header class="sticky top-0 z-30 bg-[#F4F7F5]/90 backdrop-blur-md border-b border-slate-200/80">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <RouterLink to="/" class="flex items-center gap-2.5 group">
          <div
            class="w-9 h-9 rounded-xl bg-[#14213D] flex items-center justify-center shadow-sm group-hover:rotate-6 transition-transform"
          >
            <svg class="w-5 h-5 text-[#BEF264]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="currentColor" />
              <circle cx="9" cy="8.5" r="1.4" fill="#14213D" />
              <circle cx="15" cy="8.5" r="1.4" fill="#14213D" />
              <circle cx="7.5" cy="13.2" r="1.4" fill="#14213D" />
              <circle cx="12" cy="12.5" r="1.5" fill="#14213D" />
              <circle cx="16.5" cy="13.2" r="1.4" fill="#14213D" />
              <circle cx="10.2" cy="16.8" r="1.3" fill="#14213D" />
              <circle cx="14.2" cy="16.8" r="1.3" fill="#14213D" />
            </svg>
          </div>
          <div class="leading-tight">
            <span class="font-display text-base font-extrabold text-[#14213D] tracking-tight block">
              StackUp
            </span>
            <span class="text-[11px] font-medium text-slate-500 hidden sm:block">
              Courtside Stacking
            </span>
          </div>
        </RouterLink>

        <nav class="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
          <a href="#how-it-works" class="hover:text-[#14213D] transition-colors">How it works</a>
          <a href="#features" class="hover:text-[#14213D] transition-colors">Features</a>
        </nav>

        <div class="flex items-center gap-2.5">
          <RouterLink
            v-if="!authStore.isAuthenticated"
            to="/login"
            class="hidden sm:inline-flex text-sm font-semibold text-slate-700 hover:text-[#14213D] px-3 py-2 rounded-xl transition-colors"
          >
            Sign in
          </RouterLink>
          <AppButton
            v-if="authStore.isAuthenticated"
            variant="winner"
            size="sm"
            @click="router.push('/dashboard')"
          >
            <span>Open Dashboard</span>
            <ArrowRight class="w-4 h-4" />
          </AppButton>
          <AppButton v-else variant="winner" size="sm" @click="handleTryGuest">
            <span>Launch App</span>
            <ArrowRight class="w-4 h-4" />
          </AppButton>
        </div>
      </div>
    </header>

    <main class="flex-1">
      <!-- HERO -->
      <section class="relative overflow-hidden">
        <div
          class="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-16 sm:pt-14 sm:pb-20 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"
        >
          <!-- Left Copy -->
          <div class="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div
              class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 shadow-sm text-xs font-bold text-[#14213D]"
            >
              <span class="w-2 h-2 rounded-full bg-[#16A34A]" />
              <span>Open Play &amp; Club Nights</span>
            </div>

            <h1
              class="font-display text-4xl sm:text-5xl lg:text-[52px] font-extrabold text-[#14213D] tracking-tight leading-[1.06]"
            >
              No more
              <span class="relative inline-block">
                <span class="relative z-10">paddle-stack</span>
                <span
                  class="absolute inset-x-0 bottom-1 h-3 bg-[#BEF264] -z-0 rounded-sm"
                  aria-hidden="true"
                />
              </span>
              guesswork.
            </h1>

            <p class="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
              Fill courts in one tap, track Winners &amp; Losers racks, and keep every player
              rotating fairly right from courtside.
            </p>

            <div
              class="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-1"
            >
              <AppButton
                v-if="authStore.isAuthenticated"
                variant="winner"
                size="lg"
                @click="router.push('/dashboard')"
              >
                <Play class="w-4 h-4 fill-current" />
                <span>Go to Dashboard</span>
                <ArrowRight class="w-4 h-4" />
              </AppButton>
              <AppButton v-else variant="winner" size="lg" @click="handleTryGuest">
                <Play class="w-4 h-4 fill-current" />
                <span>Start Guest Session</span>
                <ArrowRight class="w-4 h-4" />
              </AppButton>

              <RouterLink
                v-if="!authStore.isAuthenticated"
                to="/register"
                class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white text-sm font-bold text-[#14213D] hover:bg-slate-50 transition-colors"
              >
                Create Free Account
              </RouterLink>
            </div>

            <div
              class="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 pt-1 text-xs sm:text-sm text-slate-600 font-medium"
            >
              <span class="inline-flex items-center gap-1.5">
                <Check class="w-4 h-4 text-[#16A34A]" />
                Works offline in Guest Mode
              </span>
              <span class="inline-flex items-center gap-1.5">
                <Check class="w-4 h-4 text-[#16A34A]" />
                No app download needed
              </span>
            </div>
          </div>

          <!-- Right: Live Pickleball Court Preview -->
          <div class="lg:col-span-6">
            <div
              class="relative mx-auto max-w-md lg:max-w-none court-complex-bg rounded-3xl p-4 sm:p-5 shadow-2xl border-2 border-[#14213D]/20"
            >
              <!-- Preview Header -->
              <div class="flex items-center justify-between mb-3 px-1">
                <div class="flex items-center gap-2">
                  <span class="font-display text-sm font-extrabold text-white">Court 1</span>
                  <span
                    class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#BEF264]/20 text-[#BEF264] text-[11px] font-bold"
                  >
                    <span class="w-1.5 h-1.5 rounded-full bg-[#BEF264] animate-pulse" />
                    Playing
                  </span>
                </div>
                <span class="text-[11px] font-semibold text-emerald-100/80">
                  Round 3 · Doubles
                </span>
              </div>

              <!-- Painted Mini Pickleball Court -->
              <div class="court-apron rounded-2xl p-3 sm:p-3.5 shadow-inner">
                <div class="flex justify-center mb-1.5">
                  <span
                    class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-black/25 text-white"
                  >
                    <span class="w-2 h-2 rounded-full bg-[#4ADE80]" />
                    Team A
                  </span>
                </div>

                <div class="border-2 border-white/95 rounded-[3px] shadow-md overflow-visible">
                  <!-- Team A Service Boxes -->
                  <div class="court-service-surface grid grid-cols-2 divide-x-2 divide-white/95">
                    <div class="p-2">
                      <div
                        class="rounded-xl bg-white/95 px-2.5 py-2 shadow-sm flex items-center gap-2"
                      >
                        <span
                          class="w-6 h-6 rounded-full bg-[#16A34A] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0"
                        >
                          MP
                        </span>
                        <span class="text-xs font-bold text-slate-900 truncate">Maya P.</span>
                      </div>
                    </div>
                    <div class="p-2">
                      <div
                        class="rounded-xl bg-white/95 px-2.5 py-2 shadow-sm flex items-center gap-2"
                      >
                        <span
                          class="w-6 h-6 rounded-full bg-[#16A34A] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0"
                        >
                          AR
                        </span>
                        <span class="text-xs font-bold text-slate-900 truncate">Alex R.</span>
                      </div>
                    </div>
                  </div>

                  <!-- Top Kitchen -->
                  <div
                    class="court-kitchen-surface border-t-2 border-white/95 h-5 flex items-center justify-center"
                  >
                    <span
                      class="text-[8px] font-extrabold uppercase tracking-[0.26em] text-white/35"
                    >
                      Kitchen
                    </span>
                  </div>

                  <!-- Center Net + Pickleball -->
                  <div class="relative h-3.5 flex items-center justify-center z-10">
                    <span
                      class="absolute -left-2 w-2.5 h-2.5 rounded-full bg-slate-900 border-2 border-white/80 z-20"
                    />
                    <span
                      class="absolute -right-2 w-2.5 h-2.5 rounded-full bg-slate-900 border-2 border-white/80 z-20"
                    />
                    <div class="absolute -inset-x-1.5 inset-y-0 flex flex-col justify-center">
                      <div class="h-[3px] bg-white shadow-sm" />
                      <div class="court-net-mesh h-2" />
                    </div>
                    <div
                      class="relative z-20 w-7 h-7 rounded-full bg-[#14213D] border-2 border-white flex items-center justify-center shadow-md"
                    >
                      <svg
                        class="w-4 h-4 text-[#BEF264]"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="10" fill="currentColor" />
                        <circle cx="9" cy="8.5" r="1.5" fill="#14213D" />
                        <circle cx="15" cy="8.5" r="1.5" fill="#14213D" />
                        <circle cx="7.5" cy="13.2" r="1.5" fill="#14213D" />
                        <circle cx="12" cy="12.5" r="1.6" fill="#14213D" />
                        <circle cx="16.5" cy="13.2" r="1.5" fill="#14213D" />
                        <circle cx="10.2" cy="16.8" r="1.4" fill="#14213D" />
                        <circle cx="14.2" cy="16.8" r="1.4" fill="#14213D" />
                      </svg>
                    </div>
                  </div>

                  <!-- Bottom Kitchen -->
                  <div
                    class="court-kitchen-surface border-b-2 border-white/95 h-5 flex items-center justify-center"
                  >
                    <span
                      class="text-[8px] font-extrabold uppercase tracking-[0.26em] text-white/35"
                    >
                      Kitchen
                    </span>
                  </div>

                  <!-- Team B Service Boxes -->
                  <div class="court-service-surface grid grid-cols-2 divide-x-2 divide-white/95">
                    <div class="p-2">
                      <div
                        class="rounded-xl bg-white/95 px-2.5 py-2 shadow-sm flex items-center gap-2"
                      >
                        <span
                          class="w-6 h-6 rounded-full bg-[#14213D] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0"
                        >
                          JB
                        </span>
                        <span class="text-xs font-bold text-slate-900 truncate">Jordan B.</span>
                      </div>
                    </div>
                    <div class="p-2">
                      <div
                        class="rounded-xl bg-white/95 px-2.5 py-2 shadow-sm flex items-center gap-2"
                      >
                        <span
                          class="w-6 h-6 rounded-full bg-[#14213D] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0"
                        >
                          CP
                        </span>
                        <span class="text-xs font-bold text-slate-900 truncate">Chris P.</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="flex justify-center mt-1.5">
                  <span
                    class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-black/25 text-white"
                  >
                    <span class="w-2 h-2 rounded-full bg-sky-300" />
                    Team B
                  </span>
                </div>
              </div>

              <!-- Mini Sideline Rack Strip -->
              <div class="mt-3 grid grid-cols-3 gap-2">
                <div class="rounded-xl bg-white/95 px-2.5 py-2 text-center shadow-sm">
                  <p class="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                    Winners
                  </p>
                  <p class="text-xs font-bold text-slate-800 mt-0.5 truncate">Elena · Noah</p>
                </div>
                <div class="rounded-xl bg-white/95 px-2.5 py-2 text-center shadow-sm">
                  <p class="text-[10px] font-extrabold uppercase tracking-wider text-rose-600">
                    Losers
                  </p>
                  <p class="text-xs font-bold text-slate-800 mt-0.5 truncate">Sam · Liam</p>
                </div>
                <div class="rounded-xl bg-white/95 px-2.5 py-2 text-center shadow-sm">
                  <p class="text-[10px] font-extrabold uppercase tracking-wider text-amber-600">
                    Waiting
                  </p>
                  <p class="text-xs font-bold text-slate-800 mt-0.5 truncate">Tessa + 2</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- HOW IT WORKS (Visual Courtside Flow) -->
      <section id="how-it-works" class="py-14 sm:py-16 bg-white border-y border-slate-200/80">
        <div class="max-w-6xl mx-auto px-4 sm:px-6">
          <div class="max-w-2xl mb-10">
            <p class="text-xs font-extrabold uppercase tracking-widest text-[#16A34A]">
              Courtside Flow
            </p>
            <h2 class="font-display text-2xl sm:text-3xl font-extrabold text-[#14213D] mt-1.5">
              From paddle rack to first serve in seconds
            </h2>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
            <!-- Step 1 -->
            <div class="rounded-2xl border border-slate-200 bg-[#F4F7F5] p-5 flex flex-col gap-4">
              <div class="rounded-xl bg-white border border-slate-200/80 p-3 space-y-2 shadow-sm">
                <div class="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Check-in</span>
                  <span class="text-[#16A34A]">12 Ready</span>
                </div>
                <div class="flex flex-wrap gap-1.5">
                  <span class="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-bold">
                    Maya P.
                  </span>
                  <span class="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-bold">
                    Alex R.
                  </span>
                  <span class="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold">
                    +10 more
                  </span>
                </div>
              </div>
              <div>
                <h3 class="font-display text-base font-extrabold text-[#14213D]">
                  1. Add your players
                </h3>
                <p class="text-sm text-slate-600 mt-1 leading-relaxed">
                  Pick regulars from your saved roster or drop in walk-up players on the fly.
                </p>
              </div>
            </div>

            <!-- Step 2 -->
            <div class="rounded-2xl border border-slate-200 bg-[#F4F7F5] p-5 flex flex-col gap-4">
              <div class="rounded-xl bg-white border border-slate-200/80 p-3 space-y-2 shadow-sm">
                <div class="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Court 1 &amp; 2</span>
                  <span class="px-2 py-0.5 rounded-md bg-[#16A34A] text-white text-[11px]">
                    Fill All
                  </span>
                </div>
                <div class="grid grid-cols-2 gap-1.5 text-[11px] font-bold text-slate-700">
                  <div class="rounded-lg bg-sky-50 border border-sky-100 px-2 py-1.5 text-center">
                    Maya · Alex
                  </div>
                  <div class="rounded-lg bg-sky-50 border border-sky-100 px-2 py-1.5 text-center">
                    Jordan · Chris
                  </div>
                </div>
              </div>
              <div>
                <h3 class="font-display text-base font-extrabold text-[#14213D]">
                  2. Fill courts in one tap
                </h3>
                <p class="text-sm text-slate-600 mt-1 leading-relaxed">
                  Place 4 ready players onto every open court with zero double-booking.
                </p>
              </div>
            </div>

            <!-- Step 3 -->
            <div class="rounded-2xl border border-slate-200 bg-[#F4F7F5] p-5 flex flex-col gap-4">
              <div class="rounded-xl bg-white border border-slate-200/80 p-3 space-y-2 shadow-sm">
                <div class="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Match Complete</span>
                  <span class="text-amber-600">Auto-stacked</span>
                </div>
                <div class="flex items-center gap-1.5 text-[11px] font-bold">
                  <span class="flex-1 rounded-lg bg-emerald-100 text-emerald-800 px-2 py-1.5 text-center">
                    Winners Rack
                  </span>
                  <span class="flex-1 rounded-lg bg-rose-100 text-rose-800 px-2 py-1.5 text-center">
                    Losers Rack
                  </span>
                </div>
              </div>
              <div>
                <h3 class="font-display text-base font-extrabold text-[#14213D]">
                  3. Tap winner &amp; stack
                </h3>
                <p class="text-sm text-slate-600 mt-1 leading-relaxed">
                  Record the winner and watch paddles sort straight into Winners and Losers racks.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- FEATURES -->
      <section id="features" class="py-14 sm:py-16">
        <div class="max-w-6xl mx-auto px-4 sm:px-6">
          <div class="max-w-2xl mb-10">
            <p class="text-xs font-extrabold uppercase tracking-widest text-[#2563EB]">
              Built for Organizers
            </p>
            <h2 class="font-display text-2xl sm:text-3xl font-extrabold text-[#14213D] mt-1.5">
              Everything you need courtside
            </h2>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              v-for="item in highlights"
              :key="item.title"
              class="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-sm hover:border-slate-300 transition-colors"
            >
              <span
                class="inline-block px-2.5 py-0.5 rounded-md bg-[#F4F7F5] border border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-[#14213D]"
              >
                {{ item.tag }}
              </span>
              <h3 class="font-display text-lg font-extrabold text-[#14213D] mt-3">
                {{ item.title }}
              </h3>
              <p class="text-sm text-slate-600 mt-1.5 leading-relaxed">
                {{ item.description }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- BOTTOM CTA -->
      <section class="pb-16 sm:pb-20 px-4 sm:px-6">
        <div
          class="max-w-6xl mx-auto rounded-3xl bg-[#14213D] text-white p-8 sm:p-10 flex flex-col lg:flex-row items-center justify-between gap-6 shadow-xl"
        >
          <div class="space-y-2 text-center lg:text-left max-w-xl">
            <div
              class="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#BEF264]"
            >
              <Trophy class="w-4 h-4" />
              <span>Ready to play?</span>
            </div>
            <h2 class="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Run your next pickleball session in seconds.
            </h2>
            <p class="text-sm sm:text-base text-slate-300">
              Jump right in with Guest Mode, or create a free account to sync your club roster.
            </p>
          </div>

          <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <AppButton
              v-if="authStore.isAuthenticated"
              variant="winner"
              size="lg"
              @click="router.push('/dashboard')"
            >
              <span>Go to Dashboard</span>
              <ArrowRight class="w-4 h-4" />
            </AppButton>
            <AppButton v-else variant="winner" size="lg" @click="handleTryGuest">
              <Play class="w-4 h-4 fill-current" />
              <span>Start Guest Session</span>
              <ArrowRight class="w-4 h-4" />
            </AppButton>
          </div>
        </div>
      </section>
    </main>

    <!-- Footer -->
    <footer class="border-t border-slate-200 bg-white">
      <div
        class="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500"
      >
        <div class="flex items-center gap-2 font-semibold text-slate-700">
          <Users class="w-4 h-4 text-[#16A34A]" />
          <span>StackUp · Pickleball Stacking Manager</span>
        </div>
        <div class="flex items-center gap-4 font-semibold">
          <button
            type="button"
            class="hover:text-[#14213D] transition-colors"
            @click="handleTryGuest"
          >
            Start Guest Session
          </button>
          <RouterLink to="/login" class="hover:text-[#14213D] transition-colors">
            Sign in
          </RouterLink>
        </div>
      </div>
    </footer>
  </div>
</template>
