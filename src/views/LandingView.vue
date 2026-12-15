<script setup lang="ts">
import { useRouter } from 'vue-router'
import {
  ArrowDown,
  ArrowRight,
  Play,
  Trophy,
  Users,
  Zap,
  Clock3,
  Shuffle,
} from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'

const router = useRouter()
const authStore = useAuthStore()
const toast = useToast()

function launchSession() {
  authStore.continueAsGuest()
  toast.info('Court is yours!', 'Your session is ready in this browser.')
  router.push('/dashboard')
}

const features = [
  {
    icon: Users,
    title: 'Get everyone in',
    description: 'Add the crew, set your courts, and get the next games moving.',
    color: 'bg-lime-300 text-slate-950',
  },
  {
    icon: Shuffle,
    title: 'Keep the games rolling',
    description: 'Stack players your way: winners stay, winners and losers, skill-based, or random.',
    color: 'bg-orange-300 text-slate-950',
  },
  {
    icon: Trophy,
    title: 'Call the result',
    description: 'Mark the winning team. The racks update and the next match is ready.',
    color: 'bg-sky-300 text-slate-950',
  },
]
</script>

<template>
  <div class="min-h-screen overflow-hidden bg-[#101a2b] text-white selection:bg-lime-300 selection:text-slate-950">
    <!-- Navigation -->
    <header class="relative z-20 border-b border-white/10">
      <div class="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <RouterLink to="/" class="group flex items-center gap-3">
          <div class="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-lime-300 shadow-[4px_4px_0_#ffffff30] transition-transform group-hover:-rotate-6">
            <img
              src="/src/assets/logo1.jpeg"
              alt="STACKUP Logo"
              class="h-full w-full object-contain"
            >
          </div>

          <div class="leading-none">
            <span class="block text-lg font-black tracking-tight">
              STACKUP<span class="text-lime-300">.</span>
            </span>
            <span class="mt-1 block text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400">
              Where Every Game Stacks Up
            </span>
          </div>
        </RouterLink>

        <nav class="hidden items-center gap-8 text-sm font-bold text-slate-300 md:flex">
          <a href="#how-it-works" class="transition hover:text-lime-300">How to play</a>
          <a href="#features" class="transition hover:text-lime-300">The good stuff</a>
        </nav>

        <button
          type="button"
          class="group inline-flex items-center gap-2 rounded-full bg-lime-300 px-5 py-3 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:-translate-y-0.5 hover:bg-lime-200"
          @click="launchSession"
        >
          Get on court <ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </button>
      </div>
    </header>

    <main>
      <!-- Hero: cinematic title card -->
      <section class="relative isolate">
        <div class="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div class="absolute -right-40 top-10 h-[560px] w-[560px] rounded-full bg-lime-300/10 blur-[100px]" />
          <div class="absolute -left-40 bottom-0 h-[420px] w-[420px] rounded-full bg-sky-400/10 blur-[100px]" />
          <div class="absolute inset-0 opacity-[0.08]" style="background-image: radial-gradient(#fff 1px, transparent 1px); background-size: 22px 22px;" />
        </div>

        <div class="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 sm:px-8 sm:pt-24 lg:grid-cols-[1fr_0.95fr] lg:gap-8 lg:pb-28">
          <div class="relative z-10">

            <p class="mb-3 text-xs font-black uppercase tracking-[0.35em] text-slate-400">Less waiting. More playing.</p>
            <h1 class="max-w-3xl text-[clamp(3.5rem,9vw,7.7rem)] font-black uppercase leading-[0.82] tracking-[-0.075em]">
              Bring the
              <span class="block text-lime-300">game.</span>
              <span class="mt-3 block text-white">Stack the</span>
              <span class="block text-transparent" style="-webkit-text-stroke: 2px #fff;">players.</span>
            </h1>

            <p class="mt-8 max-w-lg text-base leading-7 text-slate-300 sm:text-lg">
              The courts are ready. Your crew is waiting. StackUp keeps open-play moving—from the first paddle in the rack to the last point of the night.
            </p>

            <div class="mt-9 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                class="group inline-flex items-center justify-center gap-3 rounded-xl bg-lime-300 px-7 py-4 text-sm font-black uppercase tracking-wider text-slate-950 shadow-[0_7px_0_#84a91f] transition hover:translate-y-1 hover:shadow-[0_3px_0_#84a91f] active:translate-y-[7px] active:shadow-none"
                @click="launchSession"
              >
                <Play class="h-4 w-4 fill-current" />
                Let's play
                <ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <a href="#how-it-works" class="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 px-7 py-4 text-sm font-black uppercase tracking-wider text-white transition hover:border-white/50 hover:bg-white/5">
                See how it works <ArrowDown class="h-4 w-4" />
              </a>
            </div>

            <div class="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-slate-400">
              <span class="inline-flex items-center gap-2"><Zap class="h-4 w-4 text-lime-300" /> Start without an account</span>
              <span class="inline-flex items-center gap-2"><Clock3 class="h-4 w-4 text-lime-300" /> Set up in minutes</span>
            </div>
          </div>

          <!-- Court scene -->
          <div class="relative mx-auto w-full max-w-[590px] lg:ml-auto">
            <div class="absolute -right-3 -top-7 z-20 rotate-6 rounded-lg bg-orange-400 px-4 py-2 text-xs font-black uppercase tracking-widest text-slate-950 shadow-lg sm:-right-6">
              Game on!
            </div>
            <div class="absolute -bottom-6 -left-4 z-20 -rotate-6 rounded-lg bg-sky-300 px-4 py-2 text-xs font-black uppercase tracking-widest text-slate-950 shadow-lg sm:-left-8">
              Your court. Your rules.
            </div>

            <div class="rounded-[2rem] border border-white/15 bg-[#1b2a40] p-3 shadow-[0_30px_100px_#0008] sm:p-5">
              <div class="mb-4 flex items-center justify-between px-1">
                <div>
                  <p class="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">Tonight's lineup</p>
                  <p class="mt-1 text-lg font-black">COURT 01 <span class="ml-2 text-xs font-bold text-lime-300">● LIVE</span></p>
                </div>
                <div class="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-300">Doubles · Round 03</div>
              </div>

              <div class="relative overflow-hidden rounded-2xl border-[5px] border-white/90 bg-[#168b70] p-3">
                <div class="absolute inset-0 opacity-20" style="background-image: linear-gradient(90deg, transparent 49.5%, #fff 49.5%, #fff 50.5%, transparent 50.5%), linear-gradient(0deg, transparent 49.5%, #fff 49.5%, #fff 50.5%, transparent 50.5%);" />
                <div class="relative grid grid-cols-2 gap-3">
                  <div class="rounded-xl border-2 border-white/70 bg-[#b9ed63] p-3 text-slate-950 shadow-lg">
                    <p class="mb-3 text-[9px] font-black uppercase tracking-[0.2em]">Team A · Serving</p>
                    <div class="space-y-2">
                      <div class="rounded-lg bg-white px-3 py-2 text-xs font-black">MP &nbsp; Maya P.</div>
                      <div class="rounded-lg bg-white px-3 py-2 text-xs font-black">AR &nbsp; Alex R.</div>
                    </div>
                  </div>
                  <div class="rounded-xl border-2 border-white/70 bg-[#f7a65b] p-3 text-slate-950 shadow-lg">
                    <p class="mb-3 text-[9px] font-black uppercase tracking-[0.2em]">Team B</p>
                    <div class="space-y-2">
                      <div class="rounded-lg bg-white px-3 py-2 text-xs font-black">JB &nbsp; Jordan B.</div>
                      <div class="rounded-lg bg-white px-3 py-2 text-xs font-black">CP &nbsp; Chris P.</div>
                    </div>
                  </div>
                </div>
                <div class="relative my-3 flex items-center justify-center">
                  <div class="absolute inset-x-0 h-1 bg-white shadow-md" />
                  <div class="relative grid h-9 w-9 place-items-center rounded-full border-4 border-white bg-lime-300 text-[10px] font-black text-slate-950 shadow-lg">●</div>
                </div>
                <div class="relative flex items-center justify-between px-1 text-[9px] font-black uppercase tracking-[0.25em] text-white/80">
                  <span>Kitchen line</span><span>Kitchen line</span>
                </div>
              </div>

              <div class="mt-4 grid grid-cols-3 gap-2">
                <div class="rounded-xl border border-lime-300/20 bg-lime-300/10 p-3">
                  <p class="text-[9px] font-black uppercase tracking-wider text-lime-300">Winners</p>
                  <p class="mt-1 truncate text-xs font-bold">Elena · Noah</p>
                </div>
                <div class="rounded-xl border border-orange-300/20 bg-orange-300/10 p-3">
                  <p class="text-[9px] font-black uppercase tracking-wider text-orange-300">Losers</p>
                  <p class="mt-1 truncate text-xs font-bold">Sam · Liam</p>
                </div>
                <div class="rounded-xl border border-sky-300/20 bg-sky-300/10 p-3">
                  <p class="text-[9px] font-black uppercase tracking-wider text-sky-300">Waiting</p>
                  <p class="mt-1 truncate text-xs font-bold">Tessa + 2</p>
                </div>
              </div>
            </div>
            <p class="mt-5 text-center text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">A little preview of your next game night</p>
          </div>
        </div>
      </section>

      <!-- How it works -->
      <section id="how-it-works" class="bg-[#f3f0e8] py-20 text-slate-950 sm:py-24">
        <div class="mx-auto max-w-7xl px-5 sm:px-8">
          <div class="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p class="text-xs font-black uppercase tracking-[0.3em] text-emerald-700">Three moves. That's it.</p>
              <h2 class="mt-3 max-w-2xl text-4xl font-black uppercase leading-[0.95] tracking-tight sm:text-6xl">From paddle rack<br />to first serve.</h2>
            </div>
            <p class="max-w-sm text-sm leading-6 text-slate-600">No complicated setup. Just the tools you need to keep your open-play session flowing.</p>
          </div>

          <div class="grid gap-4 md:grid-cols-3">
            <article v-for="(feature, index) in features" :key="feature.title" class="group rounded-2xl border-2 border-slate-950/10 bg-white p-6 transition hover:-translate-y-1 hover:border-slate-950/30 hover:shadow-[7px_7px_0_#101a2b]">
              <div class="mb-8 flex items-center justify-between">
                <div :class="['grid h-12 w-12 place-items-center rounded-xl', feature.color]">
                  <component :is="feature.icon" class="h-6 w-6" />
                </div>
                <span class="text-5xl font-black tracking-tighter text-slate-200">0{{ index + 1 }}</span>
              </div>
              <h3 class="text-xl font-black uppercase tracking-tight">{{ feature.title }}</h3>
              <p class="mt-3 text-sm leading-6 text-slate-600">{{ feature.description }}</p>
            </article>
          </div>
        </div>
      </section>

      <!-- Features -->
      <section id="features" class="relative overflow-hidden py-20 sm:py-24">
        <div class="absolute -right-20 top-20 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl" />
        <div class="relative mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:items-center">
          <div>
            <p class="text-xs font-black uppercase tracking-[0.3em] text-lime-300">Your session, your call</p>
            <h2 class="mt-4 text-4xl font-black uppercase leading-[0.95] tracking-tight sm:text-6xl">Pick a system.<br /><span class="text-lime-300">Play your way.</span></h2>
            <p class="mt-6 max-w-lg text-base leading-7 text-slate-300">Different groups play differently. Choose the stacking style that fits your crew, then let StackUp handle the rotation.</p>
            <button type="button" class="mt-8 inline-flex items-center gap-3 rounded-xl bg-white px-6 py-4 text-sm font-black uppercase tracking-wider text-slate-950 transition hover:bg-lime-300" @click="launchSession">
              Build your lineup <ArrowRight class="h-4 w-4" />
            </button>
          </div>

          <div class="space-y-3">
            <div class="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-5">
              <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-lime-300 text-lg font-black text-slate-950">W</div>
              <div><h3 class="font-black uppercase">Winners stay</h3><p class="mt-1 text-sm text-slate-400">Keep the winning team on court.</p></div>
              <span class="ml-auto text-xs font-black text-lime-300">01</span>
            </div>
            <div class="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-5">
              <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orange-300 text-lg font-black text-slate-950">↕</div>
              <div><h3 class="font-black uppercase">Winners &amp; losers</h3><p class="mt-1 text-sm text-slate-400">Split the racks after every match.</p></div>
              <span class="ml-auto text-xs font-black text-orange-300">02</span>
            </div>
            <div class="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-5">
              <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky-300 text-lg font-black text-slate-950">★</div>
              <div><h3 class="font-black uppercase">Skill-based</h3><p class="mt-1 text-sm text-slate-400">Build matches around player levels.</p></div>
              <span class="ml-auto text-xs font-black text-sky-300">03</span>
            </div>
            <div class="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-5">
              <div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-fuchsia-300 text-lg font-black text-slate-950">?</div>
              <div><h3 class="font-black uppercase">Random pairing</h3><p class="mt-1 text-sm text-slate-400">Mix it up and keep things fresh.</p></div>
              <span class="ml-auto text-xs font-black text-fuchsia-300">04</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Final trailer CTA -->
      <section class="px-5 pb-20 sm:px-8 sm:pb-24">
        <div class="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-lime-300 px-6 py-14 text-center text-slate-950 sm:px-12 sm:py-20">
          <div class="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border-[35px] border-slate-950/5" />
          <div class="pointer-events-none absolute -bottom-36 -left-10 h-72 w-72 rounded-full border-[35px] border-slate-950/5" />
          <p class="relative text-xs font-black uppercase tracking-[0.35em]">The next game is yours</p>
          <h2 class="relative mx-auto mt-4 max-w-4xl text-4xl font-black uppercase leading-[0.9] tracking-tight sm:text-7xl">Enough talking.<br />Let's play.</h2>
          <p class="relative mx-auto mt-5 max-w-md text-sm font-semibold leading-6 text-slate-800">Get your players together and get the games moving. No account needed to jump in.</p>
          <button type="button" class="relative mt-8 inline-flex items-center gap-3 rounded-xl bg-slate-950 px-8 py-4 text-sm font-black uppercase tracking-wider text-white shadow-[0_6px_0_#52612b] transition hover:translate-y-1 hover:shadow-[0_2px_0_#52612b]" @click="launchSession">
            <Play class="h-4 w-4 fill-current" /> Start a session <ArrowRight class="h-4 w-4" />
          </button>
        </div>
      </section>
    </main>

    <footer class="border-t border-white/10 px-5 py-7 sm:px-8">
      <div class="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
        <div class="flex items-center gap-2 text-sm font-black tracking-tight">STACKUP<span class="text-lime-300">.</span><span class="font-medium text-slate-500">Pickleball Stacking Manager</span></div>
        <p class="text-xs font-medium text-slate-500">Made for the people who came to play.</p>
      </div>
    </footer>
  </div>
</template>
