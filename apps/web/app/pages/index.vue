<script setup lang="ts">
const { user, isRestoring, restoreError, restoreSession, logout } = useAuth()

onMounted(() => {
  void restoreSession()
})
</script>

<template>
  <main v-if="isRestoring || restoreError" class="grid min-h-screen place-items-center bg-slate-50 px-5 text-slate-900">
    <div class="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center">
      <p v-if="isRestoring" role="status">Comprobando sesión…</p>
      <template v-else>
        <p role="alert">{{ restoreError }}</p>
        <div class="mt-4 flex flex-wrap justify-center gap-4 text-sm font-semibold text-blue-700">
          <button type="button" class="underline" @click="restoreSession">Intentar de nuevo</button>
          <button type="button" class="underline" @click="logout">Volver al inicio de sesión</button>
        </div>
      </template>
    </div>
  </main>
  <AuthLogin v-else-if="!user" />
  <div v-else>
    <CampusHeader :user="user" />
    <IncidentWorkspace :key="user.id" />
  </div>
</template>
