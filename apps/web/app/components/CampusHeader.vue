<script setup lang="ts">
import ChangePasswordDialog from './ChangePasswordDialog.vue'
import type { UserAccount } from '~/types/incidents'
import { roleLabels } from '~/utils/incidentLabels'

defineProps<{ user: UserAccount }>()

const { logout } = useAuth()
const passwordDialog = ref<InstanceType<typeof ChangePasswordDialog> | null>(null)
</script>

<template>
  <header class="border-b border-slate-200 bg-white text-slate-900">
    <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
      <a href="#dashboard" class="text-xl font-bold tracking-tight text-blue-800">CampusFix</a>
      <nav aria-label="Navegación principal" class="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-slate-700">
        <a href="#dashboard" class="hover:text-blue-700">Dashboard y reportes</a>
        <a href="#nuevo-reporte" class="hover:text-blue-700">Nuevo reporte</a>
        <a v-if="user.role === 'admin'" href="#administracion" class="hover:text-blue-700">Administración</a>
      </nav>
      <div class="flex flex-wrap items-center gap-2.5 text-sm">
        <span class="font-semibold">{{ user.name }}</span>
        <span class="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-900">{{ roleLabels[user.role] ?? user.role }}</span>
        <button type="button" class="rounded-lg border border-slate-300 px-3 py-2 font-semibold hover:bg-slate-50" @click="passwordDialog?.open()">
          Cambiar contraseña
        </button>
        <button type="button" class="rounded-lg px-2 py-2 font-semibold text-blue-800 hover:bg-blue-50" @click="logout">
          Cerrar sesión
        </button>
      </div>
    </div>
    <ChangePasswordDialog ref="passwordDialog" :user="user" />
  </header>
</template>
