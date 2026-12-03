<script setup lang="ts">
type WorkspaceTab = 'incidents' | 'report' | 'admin'

const { user, isRestoring, restoreError, restoreSession, logout } = useAuth()
const activeTab = ref<WorkspaceTab>('incidents')

watch(user, (nextUser) => {
  if (!nextUser || (activeTab.value === 'admin' && nextUser.role !== 'admin')) {
    activeTab.value = 'incidents'
  }
})

onMounted(() => {
  void restoreSession()
})
</script>

<template>
  <main v-if="isRestoring || restoreError" class="grid min-h-screen place-items-center bg-slate-50 px-5 text-slate-900">
    <div class="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
      <p v-if="isRestoring" class="text-sm font-medium text-slate-600" role="status">Comprobando sesión…</p>
      <template v-else>
        <p class="text-sm text-rose-700" role="alert">{{ restoreError }}</p>
        <div class="mt-4 flex flex-wrap justify-center gap-4 text-sm font-semibold text-blue-700">
          <button type="button" class="underline" @click="restoreSession">Intentar de nuevo</button>
          <button type="button" class="underline" @click="logout">Volver al inicio de sesión</button>
        </div>
      </template>
    </div>
  </main>
  <AuthLogin v-else-if="!user" />
  <div v-else class="min-h-screen bg-slate-50 text-slate-900">
    <CampusHeader v-model:active-tab="activeTab" :user="user" />
    <IncidentWorkspace :key="user.id" v-model:active-tab="activeTab" />
  </div>
</template>
