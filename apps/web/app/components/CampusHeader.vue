<script setup lang="ts">
import ChangePasswordDialog from './ChangePasswordDialog.vue'
import type { UserAccount } from '~/types/incidents'
import { roleLabels } from '~/utils/incidentLabels'

type WorkspaceTab = 'incidents' | 'report' | 'admin'

defineProps<{ user: UserAccount }>()

const activeTab = defineModel<WorkspaceTab>('activeTab', { required: true })
const { logout } = useAuth()
const passwordDialog = ref<InstanceType<typeof ChangePasswordDialog> | null>(null)
</script>

<template>
  <header class="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
      <div class="flex items-center gap-6">
        <button
          type="button"
          class="flex items-center gap-2.5 text-left focus:outline-none"
          @click="activeTab = 'incidents'"
        >
          <span class="grid size-8 place-items-center rounded-xl bg-blue-700 text-sm font-bold text-white shadow-sm">
            CF
          </span>
          <span class="text-lg font-bold tracking-tight text-slate-900">CampusFix</span>
        </button>

        <nav aria-label="Navegación principal" class="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            class="rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-all duration-200"
            :class="activeTab === 'incidents'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'"
            @click="activeTab = 'incidents'"
          >
            Incidencias
          </button>
          <button
            type="button"
            class="rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-all duration-200"
            :class="activeTab === 'report'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'"
            @click="activeTab = 'report'"
          >
            Reportar
          </button>
          <button
            v-if="user.role === 'admin'"
            type="button"
            class="rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-all duration-200"
            :class="activeTab === 'admin'
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'"
            @click="activeTab = 'admin'"
          >
            Administración
          </button>
        </nav>
      </div>

      <div class="flex flex-wrap items-center gap-2 text-sm">
        <div class="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-1.5 ring-1 ring-slate-200/80">
          <span class="font-semibold text-slate-800">{{ user.name }}</span>
          <span class="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">
            {{ roleLabels[user.role] ?? user.role }}
          </span>
        </div>
        <button
          type="button"
          class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-all duration-200 hover:border-slate-300 hover:bg-slate-50"
          @click="passwordDialog?.open()"
        >
          Contraseña
        </button>
        <button
          type="button"
          class="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-all duration-200 hover:bg-rose-50 hover:text-rose-700"
          @click="logout"
        >
          Salir
        </button>
      </div>
    </div>
    <ChangePasswordDialog ref="passwordDialog" :user="user" />
  </header>
</template>
