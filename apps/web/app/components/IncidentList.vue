<script setup lang="ts">
import type { Incident, IncidentDraft, UserAccount } from '~/types/incidents'
import { priorityLabels, statusLabels } from '~/utils/incidentLabels'

defineProps<{
  total: number
  visibleIncidents: Incident[]
  incidentDrafts: Record<string, IncidentDraft>
  isLoading: boolean
  loadError: string
  activeUser: UserAccount | null
  technicians: UserAccount[]
  canAssignTechnician: boolean
  canChangeStatus: (incident: Incident) => boolean
}>()

const emit = defineEmits<{
  refresh: []
  update: [incident: Incident]
  edit: [id: string, changes: Partial<Pick<IncidentDraft, 'assignedTo' | 'status' | 'priority' | 'comment'>>]
}>()

const statusFilter = defineModel<string>('statusFilter', { required: true })
const priorityFilter = defineModel<string>('priorityFilter', { required: true })
const searchQuery = defineModel<string>('searchQuery', { required: true })
const ownershipFilter = defineModel<'all' | 'reported' | 'assigned'>('ownershipFilter', { required: true })

const expandedManageId = ref<string | null>(null)

function toggleManage(incidentId: string) {
  expandedManageId.value = expandedManageId.value === incidentId ? null : incidentId
}

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function statusBadge(status: string) {
  return {
    open: 'bg-sky-50 text-sky-800 ring-sky-200',
    in_progress: 'bg-amber-50 text-amber-800 ring-amber-200',
    resolved: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    closed: 'bg-slate-100 text-slate-700 ring-slate-200',
  }[status] || 'bg-slate-100 text-slate-700 ring-slate-200'
}

function statusAccent(status: string) {
  return {
    open: 'border-l-sky-500',
    in_progress: 'border-l-amber-500',
    resolved: 'border-l-emerald-500',
    closed: 'border-l-slate-400',
  }[status] || 'border-l-slate-300'
}

function priorityBadge(priority: string) {
  return {
    low: 'bg-slate-50 text-slate-600 ring-slate-200',
    medium: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    high: 'bg-rose-50 text-rose-700 ring-rose-200',
  }[priority] || 'bg-slate-50 text-slate-600 ring-slate-200'
}

function clearFilters() {
  statusFilter.value = ''
  priorityFilter.value = ''
  searchQuery.value = ''
  ownershipFilter.value = 'all'
}
</script>

<template>
  <section class="space-y-4" aria-labelledby="list-title">
    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="list-title" class="text-lg font-bold tracking-tight text-slate-900">
            Incidencias recientes
            <span class="ml-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {{ visibleIncidents.length }}
            </span>
          </h2>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div class="flex items-center gap-1 rounded-xl bg-slate-100 p-1" aria-label="Filtros rápidos">
            <button
              type="button"
              class="rounded-lg px-2.5 py-1 text-xs font-semibold transition-all duration-200"
              :class="ownershipFilter === 'all' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'"
              @click="ownershipFilter = 'all'"
            >
              Todas
            </button>
            <button
              type="button"
              class="rounded-lg px-2.5 py-1 text-xs font-semibold transition-all duration-200"
              :class="ownershipFilter === 'reported' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'"
              @click="ownershipFilter = 'reported'"
            >
              Mis reportes
            </button>
            <button
              v-if="activeUser?.role !== 'student'"
              type="button"
              class="rounded-lg px-2.5 py-1 text-xs font-semibold transition-all duration-200"
              :class="ownershipFilter === 'assigned' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'"
              @click="ownershipFilter = 'assigned'"
            >
              Asignadas a mí
            </button>
          </div>

          <button
            class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-all duration-200 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 disabled:opacity-50"
            type="button"
            :disabled="isLoading"
            @click="emit('refresh')"
          >
            {{ isLoading ? 'Actualizando…' : 'Actualizar' }}
          </button>
        </div>
      </div>

      <div class="mt-4 grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_170px_170px]">
        <input
          id="incident-search"
          v-model="searchQuery"
          type="search"
          maxlength="160"
          aria-label="Buscar reportes"
          placeholder="Buscar por título o ubicación…"
          class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-100"
        >
        <select
          v-model="statusFilter"
          aria-label="Filtrar por estado"
          class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none transition-all duration-200 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-100"
        >
          <option value="">Todos los estados</option>
          <option v-for="(label, value) in statusLabels" :key="value" :value="value">{{ label }}</option>
        </select>
        <select
          v-model="priorityFilter"
          aria-label="Filtrar por prioridad"
          class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none transition-all duration-200 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-100"
        >
          <option value="">Todas las prioridades</option>
          <option v-for="(label, value) in priorityLabels" :key="value" :value="value">{{ label }}</option>
        </select>
      </div>
    </div>

    <div v-if="loadError" class="rounded-2xl border border-rose-200 bg-rose-50 p-4" role="alert">
      <p class="text-sm text-rose-800">{{ loadError }}</p>
      <button class="mt-2 text-sm font-bold text-rose-900 underline underline-offset-2" type="button" @click="emit('refresh')">
        Intentar de nuevo
      </button>
    </div>

    <div v-else-if="isLoading && total === 0" class="rounded-2xl border border-slate-200 bg-white px-4 py-12 text-center text-sm text-slate-500" role="status">
      Cargando incidencias…
    </div>

    <div v-else-if="total === 0" class="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
      <h3 class="text-base font-bold text-slate-800">Todavía no hay reportes</h3>
      <p class="mx-auto mt-1.5 max-w-xs text-sm text-slate-500">
        Cuando se registre una incidencia, aparecerá aquí para su seguimiento.
      </p>
    </div>

    <div v-else-if="visibleIncidents.length === 0" class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600" role="status">
      No hay incidencias que coincidan con los filtros seleccionados.
      <button class="mt-2 block w-full font-bold text-blue-700 underline" type="button" @click="clearFilters">
        Limpiar filtros
      </button>
    </div>

    <div v-else class="space-y-3" aria-live="polite">
      <article
        v-for="incident in visibleIncidents"
        :key="incident.id"
        class="rounded-2xl border border-slate-200 border-l-4 bg-white p-5 shadow-sm transition-all duration-200 hover:border-slate-300 hover:shadow-md"
        :class="statusAccent(incident.status)"
      >
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                {{ incident.category_name }}
              </span>
              <span class="text-xs text-slate-500">{{ incident.location }}</span>
            </div>
            <h3 class="mt-1.5 break-words text-base font-bold text-slate-900 sm:text-lg">
              {{ incident.title }}
            </h3>
          </div>

          <div class="flex shrink-0 flex-wrap items-center gap-1.5">
            <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1" :class="statusBadge(incident.status)">
              {{ statusLabels[incident.status] || incident.status }}
            </span>
            <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1" :class="priorityBadge(incident.priority)">
              Prioridad {{ (priorityLabels[incident.priority] || incident.priority).toLowerCase() }}
            </span>
          </div>
        </div>

        <p class="mt-2.5 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">
          {{ incident.description }}
        </p>

        <div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>Reportó <strong class="font-semibold text-slate-700">{{ incident.reported_by_name }}</strong></span>
            <span aria-hidden="true">·</span>
            <span>Técnico: <strong class="font-semibold text-slate-700">{{ incident.assigned_to_name || 'Sin asignar' }}</strong></span>
            <span aria-hidden="true">·</span>
            <time :datetime="incident.created_at">{{ formatDate(incident.created_at) }}</time>
          </div>

          <button
            v-if="incidentDrafts[incident.id] && (canAssignTechnician || canChangeStatus(incident))"
            type="button"
            class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-200"
            :class="expandedManageId === incident.id
              ? 'border-blue-200 bg-blue-50 text-blue-800'
              : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800'"
            @click="toggleManage(incident.id)"
          >
            {{ expandedManageId === incident.id ? 'Cerrar gestión' : 'Gestionar' }}
          </button>
        </div>

        <div
          v-if="expandedManageId === incident.id && incidentDrafts[incident.id] && (canAssignTechnician || canChangeStatus(incident))"
          class="mt-4 rounded-xl border border-slate-200 bg-slate-50/90 p-4 transition-all duration-200"
        >
          <div class="grid gap-3 sm:grid-cols-3">
            <label v-if="canAssignTechnician" class="block text-xs font-semibold text-slate-700">
              Técnico responsable
              <select
                :value="incidentDrafts[incident.id]!.assignedTo"
                class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-normal text-slate-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                @change="emit('edit', incident.id, { assignedTo: ($event.target as HTMLSelectElement).value })"
              >
                <option value="">Sin asignar</option>
                <option v-for="tech in technicians" :key="tech.id" :value="tech.id">
                  {{ tech.name }}
                </option>
              </select>
            </label>

            <label v-if="canChangeStatus(incident)" class="block text-xs font-semibold text-slate-700">
              Prioridad
              <select
                :value="incidentDrafts[incident.id]!.priority"
                class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-normal text-slate-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                @change="emit('edit', incident.id, { priority: ($event.target as HTMLSelectElement).value })"
              >
                <option v-for="(label, value) in priorityLabels" :key="value" :value="value">
                  {{ label }}
                </option>
              </select>
            </label>

            <label v-if="canChangeStatus(incident)" class="block text-xs font-semibold text-slate-700">
              Estado
              <select
                :value="incidentDrafts[incident.id]!.status"
                class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-normal text-slate-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                @change="emit('edit', incident.id, { status: ($event.target as HTMLSelectElement).value })"
              >
                <option v-for="(label, value) in statusLabels" :key="value" :value="value">
                  {{ label }}
                </option>
              </select>
            </label>
          </div>

          <div class="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              :value="incidentDrafts[incident.id]!.comment"
              class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              type="text"
              placeholder="Nota o comentario opcional del cambio…"
              @input="emit('edit', incident.id, { comment: ($event.target as HTMLInputElement).value })"
            >
            <button
              class="shrink-0 rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white transition-all duration-200 hover:bg-blue-800 disabled:opacity-50"
              type="button"
              :disabled="incidentDrafts[incident.id]!.saving"
              @click="emit('update', incident)"
            >
              {{ incidentDrafts[incident.id]!.saving ? 'Guardando cambios…' : 'Guardar cambios' }}
            </button>
          </div>

          <p v-if="incidentDrafts[incident.id]!.error" class="mt-2.5 text-xs font-medium text-rose-700" role="alert">
            {{ incidentDrafts[incident.id]!.error }}
          </p>
          <p v-if="incidentDrafts[incident.id]!.success" class="mt-2.5 text-xs font-medium text-emerald-700" role="status">
            {{ incidentDrafts[incident.id]!.success }}
          </p>
        </div>

        <IncidentHistory :incident-id="incident.id" />
      </article>
    </div>
  </section>
</template>
