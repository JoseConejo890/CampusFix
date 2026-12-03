<script setup lang="ts">
const { login } = useAuth()
const email = ref('')
const password = ref('')
const busy = ref(false)
const error = ref('')

async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await login(email.value, password.value)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'No se pudo iniciar sesión.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="grid min-h-screen place-items-center bg-slate-50 px-5 py-10 text-slate-900">
    <section aria-labelledby="login-title" class="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <p class="text-sm font-semibold text-blue-700">CampusFix</p>
      <h1 id="login-title" class="mt-2 text-3xl font-bold tracking-tight">Iniciar sesión</h1>
      <form class="mt-6 space-y-4" @submit.prevent="submit">
        <label class="block text-sm font-semibold">
          Correo electrónico
          <input v-model="email" name="email" type="email" autocomplete="username" required class="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal">
        </label>
        <label class="block text-sm font-semibold">
          Contraseña
          <input v-model="password" name="password" type="password" autocomplete="current-password" required class="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal">
        </label>
        <p v-if="error" role="alert" class="text-sm text-rose-800">{{ error }}</p>
        <button type="submit" :disabled="busy" class="w-full rounded-xl bg-blue-700 px-4 py-2.5 font-semibold text-white transition-all duration-200 hover:bg-blue-800 disabled:opacity-60">
          {{ busy ? 'Iniciando sesión…' : 'Iniciar sesión' }}
        </button>
      </form>
      <p class="mt-5 border-t border-slate-100 pt-4 text-center text-xs leading-5 text-slate-500">
        El acceso es exclusivo para usuarios registrados. Si necesitas una cuenta, solicita tus credenciales al Administrador.
      </p>
    </section>
  </main>
</template>
