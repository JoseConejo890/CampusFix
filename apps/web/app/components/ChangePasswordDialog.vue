<script setup lang="ts">
import type { UserAccount } from '~/types/incidents'

defineProps<{ user: UserAccount }>()

const { changePassword } = useAuth()
const dialog = ref<HTMLDialogElement | null>(null)
const currentPassword = ref('')
const newPassword = ref('')
const confirmation = ref('')
const busy = ref(false)
const error = ref('')
const saved = ref(false)

function open() {
  dialog.value?.showModal()
}

function reset() {
  currentPassword.value = ''
  newPassword.value = ''
  confirmation.value = ''
  error.value = ''
  saved.value = false
}

async function submit() {
  if (busy.value) return
  error.value = ''
  if (newPassword.value !== confirmation.value) {
    error.value = 'La nueva contraseña y su confirmación deben coincidir.'
    return
  }

  busy.value = true
  try {
    await changePassword(currentPassword.value, newPassword.value)
    reset()
    saved.value = true
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'No se pudo cambiar la contraseña.'
  } finally {
    busy.value = false
  }
}

defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" aria-labelledby="password-title" class="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/45" @close="reset" @cancel="busy && $event.preventDefault()">
    <h2 id="password-title" class="text-2xl font-bold">Cambiar contraseña</h2>
    <dl class="mt-4 space-y-1 rounded-xl bg-slate-50 p-3 text-sm">
      <div><dt class="inline font-semibold">Nombre: </dt><dd class="inline">{{ user.name }}</dd></div>
      <div><dt class="inline font-semibold">Correo: </dt><dd class="inline break-all">{{ user.email }}</dd></div>
    </dl>
    <form class="mt-4 space-y-4" @submit.prevent="submit">
      <template v-if="!saved">
        <label class="block text-sm font-semibold">
          Contraseña actual
          <input v-model="currentPassword" type="password" autocomplete="current-password" required class="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2 font-normal">
        </label>
        <label class="block text-sm font-semibold">
          Nueva contraseña (mínimo 6 caracteres)
          <input v-model="newPassword" type="password" autocomplete="new-password" minlength="6" required class="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2 font-normal">
        </label>
        <label class="block text-sm font-semibold">
          Confirmar nueva contraseña
          <input v-model="confirmation" type="password" autocomplete="new-password" minlength="6" required class="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2 font-normal">
        </label>
      </template>
      <p v-if="error" role="alert" class="text-sm text-rose-800">{{ error }}</p>
      <p v-if="saved" role="status" class="text-sm text-emerald-800">Contraseña actualizada.</p>
      <div class="flex flex-wrap justify-end gap-2">
        <button type="button" :disabled="busy" class="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold disabled:opacity-50" @click="dialog?.close()">
          {{ saved ? 'Cerrar' : 'Cancelar' }}
        </button>
        <button v-if="!saved" type="submit" :disabled="busy" class="rounded-xl bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">
          {{ busy ? 'Guardando…' : 'Guardar contraseña' }}
        </button>
      </div>
    </form>
  </dialog>
</template>
